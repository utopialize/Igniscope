import { describe, expect, it } from "vitest";
import { parseFirmsCsv } from "../../netlify/functions/sync-firms";

describe("import FIRMS", () => {
  it("valide et transforme un CSV VIIRS en observation traçable", () => {
    const csv = [
      "latitude,longitude,bright_ti4,scan,track,acq_date,acq_time,satellite,instrument,confidence,version,bright_ti5,frp,daynight",
      "43.945,5.316,321.4,0.4,0.4,2026-07-28,0937,N20,VIIRS,h,2.0NRT,287.1,14.6,D",
    ].join("\n");
    const observations = parseFirmsCsv(csv, new Date("2026-07-28T10:00:00.000Z"));
    expect(observations).toHaveLength(1);
    expect(observations[0]).toMatchObject({
      latitude: 43.945,
      longitude: 5.316,
      observedAt: "2026-07-28T09:37:00.000Z",
      confidence: "high",
      frp: 14.6,
      sourceName: "NASA FIRMS",
    });
  });

  it("rejette les lignes hors périmètre", () => {
    const csv = [
      "latitude,longitude,acq_date,acq_time,satellite,instrument,confidence,frp",
      "10.0,5.0,2026-07-28,0937,N20,VIIRS,h,14.6",
    ].join("\n");
    expect(parseFirmsCsv(csv)).toEqual([]);
  });
});
