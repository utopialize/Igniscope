import { createHash } from "node:crypto";
import { getStore } from "@netlify/blobs";
import type { Confidence, DatasetMeta, FireObservation } from "../../src/types";

const FIRMS_SOURCES = ["VIIRS_SNPP_NRT", "VIIRS_NOAA20_NRT", "VIIRS_NOAA21_NRT", "MODIS_NRT"] as const;
const FRANCE_BOUNDS = "-5.8,41.0,10.0,51.6";
const DAY_MS = 86_400_000;

function parseCsvLine(line: string): string[] {
  const values: string[] = [];
  let value = "";
  let quoted = false;
  for (let index = 0; index < line.length; index += 1) {
    const character = line[index];
    if (character === '"') {
      if (quoted && line[index + 1] === '"') {
        value += '"';
        index += 1;
      } else quoted = !quoted;
    } else if (character === "," && !quoted) {
      values.push(value);
      value = "";
    } else value += character;
  }
  values.push(value);
  return values;
}

function toConfidence(raw: string): Confidence {
  const value = raw.toLowerCase();
  if (value === "h" || value === "high") return "high";
  if (value === "n" || value === "nominal") return "nominal";
  const numeric = Number(value);
  if (Number.isFinite(numeric)) {
    if (numeric >= 80) return "high";
    if (numeric >= 30) return "nominal";
  }
  return "low";
}

function observationTime(date: string, rawTime: string) {
  const time = rawTime.padStart(4, "0");
  return new Date(`${date}T${time.slice(0, 2)}:${time.slice(2)}:00Z`);
}

export function parseFirmsCsv(csv: string, importedAt = new Date()): FireObservation[] {
  const lines = csv.trim().split(/\r?\n/).filter(Boolean);
  if (lines.length < 2) return [];
  const headers = parseCsvLine(lines[0]).map((header) => header.trim());
  const indexOf = (name: string) => headers.indexOf(name);

  return lines.slice(1).flatMap((line): FireObservation[] => {
    const values = parseCsvLine(line);
    const latitude = Number(values[indexOf("latitude")]);
    const longitude = Number(values[indexOf("longitude")]);
    const date = values[indexOf("acq_date")];
    const rawTime = values[indexOf("acq_time")];
    const observedAt = observationTime(date, rawTime);
    if (
      !Number.isFinite(latitude) ||
      !Number.isFinite(longitude) ||
      latitude < 41 ||
      latitude > 51.6 ||
      longitude < -5.8 ||
      longitude > 10 ||
      Number.isNaN(observedAt.getTime())
    ) {
      return [];
    }
    const satellite = values[indexOf("satellite")] || "Inconnu";
    const instrument = values[indexOf("instrument")] || "Inconnu";
    const identity = `${latitude.toFixed(5)}:${longitude.toFixed(5)}:${observedAt.toISOString()}:${satellite}:${instrument}`;
    const brightnessIndex = indexOf("bright_ti4") >= 0 ? indexOf("bright_ti4") : indexOf("brightness");
    const frpIndex = indexOf("frp");
    const confidenceIndex = indexOf("confidence");
    const brightness = Number(values[brightnessIndex]);
    const frp = Number(values[frpIndex]);
    return [
      {
        id: createHash("sha256").update(identity).digest("hex").slice(0, 24),
        latitude,
        longitude,
        observedAt: observedAt.toISOString(),
        importedAt: importedAt.toISOString(),
        satellite,
        instrument,
        confidence: toConfidence(values[confidenceIndex] ?? ""),
        brightness: Number.isFinite(brightness) ? brightness : undefined,
        frp: Number.isFinite(frp) ? frp : undefined,
        sourceName: "NASA FIRMS",
        sourceUrl: "https://firms.modaps.eosdis.nasa.gov/",
        license: "NASA Earth Science Data and Information System policy",
      },
    ];
  });
}

function dayKey(date: string) {
  return `days/${date}.json`;
}

async function fetchSource(mapKey: string, source: (typeof FIRMS_SOURCES)[number]) {
  const url = `https://firms.modaps.eosdis.nasa.gov/api/area/csv/${encodeURIComponent(mapKey)}/${source}/${FRANCE_BOUNDS}/1`;
  const response = await fetch(url, {
    headers: { Accept: "text/csv", "User-Agent": "Igniscope/0.1 (+https://github.com/)" },
  });
  if (!response.ok) throw new Error(`${source}: HTTP ${response.status}`);
  return parseFirmsCsv(await response.text());
}

export default async function handler() {
  const mapKey = process.env.FIRMS_MAP_KEY;
  if (!mapKey) {
    return new Response(JSON.stringify({ ok: false, error: "FIRMS_MAP_KEY absente" }), {
      status: 503,
      headers: { "content-type": "application/json" },
    });
  }

  const importedAt = new Date();
  const results = await Promise.allSettled(FIRMS_SOURCES.map((source) => fetchSource(mapKey, source)));
  const observations = results.flatMap((result) => (result.status === "fulfilled" ? result.value : []));
  const errors = results.flatMap((result) =>
    result.status === "rejected" ? [result.reason instanceof Error ? result.reason.message : "Erreur FIRMS"] : [],
  );
  if (!observations.length) {
    console.error("firms_sync_failed", errors.join(" | "));
    return new Response(JSON.stringify({ ok: false, errors }), {
      status: 502,
      headers: { "content-type": "application/json" },
    });
  }

  const store = getStore("igniscope-fire-data");
  const byDay = new Map<string, FireObservation[]>();
  for (const observation of observations) {
    const date = observation.observedAt.slice(0, 10);
    byDay.set(date, [...(byDay.get(date) ?? []), observation]);
  }
  for (const [date, fresh] of byDay) {
    const key = dayKey(date);
    const existing = ((await store.get(key, { type: "json" })) as FireObservation[] | null) ?? [];
    const deduplicated = new Map(existing.map((observation) => [observation.id, observation]));
    fresh.forEach((observation) => deduplicated.set(observation.id, observation));
    await store.setJSON(key, [...deduplicated.values()]);
  }

  const oldestAllowed = new Date(importedAt.getTime() - 8 * DAY_MS).toISOString().slice(0, 10);
  const listed = await store.list({ prefix: "days/" });
  await Promise.all(
    listed.blobs
      .filter((blob) => blob.key.slice(5, 15) < oldestAllowed)
      .map((blob) => store.delete(blob.key)),
  );

  const meta: DatasetMeta = {
    mode: "live",
    generatedAt: importedAt.toISOString(),
    lastSuccessfulSync: importedAt.toISOString(),
    sourceStatus: errors.length ? "delayed" : "available",
    message: errors.length ? `Sources partielles : ${errors.join(", ")}` : undefined,
    observationCount: observations.length,
  };
  await store.setJSON("sync-status.json", meta);

  return new Response(JSON.stringify({ ok: true, imported: observations.length, warnings: errors }), {
    headers: { "content-type": "application/json" },
  });
}

export const config = {
  schedule: "*/15 * * * *",
};
