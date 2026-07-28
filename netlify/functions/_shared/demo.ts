import type { FireObservation, IncidentResponse } from "../../../src/types";

export function createServerDemo(now = new Date()): IncidentResponse {
  const samples = [
    [43.945, 5.316, 2, "Suomi NPP", "VIIRS", "Secteur d’Apt", "Vaucluse (84)", ["Apt", "Saint-Saturnin-lès-Apt"]],
    [43.952, 5.325, 8, "NOAA-20", "VIIRS", "Secteur d’Apt", "Vaucluse (84)", ["Apt", "Saint-Saturnin-lès-Apt"]],
    [42.528, 9.392, 29, "NOAA-21", "VIIRS", "Secteur de Lucciana", "Haute-Corse (2B)", ["Lucciana"]],
    [44.153, -1.057, 46, "Terra", "MODIS", "Secteur de Labouheyre", "Landes (40)", ["Labouheyre"]],
    [43.106, 2.327, 72, "Suomi NPP", "VIIRS", "Secteur de Carcassonne", "Aude (11)", ["Carcassonne"]],
    [43.112, 2.334, 78, "NOAA-20", "VIIRS", "Secteur de Carcassonne", "Aude (11)", ["Carcassonne"]],
    [43.118, 2.341, 91, "NOAA-21", "VIIRS", "Secteur de Carcassonne", "Aude (11)", ["Carcassonne"]],
    [44.622, 4.381, 143, "NOAA-20", "VIIRS", "Secteur d’Aubenas", "Ardèche (07)", ["Aubenas"]],
  ] as const;
  const observations: FireObservation[] = samples.map(([latitude, longitude, hours, satellite, instrument, locationLabel, department, nearbyCommunes], index) => {
    const observedAt = new Date(now.getTime() - hours * 3_600_000);
    return {
      id: `demo-${index + 1}`,
      latitude,
      longitude,
      observedAt: observedAt.toISOString(),
      importedAt: new Date(observedAt.getTime() + 18 * 60_000).toISOString(),
      satellite,
      instrument,
      confidence: index % 3 === 0 ? "low" : index % 3 === 1 ? "nominal" : "high",
      frp: 4.2 + index * 2.7,
      brightness: 307 + index * 3.8,
      sourceName: "NASA FIRMS — données de démonstration",
      sourceUrl: "https://firms.modaps.eosdis.nasa.gov/",
      license: "NASA Earth Science Data and Information System policy",
      locationLabel,
      department,
      nearbyCommunes: [...nearbyCommunes],
    };
  });
  return {
    observations,
    meta: {
      mode: "demo",
      generatedAt: now.toISOString(),
      sourceStatus: "demo",
      message: "Données illustratives générées localement — aucune situation réelle ne doit en être déduite.",
      observationCount: observations.length,
    },
  };
}
