import type { MapState } from "@/types";

const FRANCE_CENTER = { latitude: 46.55, longitude: 2.45, zoom: 5.2 };

function validNumber(value: string | null, fallback: number): number {
  const parsed = Number(value);
  return Number.isFinite(parsed) ? parsed : fallback;
}

export function readUrlState(url = new URL(window.location.href), now = new Date()): MapState {
  const selected = new Date(url.searchParams.get("t") ?? now.toISOString());
  return {
    latitude: validNumber(url.searchParams.get("lat"), FRANCE_CENTER.latitude),
    longitude: validNumber(url.searchParams.get("lng"), FRANCE_CENTER.longitude),
    zoom: validNumber(url.searchParams.get("z"), FRANCE_CENTER.zoom),
    selectedTime: Number.isNaN(selected.getTime()) ? now.toISOString() : selected.toISOString(),
    selectedEventId: url.searchParams.get("event") ?? undefined,
    view: url.searchParams.get("view") === "list" ? "list" : "map",
  };
}

export function writeUrlState(state: MapState, base = new URL(window.location.href)): URL {
  const url = new URL(base);
  url.search = "";
  url.searchParams.set("lat", state.latitude.toFixed(4));
  url.searchParams.set("lng", state.longitude.toFixed(4));
  url.searchParams.set("z", state.zoom.toFixed(2));
  url.searchParams.set("t", state.selectedTime);
  if (state.selectedEventId) url.searchParams.set("event", state.selectedEventId);
  if (state.view === "list") url.searchParams.set("view", "list");
  return url;
}
