import { getStore } from "@netlify/blobs";
import type { DatasetMeta, FireObservation, IncidentResponse } from "../../src/types";
import { createServerDemo } from "./_shared/demo";

const DAY_MS = 86_400_000;

function json(body: unknown, status = 200, cache = "public, max-age=60, s-maxage=300") {
  return new Response(JSON.stringify(body), {
    status,
    headers: {
      "content-type": "application/json; charset=utf-8",
      "cache-control": cache,
      "access-control-allow-origin": "*",
      "x-content-type-options": "nosniff",
    },
  });
}

function dayKey(date: Date) {
  return `days/${date.toISOString().slice(0, 10)}.json`;
}

export default async function handler(request: Request) {
  if (request.method !== "GET") return json({ error: "Méthode non autorisée" }, 405, "no-store");

  const url = new URL(request.url);
  const requestedHours = Number(url.searchParams.get("hours") ?? "168");
  const hours = Number.isFinite(requestedHours) ? Math.max(1, Math.min(168, requestedHours)) : 168;
  const now = new Date();
  const minimumTime = now.getTime() - hours * 3_600_000;

  try {
    const store = getStore("igniscope-fire-data");
    const keys = Array.from({ length: 8 }, (_, index) => dayKey(new Date(now.getTime() - index * DAY_MS)));
    const results = await Promise.all(
      keys.map((key) => store.get(key, { type: "json" }) as Promise<FireObservation[] | null>),
    );
    const observations = results
      .flatMap((result) => result ?? [])
      .filter((observation) => {
        const observed = new Date(observation.observedAt).getTime();
        return Number.isFinite(observed) && observed >= minimumTime && observed <= now.getTime() + 3_600_000;
      })
      .sort((a, b) => new Date(b.observedAt).getTime() - new Date(a.observedAt).getTime());

    if (!observations.length) return json(createServerDemo(now));

    const storedMeta = (await store.get("sync-status.json", { type: "json" })) as
      | Partial<DatasetMeta>
      | null;
    const lastSync = storedMeta?.lastSuccessfulSync;
    const ageMinutes = lastSync ? (now.getTime() - new Date(lastSync).getTime()) / 60_000 : Infinity;
    const meta: DatasetMeta = {
      mode: "live",
      generatedAt: now.toISOString(),
      lastSuccessfulSync: lastSync,
      sourceStatus: ageMinutes > 60 ? "delayed" : "available",
      message: ageMinutes > 60 ? "La dernière synchronisation FIRMS date de plus d’une heure." : undefined,
      observationCount: observations.length,
    };
    return json({ observations, meta } satisfies IncidentResponse);
  } catch (error) {
    console.error("incidents_read_failed", error instanceof Error ? error.message : "unknown");
    return json(createServerDemo(now));
  }
}
