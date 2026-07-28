<script setup lang="ts">
import { computed, nextTick, onBeforeUnmount, onMounted, ref, watch } from "vue";
import type { FeatureCollection, Geometry } from "geojson";
import MapView from "@/components/MapView.vue";
import TimelineControl from "@/components/TimelineControl.vue";
import EventDrawer from "@/components/EventDrawer.vue";
import EventList from "@/components/EventList.vue";
import InfoDialog from "@/components/InfoDialog.vue";
import { createDemoResponse } from "@/data/demo";
import { filterEventsAtTime, groupObservations } from "@/lib/events";
import { formatDateTime, formatRelative, floorToHour } from "@/lib/time";
import { readUrlState, writeUrlState } from "@/lib/urlState";
import type { IncidentResponse, MapState, WindData } from "@/types";

const initial = readUrlState();
const response = ref<IncidentResponse | null>(null);
const loading = ref(true);
const dataError = ref("");
const mapError = ref("");
const selectedTime = ref(floorToHour(new Date(initial.selectedTime)).toISOString());
const selectedEventId = ref(initial.selectedEventId);
const view = ref<"map" | "list">(initial.view);
const center = ref({ latitude: initial.latitude, longitude: initial.longitude, zoom: initial.zoom });
const mapRef = ref<InstanceType<typeof MapView>>();
const showInfo = ref(false);
const showLayers = ref(false);
const expertMode = ref(false);
const showRecent = ref(true);
const showOlder = ref(true);
const showLabels = ref(true);
const showWind = ref(true);
const showEffis = ref(false);
const showBurned = ref(false);
const effisData = ref<FeatureCollection<Geometry>>({ type: "FeatureCollection", features: [] });
const effisStatus = ref<"loading" | "available" | "unavailable">("loading");
const shareFeedback = ref("");
const isOnline = ref(navigator.onLine);
const wind = ref<WindData | null>(null);
const windStatus = ref<"idle" | "loading" | "available" | "unavailable">("idle");
let urlTimer: ReturnType<typeof setTimeout> | undefined;
let feedbackTimer: ReturnType<typeof setTimeout> | undefined;
let windController: AbortController | undefined;

const observations = computed(() => response.value?.observations ?? []);
const allEvents = computed(() => groupObservations(observations.value));
const eventsAtTime = computed(() => filterEventsAtTime(allEvents.value, new Date(selectedTime.value)));
const selectedEvent = computed(() =>
  allEvents.value.find((event) => event.id === selectedEventId.value),
);
const recentCount = computed(
  () =>
    eventsAtTime.value.filter(
      (event) => new Date(selectedTime.value).getTime() - new Date(event.lastObservedAt).getTime() <= 24 * 3_600_000,
    ).length,
);
const olderCount = computed(() => eventsAtTime.value.length - recentCount.value);
const sourceLabel = computed(() => {
  if (!response.value) return "Chargement des sources";
  if (response.value.meta.mode === "demo") return "Mode démonstration";
  if (response.value.meta.sourceStatus === "delayed") return "Source retardée";
  if (response.value.meta.sourceStatus === "unavailable") return "Source indisponible";
  return "Données à jour";
});
const sourceTone = computed(() => {
  if (!response.value || response.value.meta.sourceStatus === "available") return "ok";
  if (response.value.meta.sourceStatus === "delayed") return "warning";
  return "demo";
});

async function loadIncidents() {
  loading.value = true;
  dataError.value = "";
  try {
    const result = await fetch("/api/incidents?hours=168", {
      headers: { Accept: "application/json" },
    });
    if (!result.ok || !result.headers.get("content-type")?.includes("application/json")) {
      throw new Error(`Source distante indisponible (${result.status})`);
    }
    const body = (await result.json()) as IncidentResponse;
    if (!Array.isArray(body.observations) || !body.meta) throw new Error("Format de données invalide");
    response.value = body;
  } catch (error) {
    response.value = createDemoResponse();
    dataError.value =
      error instanceof Error
        ? `Le flux direct n’est pas disponible. ${error.message}.`
        : "Le flux direct n’est pas disponible.";
  } finally {
    loading.value = false;
  }
}

