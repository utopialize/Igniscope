<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, ref, watch } from "vue";
import maplibregl, { type GeoJSONSource, type Map as MapLibreMap } from "maplibre-gl";
import Supercluster from "supercluster";
import type { Feature, FeatureCollection, Geometry, Point } from "geojson";
import type { FireEvent } from "@/types";
import { eventAgeCategory } from "@/lib/events";

interface MapEventProperties {
  id: string;
  status: FireEvent["status"];
  age: "recent" | "older";
  count: number;
  confidence: string;
}

const props = defineProps<{
  events: FireEvent[];
  latitude: number;
  longitude: number;
  zoom: number;
  selectedTime: string;
  selectedEventId?: string;
  showLabels: boolean;
  showRecent: boolean;
  showOlder: boolean;
  effisData: FeatureCollection<Geometry>;
  showEffis: boolean;
  showBurned: boolean;
}>();

const emit = defineEmits<{
  select: [eventId: string];
  move: [state: { latitude: number; longitude: number; zoom: number }];
  ready: [];
  error: [message: string];
}>();

const container = ref<HTMLDivElement>();
const mapReady = ref(false);
let map: MapLibreMap | undefined;
let updateTimer: ReturnType<typeof setTimeout> | undefined;

const IGN_ORTHO =
  "https://data.geopf.fr/wmts?SERVICE=WMTS&REQUEST=GetTile&VERSION=1.0.0&LAYER=ORTHOIMAGERY.ORTHOPHOTOS&STYLE=normal&FORMAT=image/jpeg&TILEMATRIXSET=PM&TILEMATRIX={z}&TILEROW={y}&TILECOL={x}";
const IGN_PLAN =
  "https://data.geopf.fr/wmts?SERVICE=WMTS&REQUEST=GetTile&VERSION=1.0.0&LAYER=GEOGRAPHICALGRIDSYSTEMS.PLANIGNV2&STYLE=normal&FORMAT=image/png&TILEMATRIXSET=PM&TILEMATRIX={z}&TILEROW={y}&TILECOL={x}";

const visibleEvents = computed(() =>
  props.events.filter((event) => {
    const age = eventAgeCategory(event, new Date(props.selectedTime));
    return age === "recent" ? props.showRecent : props.showOlder;
  }),
);

function createFeature(event: FireEvent): Feature<Point, MapEventProperties> {
  return {
    type: "Feature",
    geometry: { type: "Point", coordinates: [event.longitude, event.latitude] },
    properties: {
      id: event.id,
      status: event.status,
      age: eventAgeCategory(event, new Date(props.selectedTime)),
      count: event.observations.length,
      confidence: event.confidence,
    },
  };
}

function updateClusters() {
  if (!map || !mapReady.value) return;
  const source = map.getSource("fire-events") as GeoJSONSource | undefined;
  if (!source) return;
  const index = new Supercluster<MapEventProperties, Supercluster.AnyProps>({
    radius: 52,
    maxZoom: 13,
    minPoints: 2,
  });
  index.load(visibleEvents.value.map(createFeature));
  const bounds = map.getBounds();
  const features = index.getClusters(
    [bounds.getWest(), bounds.getSouth(), bounds.getEast(), bounds.getNorth()],
    Math.floor(map.getZoom()),
  );
  source.setData({ type: "FeatureCollection", features });
}

function scheduleClusterUpdate() {
  if (updateTimer) clearTimeout(updateTimer);
  updateTimer = setTimeout(updateClusters, 60);
}

function addMapLayers() {
  if (!map) return;
  map.addSource("fire-events", {
    type: "geojson",
    data: { type: "FeatureCollection", features: [] },
  });
  map.addSource("effis-perimeters", {
    type: "geojson",
    data: props.effisData,
  });
  map.addLayer({
    id: "burned-areas",
    type: "fill",
    source: "effis-perimeters",
    paint: {
      "fill-color": "#8b2f20",
      "fill-opacity": 0.24,
    },
    layout: {
      visibility: props.showBurned ? "visible" : "none",
    },
  });
  map.addLayer({
    id: "effis-outlines",
    type: "line",
    source: "effis-perimeters",
    paint: {
      "line-color": "#ffd27a",
      "line-width": 2,
      "line-dasharray": [3, 2],
    },
    layout: {
      visibility: props.showEffis ? "visible" : "none",
    },
  });
  map.addLayer({
    id: "fire-halo",
    type: "circle",
    source: "fire-events",
    filter: ["!", ["has", "point_count"]],
    paint: {
      "circle-radius": ["case", ["==", ["get", "id"], props.selectedEventId ?? ""], 19, 14],
      "circle-color": [
        "match",
        ["get", "status"],
        "confirmed",
        "#dc2626",
        "consolidated",
        "#f97316",
        "#f6c453",
      ],
      "circle-opacity": ["case", ["==", ["get", "age"], "older"], 0.55, 0.88],
      "circle-stroke-color": "#ffffff",
      "circle-stroke-width": 2.5,
      "circle-blur": 0.08,
    },
  });
  map.addLayer({
    id: "fire-core",
    type: "circle",
    source: "fire-events",
    filter: ["!", ["has", "point_count"]],
    paint: {
      "circle-radius": 4.5,
      "circle-color": "#111915",
      "circle-stroke-color": "#ffffff",
      "circle-stroke-width": 1,
    },
  });
  map.addLayer({
    id: "clusters",
    type: "circle",
    source: "fire-events",
    filter: ["has", "point_count"],
    paint: {
      "circle-color": "#f97316",
      "circle-radius": ["step", ["get", "point_count"], 18, 10, 22, 50, 27],
      "circle-stroke-color": "#ffffff",
      "circle-stroke-width": 2.5,
    },
  });
  map.addLayer({
    id: "cluster-count",
    type: "symbol",
    source: "fire-events",
    filter: ["has", "point_count"],
    layout: {
      "text-field": ["get", "point_count_abbreviated"],
      "text-size": 12,
    },
    paint: { "text-color": "#111915" },
  });

  updateClusters();
}

