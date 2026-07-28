import type { FireObservation, IncidentResponse } from "@/types";

const places = [
  { lat: 43.945, lon: 5.316, label: "Secteur d’Apt", department: "Vaucluse (84)", communes: ["Apt", "Saint-Saturnin-lès-Apt"], sensor: "VIIRS", satellite: "Suomi NPP" },
  { lat: 43.952, lon: 5.325, label: "Secteur d’Apt", department: "Vaucluse (84)", communes: ["Apt", "Saint-Saturnin-lès-Apt"], sensor: "VIIRS", satellite: "NOAA-20" },
  { lat: 42.528, lon: 9.392, label: "Secteur de Lucciana", department: "Haute-Corse (2B)", communes: ["Lucciana"], sensor: "VIIRS", satellite: "NOAA-21" },
  { lat: 44.153, lon: -1.057, label: "Secteur de Labouheyre", department: "Landes (40)", communes: ["Labouheyre"], sensor: "MODIS", satellite: "Terra" },
  { lat: 43.106, lon: 2.327, label: "Secteur de Carcassonne", department: "Aude (11)", communes: ["Carcassonne"], sensor: "VIIRS", satellite: "Suomi NPP" },
  { lat: 43.112, lon: 2.334, label: "Secteur de Carcassonne", department: "Aude (11)", communes: ["Carcassonne"], sensor: "VIIRS", satellite: "NOAA-20" },
  { lat: 43.118, lon: 2.341, label: "Secteur de Carcassonne", department: "Aude (11)", communes: ["Carcassonne"], sensor: "VIIRS", satellite: "NOAA-21" },
  { lat: 44.622, lon: 4.381, label: "Secteur d’Aubenas", department: "Ardèche (07)", communes: ["Aubenas"], sensor: "VIIRS", satellite: "NOAA-20" },
] as const;

const offsets = [2, 8, 29, 46, 72, 78, 91, 143];

export function createDemoResponse(now = new Date()): IncidentResponse {
  const observations: FireObservation[] = places.map((place, index) => {
    const observedAt = new Date(now.getTime() - offsets[index] * 3_600_000);
    const importedAt = new Date(observedAt.getTime() + 18 * 60_000);
    return {
      id: `demo-${index + 1}`,
      latitude: place.lat,
      longitude: place.lon,
      observedAt: observedAt.toISOString(),
      importedAt: importedAt.toISOString(),
      satellite: place.satellite,
      instrument: place.sensor,
      confidence: index % 3 === 0 ? "low" : index % 3 === 1 ? "nominal" : "high",
      frp: 4.2 + index * 2.7,
      brightness: 307 + index * 3.8,
      sourceName: "NASA FIRMS — données de démonstration",
      sourceUrl: "https://firms.modaps.eosdis.nasa.gov/",
      license: "NASA Earth Science Data and Information System policy",
      locationLabel: place.label,
      department: place.department,
      nearbyCommunes: [...place.communes],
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
