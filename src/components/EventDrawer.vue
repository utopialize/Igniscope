<script setup lang="ts">
import { computed } from "vue";
import type { FireEvent } from "@/types";
import { formatDateTime, formatRelative } from "@/lib/time";

const props = defineProps<{
  event: FireEvent;
  selectedTime: string;
}>();

defineEmits<{ close: [] }>();

const statusLabel = computed(() => {
  if (props.event.status === "confirmed") return "Incendie confirmé";
  if (props.event.status === "consolidated") return "Événement consolidé";
  return "Détection satellite";
});

const confidenceLabel = computed(() => {
  const labels = { low: "Faible", nominal: "Nominale", high: "Élevée", official: "Officielle" };
  return labels[props.event.confidence];
});
</script>

<template>
  <aside class="event-drawer" aria-labelledby="event-title">
    <header class="drawer-header">
      <div>
        <span class="eyebrow">Fiche événement</span>
        <h2 id="event-title">{{ event.name }}</h2>
      </div>
      <button class="icon-button" type="button" aria-label="Fermer la fiche" title="Fermer" @click="$emit('close')">
        ×
      </button>
    </header>

    <div class="drawer-scroll">
      <div class="status-card" :class="`status-${event.status}`">
        <span class="status-symbol" aria-hidden="true">{{ event.status === "detection" ? "◇" : event.status === "consolidated" ? "◆" : "●" }}</span>
        <div>
          <strong>{{ statusLabel }}</strong>
          <p v-if="event.status === 'detection'">Anomalie thermique non confirmée. Elle peut avoir une autre origine qu’un feu de végétation.</p>
          <p v-else-if="event.status === 'consolidated'">Plusieurs observations proches ont été regroupées. Ce regroupement n’est pas une confirmation officielle.</p>
          <p v-else>Statut rattaché à une publication officielle référencée ci-dessous.</p>
        </div>
      </div>

      <dl class="event-facts">
        <div v-if="event.department">
          <dt>Département</dt>
          <dd>{{ event.department }}</dd>
        </div>
        <div v-if="event.nearbyCommunes.length">
          <dt>Communes proches</dt>
          <dd>{{ event.nearbyCommunes.join(", ") }}</dd>
        </div>
        <div>
          <dt>Dernière observation</dt>
          <dd>{{ formatDateTime(event.lastObservedAt) }} · {{ formatRelative(event.lastObservedAt, new Date(selectedTime)) }}</dd>
        </div>
        <div>
          <dt>Première observation</dt>
          <dd>{{ formatDateTime(event.firstObservedAt) }}</dd>
        </div>
        <div>
          <dt>Détections</dt>
          <dd>{{ event.observations.length }}</dd>
        </div>
        <div>
          <dt>Confiance satellite</dt>
          <dd>{{ confidenceLabel }}</dd>
        </div>
        <div>
          <dt>Capteurs</dt>
          <dd>{{ event.sensors.join(", ") }}</dd>
        </div>
        <div v-if="event.burnedAreaHa">
          <dt>Surface annoncée</dt>
          <dd>{{ event.burnedAreaHa.toLocaleString("fr-FR") }} ha</dd>
        </div>
      </dl>

      <section class="drawer-section">
        <div class="section-title">
          <h3>Chronologie</h3>
          <span>{{ event.observations.length }} mise{{ event.observations.length > 1 ? "s" : "" }} à jour</span>
        </div>
        <ol class="observation-list">
          <li v-for="observation in [...event.observations].reverse()" :key="observation.id">
            <span class="observation-dot" aria-hidden="true"></span>
            <div>
              <strong>{{ formatDateTime(observation.observedAt) }}</strong>
              <span>{{ observation.instrument }} · {{ observation.satellite }}</span>
              <small>
                Confiance {{ observation.confidence }}
                <template v-if="observation.frp !== undefined"> · FRP {{ observation.frp.toFixed(1) }} MW</template>
              </small>
            </div>
          </li>
        </ol>
      </section>

      <section class="drawer-section source-block">
        <h3>Sources et traçabilité</h3>
        <a
          v-for="observation in event.observations.slice(0, 1)"
          :key="observation.id"
          :href="observation.sourceUrl"
          target="_blank"
          rel="noreferrer"
        >
          {{ observation.sourceName }} <span aria-hidden="true">↗</span>
        </a>
        <p>Import le {{ formatDateTime(event.observations[0].importedAt) }}</p>
        <p>Licence des données : {{ event.observations[0].license }}</p>
      </section>

      <details class="technical-note">
        <summary>Comprendre ces données</summary>
        <p>
          Une anomalie thermique est un pixel détecté comme inhabituellement chaud par un satellite. La FRP estime
          l’énergie radiative au moment du passage : elle ne mesure ni la surface brûlée ni la progression du feu.
          Igniscope n’interpole pas le déplacement entre deux observations.
        </p>
      </details>
    </div>
  </aside>
</template>