onMounted(() => {
  if (!container.value) return;
  map = new maplibregl.Map({
    container: container.value,
    center: [props.longitude, props.latitude],
    zoom: props.zoom,
    minZoom: 4,
    maxZoom: 18,
    maxBounds: [
      [-12, 35],
      [18, 56],
    ],
    attributionControl: false,
    style: {
      version: 8,
      sources: {
        "ign-ortho": {
          type: "raster",
          tiles: [IGN_ORTHO],
          tileSize: 256,
          minzoom: 0,
          maxzoom: 19,
          attribution: "© IGN/Géoplateforme",
        },
        "ign-plan": {
          type: "raster",
          tiles: [IGN_PLAN],
          tileSize: 256,
          minzoom: 0,
          maxzoom: 19,
          attribution: "© IGN/Géoplateforme",
        },
      },
      layers: [
        { id: "background", type: "background", paint: { "background-color": "#24332c" } },
        { id: "ign-satellite", type: "raster", source: "ign-ortho" },
        {
          id: "ign-labels",
          type: "raster",
          source: "ign-plan",
          paint: { "raster-opacity": props.showLabels ? 0.34 : 0 },
        },
      ],
    },
  });

  map.addControl(new maplibregl.NavigationControl({ showCompass: true }), "bottom-right");
  map.addControl(
    new maplibregl.AttributionControl({
      compact: true,
      customAttribution: '<a href="https://www.ign.fr/" target="_blank">Fond satellite IGN</a>',
    }),
    "bottom-right",
  );

  map.on("load", () => {
    mapReady.value = true;
    addMapLayers();
    emit("ready");
  });
  map.on("error", (event) => {
    if (event.error?.message) emit("error", event.error.message);
  });
  map.on("moveend", () => {
    if (!map) return;
    scheduleClusterUpdate();
    const center = map.getCenter();
    emit("move", { latitude: center.lat, longitude: center.lng, zoom: map.getZoom() });
  });
  map.on("click", "fire-halo", (event) => {
    const id = event.features?.[0]?.properties?.id as string | undefined;
    if (id) emit("select", id);
  });
  map.on("click", "fire-core", (event) => {
    const id = event.features?.[0]?.properties?.id as string | undefined;
    if (id) emit("select", id);
  });
  map.on("click", "clusters", (event) => {
    const coordinates = (event.features?.[0]?.geometry as Point | undefined)?.coordinates;
    if (coordinates) map?.easeTo({ center: coordinates as [number, number], zoom: Math.min(map.getZoom() + 2, 14) });
  });
  ["fire-halo", "fire-core", "clusters"].forEach((layer) => {
    map?.on("mouseenter", layer, () => {
      if (map) map.getCanvas().style.cursor = "pointer";
    });
    map?.on("mouseleave", layer, () => {
      if (map) map.getCanvas().style.cursor = "";
    });
  });
});

watch(
  () => [visibleEvents.value, props.selectedTime],
  () => scheduleClusterUpdate(),
  { deep: true },
);

watch(
  () => props.showLabels,
  (visible) => {
    if (mapReady.value && map?.getLayer("ign-labels")) {
      map.setPaintProperty("ign-labels", "raster-opacity", visible ? 0.34 : 0);
    }
  },
);

watch(
  () => props.selectedEventId,
  () => {
    if (mapReady.value && map?.getLayer("fire-halo")) {
      map.setPaintProperty("fire-halo", "circle-radius", [
        "case",
        ["==", ["get", "id"], props.selectedEventId ?? ""],
        19,
        14,
      ]);
    }
  },
);

watch(
  () => props.effisData,
  (data) => {
    if (mapReady.value) (map?.getSource("effis-perimeters") as GeoJSONSource | undefined)?.setData(data);
  },
  { deep: true },
);

watch(
  () => [props.showEffis, props.showBurned],
  ([perimeters, burned]) => {
    if (!mapReady.value || !map) return;
    if (map.getLayer("effis-outlines")) {
      map.setLayoutProperty("effis-outlines", "visibility", perimeters ? "visible" : "none");
    }
    if (map.getLayer("burned-areas")) {
      map.setLayoutProperty("burned-areas", "visibility", burned ? "visible" : "none");
    }
  },
);

onBeforeUnmount(() => {
  if (updateTimer) clearTimeout(updateTimer);
  map?.remove();
});

defineExpose({
  recenter() {
    map?.easeTo({ center: [2.45, 46.55], zoom: 5.2, duration: 800 });
  },
  focusEvent(event: FireEvent) {
    map?.easeTo({ center: [event.longitude, event.latitude], zoom: Math.max(map.getZoom(), 9), duration: 700 });
  },
});
</script>

<template>
  <div ref="container" class="map" role="region" aria-label="Carte satellite interactive des événements incendie"></div>
</template>
