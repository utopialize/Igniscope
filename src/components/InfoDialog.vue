<script setup lang="ts">
import { onBeforeUnmount, onMounted, ref } from "vue";

const emit = defineEmits<{ close: [] }>();
const closeButton = ref<HTMLButtonElement>();

function handleKeydown(event: KeyboardEvent) {
  if (event.key === "Escape") emit("close");
}

onMounted(() => {
  closeButton.value?.focus();
  window.addEventListener("keydown", handleKeydown);
});
onBeforeUnmount(() => window.removeEventListener("keydown", handleKeydown));
</script>

<template>
  <div class="modal-backdrop" @click.self="$emit('close')">
    <section class="info-dialog" role="dialog" aria-modal="true" aria-labelledby="info-title">
      <header class="drawer-header">
        <div>
          <span class="eyebrow">À propos</span>
          <h2 id="info-title">Lire Igniscope correctement</h2>
        </div>
        <button ref="closeButton" class="icon-button" type="button" aria-label="Fermer" @click="$emit('close')">×</button>
      </header>
      <div class="dialog-content">
        <div class="warning-panel">
          <strong>Outil d’information, pas système d’alerte</strong>
          <p>En cas de danger, suivez exclusivement les consignes des autorités et appelez le 112 ou le 18.</p>
        </div>
        <h3>Trois niveaux, jamais confondus</h3>
        <ul class="status-explainer">
          <li><span class="legend-symbol detection">◇</span><div><strong>Détection satellite</strong><p>Anomalie thermique non confirmée.</p></div></li>
          <li><span class="legend-symbol consolidated">◆</span><div><strong>Événement consolidé</strong><p>Observations proches regroupées par Igniscope.</p></div></li>
          <li><span class="legend-symbol confirmed">●</span><div><strong>Incendie confirmé</strong><p>Information rattachée à une source officielle.</p></div></li>
        </ul>
        <h3>Sources du MVP</h3>
        <ul class="source-links">
          <li><a href="https://firms.modaps.eosdis.nasa.gov/" target="_blank" rel="noreferrer">NASA FIRMS — VIIRS et MODIS ↗</a></li>
          <li><a href="https://www.ign.fr/" target="_blank" rel="noreferrer">IGN Géoplateforme — fond satellite ↗</a></li>
          <li><a href="https://open-meteo.com/" target="_blank" rel="noreferrer">Open-Meteo — vent modélisé ↗</a></li>
          <li><a href="https://effis.jrc.ec.europa.eu/" target="_blank" rel="noreferrer">EFFIS / Copernicus — périmètres ↗</a></li>
        </ul>
        <p class="fine-print">« Quasi temps réel » dépend des passages satellites et des délais de publication. Les licences des données restent celles de chaque fournisseur.</p>
      </div>
    </section>
  </div>
</template>
