import { describe, expect, it } from "vitest";
import { createDemoResponse } from "@/data/demo";
import { filterEventsAtTime, groupObservations } from "@/lib/events";

describe("groupObservations", () => {
  it("regroupe les observations proches sans perdre les données brutes", () => {
    const now = new Date("2026-07-28T12:00:00.000Z");
    const observations = createDemoResponse(now).observations;
    const events = groupObservations(observations);

    expect(events.some((event) => event.status === "consolidated")).toBe(true);
    expect(events.flatMap((event) => event.observations).map((item) => item.id).sort()).toEqual(
      observations.map((item) => item.id).sort(),
    );
  });

  it("ne fusionne pas deux observations éloignées", () => {
    const response = createDemoResponse(new Date("2026-07-28T12:00:00.000Z"));
    const events = groupObservations([response.observations[0], response.observations[2]]);
    expect(events).toHaveLength(2);
    expect(events.every((event) => event.status === "detection")).toBe(true);
  });
});

describe("filterEventsAtTime", () => {
  it("exclut les observations postérieures à l'instant choisi", () => {
    const now = new Date("2026-07-28T12:00:00.000Z");
    const observations = createDemoResponse(now).observations;
    const events = groupObservations(observations);
    const selected = new Date(now.getTime() - 50 * 3_600_000);
    const filtered = filterEventsAtTime(events, selected);

    expect(
      filtered.flatMap((event) => event.observations).every(
        (observation) => new Date(observation.observedAt).getTime() <= selected.getTime(),
      ),
    ).toBe(true);
  });
});
