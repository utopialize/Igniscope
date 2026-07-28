<script setup lang="ts">
import { computed, onBeforeUnmount, ref, watch } from "vue";
import type { FireObservation } from "@/types";
import { buildHourRange, formatDateTime, selectedHourIndex } from "@/lib/time";

const props = defineProps<{
  observations: FireObservation[];
  selectedTime: string;
}>();

const emit = defineEmits<{
  change: [isoTime: string];
}>();

const hours = computed(() => buildHourRange(new Date()));
const index = computed(() => selectedHourIndex(hours.value[0], new Date(props.selectedTime)));
const playing = ref(false);
let timer: ReturnType<typeof setInterval> | undefined;

const activity = computed(() => {
  const buckets = Array.from({ length: 168 }, () => 0);
  const start = hours.value[0].getTime();
  for (const observation of props.observations) {
    const bucket = Math.floor((new Date(observation.observedAt).getTime() - start) / 3_600_000);
    if (bucket >= 0 && bucket < buckets.length) buckets[bucket] += 1;
  }
  const max = Math.max(1, ...buckets);
  return buckets.map((value) => ({ value, height: value ? Math.max(22, (value / max) * 100) : 4 }));
});

function setIndex(nextIndex: number) {
  emit("change", hours.value[Math.max(0, Math.min(167, nextIndex))].toISOString());
}

function togglePlayback() {
  playing.value = !playing.value;
  if (playing.value) {
    timer = setInterval(() => {
      if (index.value >= 167) setIndex(0);
      else setIndex(index.value + 1);
    }, 650);
  }
}

function stopTimer() {
  if (timer) clearInterval(timer);
  timer = undefined;
}

watch(playing, (active) => {
  if (!active) stopTimer();
});
onBeforeUnmount(stopTimer);
</script>

<template>
  <section class="timeline-shell" aria-label="Historique des sept derniers jours">
    <div class="timeline-topline">
      <button
        class="icon-button play-button"
        type="button"
        :aria-label="playing ? 'Mettre la lecture en pause' : 'Lire l’évolution'"
        :title="playing ? 'Pause' : 'Lire l’évolution'"
        @click="togglePlayback"
      >
        <span aria-hidden="true">{{ playing ? "Ⅱ" : "▶" }}</span>
      </button>
      <div>
        <span class="eyebrow">Instant affiché</span>
        <strong>{{ formatDateTime(selectedTime) }}</strong>
      </div>
      <button class="text-button timeline-now" type="button" @click="setIndex(167)">Maintenant</button>
    </div>

    <div class="timeline-track">
      <div class="activity-bars" aria-hidden="true">
        <span
          v-for="(bucket, bucketIndex) in activity"
          :key="bucketIndex"
          :class="{ active: bucket.value > 0, elapsed: bucketIndex <= index }"
          :style="{ height: `${bucket.height}%` }"
        ></span>
      </div>
      <input
        :value="index"
        class="timeline-range"
        type="range"
        min="0"
        max="167"
        step="1"
        :aria-valuetext="formatDateTime(selectedTime)"
        aria-label="Date et heure affichées"
        @input="setIndex(Number(($event.target as HTMLInputElement).value))"
      />
    </div>
    <div class="timeline-labels" aria-hidden="true">
      <span>J−7</span>
      <span>J−5</span>
      <span>J−3</span>
      <span>J−1</span>
      <span>Aujourd’hui</span>
    </div>
  </section>
</template>
