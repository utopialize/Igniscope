import distance from "@turf/distance";
import { point } from "@turf/helpers";
import type { Confidence, FireEvent, FireObservation } from "@/types";

const CONFIDENCE_WEIGHT: Record<Confidence, number> = {
  low: 0,
  nominal: 1,
  high: 2,
  official: 3,
};

function eventCenter(observations: FireObservation[]): [number, number] {
  const total = observations.reduce(
    (sum, observation) => [sum[0] + observation.longitude, sum[1] + observation.latitude],
    [0, 0],
  );
  return [total[0] / observations.length, total[1] / observations.length];
}

function bestConfidence(observations: FireObservation[]): Confidence {
  return observations.reduce<Confidence>(
    (best, observation) =>
      CONFIDENCE_WEIGHT[observation.confidence] > CONFIDENCE_WEIGHT[best]
        ? observation.confidence
        : best,
    "low",
  );
}

function canJoin(observation: FireObservation, group: FireObservation[], maxDistanceKm: number, maxHours: number) {
  const [longitude, latitude] = eventCenter(group);
  const distanceKm = distance(
    point([observation.longitude, observation.latitude]),
    point([longitude, latitude]),
    { units: "kilometers" },
  );
  const latestTime = Math.max(...group.map((item) => new Date(item.observedAt).getTime()));
  const timeDifference = Math.abs(new Date(observation.observedAt).getTime() - latestTime) / 3_600_000;
  return distanceKm <= maxDistanceKm && timeDifference <= maxHours;
}

export function groupObservations(
  observations: FireObservation[],
  maxDistanceKm = 2,
  maxHours = 24,
): FireEvent[] {
  const sorted = [...observations].sort(
    (a, b) => new Date(a.observedAt).getTime() - new Date(b.observedAt).getTime(),
  );
  const groups: FireObservation[][] = [];

  for (const observation of sorted) {
    const target = groups.find((group) => canJoin(observation, group, maxDistanceKm, maxHours));
    if (target) target.push(observation);
    else groups.push([observation]);
  }

  return groups
    .map((group) => {
      const [longitude, latitude] = eventCenter(group);
      const times = group.map((item) => new Date(item.observedAt).getTime());
      const sensors = [...new Set(group.map((item) => `${item.instrument} · ${item.satellite}`))];
      const firstId = [...group].sort((a, b) => a.id.localeCompare(b.id))[0].id;
      return {
        id: `evt-${firstId}`,
        name: group.find((item) => item.locationLabel)?.locationLabel ?? `Zone observée · ${latitude.toFixed(2)}°, ${longitude.toFixed(2)}°`,
        department: group.find((item) => item.department)?.department,
        nearbyCommunes: [...new Set(group.flatMap((item) => item.nearbyCommunes ?? []))],
        status: group.length >= 2 ? "consolidated" : "detection",
        confidence: bestConfidence(group),
        firstObservedAt: new Date(Math.min(...times)).toISOString(),
        lastObservedAt: new Date(Math.max(...times)).toISOString(),
        latitude,
        longitude,
        observations: group,
        sensors,
        officialSources: [],
      } satisfies FireEvent;
    })
    .sort((a, b) => new Date(b.lastObservedAt).getTime() - new Date(a.lastObservedAt).getTime());
}

export function filterEventsAtTime(events: FireEvent[], selectedTime: Date, lookbackHours = 168): FireEvent[] {
  const upper = selectedTime.getTime();
  const lower = upper - lookbackHours * 3_600_000;
  return events
    .map((event) => {
      const observations = event.observations.filter((observation) => {
        const time = new Date(observation.observedAt).getTime();
        return time <= upper && time >= lower;
      });
      if (!observations.length) return null;
      const [longitude, latitude] = eventCenter(observations);
      const times = observations.map((item) => new Date(item.observedAt).getTime());
      return {
        ...event,
        status: observations.length >= 2 ? event.status : "detection",
        confidence: bestConfidence(observations),
        observations,
        latitude,
        longitude,
        firstObservedAt: new Date(Math.min(...times)).toISOString(),
        lastObservedAt: new Date(Math.max(...times)).toISOString(),
      } satisfies FireEvent;
    })
    .filter((event): event is FireEvent => event !== null);
}

export function eventAgeCategory(event: FireEvent, selectedTime: Date): "recent" | "older" {
  const ageHours = (selectedTime.getTime() - new Date(event.lastObservedAt).getTime()) / 3_600_000;
  return ageHours <= 24 ? "recent" : "older";
}