async function loadEffis() {
  effisStatus.value = "loading";
  try {
    const result = await fetch("/api/effis", { headers: { Accept: "application/json" } });
    if (!result.ok || !result.headers.get("content-type")?.includes("application/json")) {
      throw new Error("Flux EFFIS indisponible");
    }
    const body = (await result.json()) as FeatureCollection<Geometry> & {
      meta?: { status?: string };
    };
    if (body.type !== "FeatureCollection" || !Array.isArray(body.features)) throw new Error("GeoJSON invalide");
    effisData.value = body;
    effisStatus.value = body.meta?.status === "unavailable" ? "unavailable" : "available";
  } catch {
    effisData.value = { type: "FeatureCollection", features: [] };
    effisStatus.value = "unavailable";
  }
}

function selectEvent(eventId: string, focus = false) {
  selectedEventId.value = eventId;
  view.value = "map";
  const event = allEvents.value.find((item) => item.id === eventId);
  if (event) {
    selectedTime.value = floorToHour(
      new Date(Math.min(Date.now(), new Date(event.lastObservedAt).getTime() + 3_600_000)),
    ).toISOString();
    nextTick(() => {
      if (focus) mapRef.value?.focusEvent(event);
    });
  }
}

function updateMapState(state: { latitude: number; longitude: number; zoom: number }) {
  center.value = state;
}

function currentState(): MapState {
  return {
    ...center.value,
    selectedTime: selectedTime.value,
    selectedEventId: selectedEventId.value,
    view: view.value,
  };
}

function syncUrl(push = false) {
  const url = writeUrlState(currentState());
  if (push) history.pushState(null, "", url);
  else history.replaceState(null, "", url);
}

function scheduleUrlSync() {
  if (urlTimer) clearTimeout(urlTimer);
  urlTimer = setTimeout(() => syncUrl(), 120);
}

async function shareView() {
  syncUrl(true);
  const url = window.location.href;
  try {
    if (navigator.share) {
      await navigator.share({ title: "Vue Igniscope", text: "Vue cartographique datée sur Igniscope", url });
      shareFeedback.value = "Vue partagée";
    } else {
      await navigator.clipboard.writeText(url);
      shareFeedback.value = "Lien copié";
    }
  } catch (error) {
    if (error instanceof DOMException && error.name === "AbortError") return;
    shareFeedback.value = "Lien prêt dans la barre d’adresse";
  }
  if (feedbackTimer) clearTimeout(feedbackTimer);
  feedbackTimer = setTimeout(() => (shareFeedback.value = ""), 2500);
}

async function loadWind() {
  if (!showWind.value) {
    windController?.abort();
    wind.value = null;
    windStatus.value = "idle";
    return;
  }
  windController?.abort();
  windController = new AbortController();
  windStatus.value = "loading";
  const latitude = selectedEvent.value?.latitude ?? center.value.latitude;
  const longitude = selectedEvent.value?.longitude ?? center.value.longitude;
  const sourceUrl = new URL("https://api.open-meteo.com/v1/forecast");
  sourceUrl.searchParams.set("latitude", latitude.toFixed(3));
  sourceUrl.searchParams.set("longitude", longitude.toFixed(3));
  sourceUrl.searchParams.set("current", "wind_speed_10m,wind_direction_10m");
  sourceUrl.searchParams.set("wind_speed_unit", "kmh");
  sourceUrl.searchParams.set("timezone", "Europe/Paris");
  try {
    const result = await fetch(sourceUrl, { signal: windController.signal });
    if (!result.ok) throw new Error("Météo indisponible");
    const data = (await result.json()) as {
      current?: { time: string; wind_speed_10m: number; wind_direction_10m: number };
    };
    if (!data.current) throw new Error("Réponse météo incomplète");
    wind.value = {
      speed: data.current.wind_speed_10m,
      direction: data.current.wind_direction_10m,
      observedAt: data.current.time,
      sourceUrl: sourceUrl.toString(),
    };
    windStatus.value = "available";
  } catch (error) {
    if (error instanceof DOMException && error.name === "AbortError") return;
    wind.value = null;
    windStatus.value = "unavailable";
  }
}

function handlePopState() {
  const state = readUrlState();
  center.value = { latitude: state.latitude, longitude: state.longitude, zoom: state.zoom };
  selectedTime.value = state.selectedTime;
  selectedEventId.value = state.selectedEventId;
  view.value = state.view;
}

watch([selectedTime, selectedEventId, view, center], scheduleUrlSync, { deep: true });
watch([showWind, selectedEventId], loadWind);
watch(selectedTime, () => {
  if (selectedEventId.value && !eventsAtTime.value.some((event) => event.id === selectedEventId.value)) {
    selectedEventId.value = undefined;
  }
});

