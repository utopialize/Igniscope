<script setup lang="ts">
import { computed, ref } from "vue";
import type { FireEvent } from "@/types";
import { formatDateTime, formatRelative } from "@/lib/time";

const props = defineProps<{
  events: FireEvent[];
  selectedTime: string;
}>();

defineEmits<{
  select: [eventId: string];
  back: [];
}>();

const status = ref<"all" | FireEvent["status"]>("all");
const department = ref("all");
const query = ref("");

const departments = computed(() =>
  [...new Set(props.events.flatMap((event) => (event.department ? [event.department] : [])))].sort((a, b) =>
    a.localeCompare(b, "fr"),
  ),
);

const filtered = computed(() =>
  props.events.filter((event) => {
    const matchesStatus = status.value === "all" || event.status === status.value;
    const matchesDepartment = department.value === "all" || event.department === department.value;
    const search = query.value.trim().toLocaleLowerCase("fr");
    const matchesQuery =
      !search ||
      event.name.toLocaleLowerCase("fr").includes(search) ||
      event.department?.toLocaleLowerCase("fr").includes(search);
    return matchesStatus && matchesDepartment && matchesQuery;
  }),
);

function label(event: FireEvent) {
  if (event.status === "confirmed") return "Confirmé";
  if (event.status === "consolidated") return "Consolidé";
  return "Détection";
}
</script>

<template>
  <main id="main-content" class="list-view">
    <header class="list-header">
      <button class="text-button" type="button" @click="$emit('back')">← Retour à la carte</button>
      <div>
        <span class="eyebrow">Vue accessible</span>
        <h1>Événements au {{ formatDateTime(selectedTime) }}</h1>
        <p>{{ filtered.length }} résultat{{ filtered.length > 1 ? "s" : "" }}, triés par récence.</p>
      </div>
    </header>

    <form class="list-filters" role="search" @submit.prevent>
      <label>
        Rechercher une zone ou un département
        <input v-model="query" type="search" placeholder="Ex. Corse, 43.10…" />
      </label>
      <label>
        Statut
        <select v-model="status">
          <option value="all">Tous les statuts</option>
          <option value="detection">Détection satellite</option>
          <option value="consolidated">Événement consolidé</option>
          <option value="confirmed">Incendie confirmé</option>
        </select>
      </label>
      <label>
        Département
        <select v-model="department">
          <option value="all">Tous les départements</option>
          <option v-for="item in departments" :key="item" :value="item">{{ item }}</option>
        </select>
      </label>
    </form>

    <div v-if="filtered.length" class="event-list-grid">
      <article v-for="event in filtered" :key="event.id" class="event-card">
        <div class="event-card-heading">
          <span class="status-pill" :class="`status-${event.status}`">
            <span aria-hidden="true">{{ event.status === "detection" ? "◇" : event.status === "consolidated" ? "◆" : "●" }}</span>
            {{ label(event) }}
          </span>
          <span>{{ formatRelative(event.lastObservedAt, new Date(selectedTime)) }}</span>
        </div>
        <h2>{{ event.name }}</h2>
        <p>{{ event.observations.length }} détection{{ event.observations.length > 1 ? "s" : "" }} · {{ event.sensors.join(", ") }}</p>
        <dl>
          <div>
            <dt>Première observation</dt>
            <dd>{{ formatDateTime(event.firstObservedAt) }}</dd>
          </div>
          <div>
            <dt>Dernière observation</dt>
            <dd>{{ formatDateTime(event.lastObservedAt) }}</dd>
          </div>
        </dl>
        <button class="primary-button" type="button" @click="$emit('select', event.id)">Voir sur la carte</button>
      </article>
    </div>
    <div v-else class="empty-state">
      <span aria-hidden="true">⌁</span>
      <h2>Aucun événement pour ces filtres</h2>
      <p>Modifiez le statut ou la recherche.</p>
    </div>
  </main>
</template>
