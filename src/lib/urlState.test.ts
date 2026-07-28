import { describe, expect, it } from "vitest";
import { readUrlState, writeUrlState } from "@/lib/urlState";

describe("URL partageable", () => {
  it("conserve date, position, zoom, vue et événement", () => {
    const state = {
      latitude: 43.945,
      longitude: 5.316,
      zoom: 9.25,
      selectedTime: "2026-07-28T10:00:00.000Z",
      selectedEventId: "evt-42",
      view: "list" as const,
    };
    const url = writeUrlState(state, new URL("https://igniscope.example/"));
    const restored = readUrlState(url, new Date("2026-07-28T12:00:00.000Z"));
    expect(restored).toEqual(state);
  });
});