onMounted(() => {
  loadIncidents();
  loadEffis();
  loadWind();
  window.addEventListener("popstate", handlePopState);
  window.addEventListener("online", () => (isOnline.value = true));
  window.addEventListener("offline", () => (isOnline.value = false));
});

onBeforeUnmount(() => {
  if (urlTimer) clearTimeout(urlTimer);
  if (feedbackTimer) clearTimeout(feedbackTimer);
  windController?.abort();
  window.removeEventListener("popstate", handlePopState);
});
</script>

<template>
  <div class="app-shell">
    <a class="skip-link" href="#main-content">Aller au contenu principal</a>

    <EventList
      v-if="view === 'list'"
      :events="eventsAtTime"
      :selected-time="selectedTime"
      @back="view = 'map'"
      @select="selectEvent($event, true)"
    />

    <template v-else>
      <header class="topbar">
        <a class="brand" href="/" aria-label="Igniscope, accueil">
          <span class="brand-mark" aria-hidden="true"></span>
          <span>
            <strong>IGNISCOPE</strong>
            <small>Les feux, remis en contexte</small>
          </span>
        </a>

        <div class="topbar-actions">
          <button class="topbar-button mobile-hidden" type="button" @click="view = 'list'">
            <span aria-hidden="true">☷</span> Liste
          </button>
          <button class="topbar-button" type="button" @click="shareView">
            <span aria-hidden="true">↗</span>
            <span class="mobile-hidden">Partager</span>
          </button>
          <button class="topbar-button info-button" type="button" @click="showInfo = true">
            <span aria-hidden="true">i</span><span class="mobile-hidden">Comprendre</span>
          </button>
        </div>
      </header>

      <main id="main-content" class="map-stage">
        <MapView
          ref="mapRef"
          :events="eventsAtTime"
          :latitude="center.latitude"
          :longitude="center.longitude"
          :zoom="center.zoom"
          :selected-time="selectedTime"
          :selected-event-id="selectedEventId"
          :show-labels="showLabels"
          :show-recent="showRecent"
          :show-older="showOlder"
          :effis-data="effisData"
          :show-effis="showEffis"
          :show-burned="showBurned"
          @select="selectEvent"
          @move="updateMapState"
          @error="mapError = $event"
        />

        <div class="map-scrim" aria-hidden="true"></div>

        <section class="source-status" :class="`tone-${sourceTone}`" aria-live="polite">
          <span class="status-light" aria-hidden="true"></span>
          <div>
            <strong>{{ sourceLabel }}</strong>
            <small v-if="response?.meta.lastSuccessfulSync">
              Synchro {{ formatRelative(response.meta.lastSuccessfulSync) }}
            </small>
            <small v-else-if="response?.meta.mode === 'demo'">Aucune donnée réelle affichée</small>
            <small v-else>Connexion aux sources…</small>
          </div>
        </section>

        <div v-if="!isOnline" class="offline-banner" role="status">Hors connexion · dernière vue conservée</div>

        <section class="map-tools" aria-label="Outils cartographiques">
          <button class="map-tool" type="button" title="Recentrer sur la France" aria-label="Recentrer sur la France" @click="mapRef?.recenter()">
            ⌖
          </button>
          <button
            class="map-tool"
            :class="{ active: showLayers }"
            type="button"
            title="Couches et légende"
            aria-label="Ouvrir les couches et la légende"
            :aria-expanded="showLayers"
            @click="showLayers = !showLayers"
          >
            ◫
          </button>
        </section>

        <section v-if="showLayers" class="layers-panel" aria-labelledby="layers-title">
          <header>
            <div>
              <span class="eyebrow">Affichage</span>
              <h2 id="layers-title">Couches & légende</h2>
            </div>
            <button class="icon-button" type="button" aria-label="Fermer les couches" @click="showLayers = false">×</button>
          </header>

          <div class="mode-switch" role="group" aria-label="Niveau de détail">
            <button :class="{ active: !expertMode }" type="button" @click="expertMode = false">Essentiel</button>
            <button :class="{ active: expertMode }" type="button" @click="expertMode = true">Expert</button>
          </div>

          <fieldset>
            <legend>Activité thermique</legend>
            <label class="toggle-row">
              <span><i class="legend-symbol detection">◇</i><span>Foyers récents<small>Dernières 24 heures · {{ recentCount }}</small></span></span>
              <input v-model="showRecent" type="checkbox" role="switch" />
            </label>
            <label class="toggle-row">
              <span><i class="legend-symbol older">◇</i><span>Foyers plus anciens<small>J−7 à J−1 · {{ olderCount }}</small></span></span>
              <input v-model="showOlder" type="checkbox" role="switch" />
            </label>
          </fieldset>

          <fieldset>
            <legend>Contexte</legend>
            <label class="toggle-row">
              <span><i class="layer-icon">Aa</i><span>Repères IGN<small>Villes et routes</small></span></span>
              <input v-model="showLabels" type="checkbox" role="switch" />
            </label>
            <label class="toggle-row">
              <span><i class="layer-icon wind-arrow">↑</i><span>Vent modélisé<small>Open-Meteo · au point suivi</small></span></span>
              <input v-model="showWind" type="checkbox" role="switch" />
            </label>
            <label v-if="expertMode" class="toggle-row" :class="{ 'disabled-row': effisStatus !== 'available' }">
              <span><i class="layer-icon">▧</i><span>Périmètres EFFIS<small>{{ effisStatus === "available" ? "Copernicus EFFIS" : "Non disponibles sur ce déploiement" }}</small></span></span>
              <input v-model="showEffis" type="checkbox" role="switch" :disabled="effisStatus !== 'available'" />
            </label>
            <label v-if="expertMode" class="toggle-row" :class="{ 'disabled-row': effisStatus !== 'available' }">
              <span><i class="layer-icon">░</i><span>Surfaces brûlées<small>{{ effisStatus === "available" ? "Polygones publiés" : "Aucune donnée publiée" }}</small></span></span>
              <input v-model="showBurned" type="checkbox" role="switch" :disabled="effisStatus !== 'available'" />
            </label>
          </fieldset>

          <div class="legend-confidence">
            <strong>Niveaux de confirmation</strong>
            <p><span class="legend-symbol detection">◇</span> Détection</p>
            <p><span class="legend-symbol consolidated">◆</span> Consolidé</p>
            <p><span class="legend-symbol confirmed">●</span> Confirmé par une source officielle</p>
          </div>
        </section>

        <section v-if="showWind" class="wind-chip" aria-live="polite">
          <template v-if="wind">
            <span class="wind-compass" :style="{ transform: `rotate(${wind.direction + 180}deg)` }" aria-hidden="true">↑</span>
            <div>
              <strong>{{ Math.round(wind.speed) }} km/h</strong>
              <a :href="wind.sourceUrl" target="_blank" rel="noreferrer">Vent à 10 m · Open-Meteo</a>
            </div>
          </template>
          <template v-else>
            <span class="wind-compass" aria-hidden="true">·</span>
            <div>
              <strong>{{ windStatus === "loading" ? "Vent…" : "Vent indisponible" }}</strong>
              <small>La carte reste utilisable</small>
            </div>
          </template>
        </section>

        <div v-if="loading" class="loading-overlay" aria-live="polite">
          <span class="spinner" aria-hidden="true"></span>
          <strong>Lecture des observations…</strong>
        </div>

        <div v-if="dataError && response?.meta.mode === 'demo'" class="demo-banner" role="status">
          <strong>Démonstration</strong>
          <span>{{ response.meta.message }}</span>
          <button type="button" aria-label="Masquer l’avertissement" @click="dataError = ''">×</button>
        </div>

        <EventDrawer
          v-if="selectedEvent"
          :event="selectedEvent"
          :selected-time="selectedTime"
          @close="selectedEventId = undefined"
        />

        <TimelineControl
          :class="{ 'with-drawer': selectedEvent }"
          :observations="observations"
          :selected-time="selectedTime"
          @change="selectedTime = $event"
        />

        <button class="mobile-list-button" type="button" @click="view = 'list'">
          ☷ <span>Liste</span>
        </button>

        <p v-if="mapError" class="sr-only" aria-live="polite">Une tuile cartographique n’a pas pu être chargée.</p>
        <p class="sr-only" aria-live="polite">{{ shareFeedback }}</p>
        <div v-if="shareFeedback" class="toast" role="status">{{ shareFeedback }}</div>
      </main>
    </template>

    <InfoDialog v-if="showInfo" @close="showInfo = false" />
  </div>
</template>
