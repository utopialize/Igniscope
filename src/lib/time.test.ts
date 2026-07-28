import { describe, expect, it } from "vitest";
import { buildHourRange, floorToHour, selectedHourIndex } from "@/lib/time";

describe("timeline", () => {
  it("construit exactement 168 heures et retrouve l'index sélectionné", () => {
    const end = new Date("2026-07-28T12:42:00.000Z");
    const hours = buildHourRange(end);
    expect(hours).toHaveLength(168);
    expect(hours[167].toISOString()).toBe("2026-07-28T12:00:00.000Z");
    expect(selectedHourIndex(hours[0], hours[42])).toBe(42);
  });

  it("arrondit à l'heure inférieure", () => {
    expect(floorToHour(new Date("2026-07-28T12:59:59.999Z")).toISOString()).toBe(
      "2026-07-28T12:00:00.000Z",
    );
  });
});
