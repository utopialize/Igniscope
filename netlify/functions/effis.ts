export default async function handler() {
  const sourceUrl = process.env.EFFIS_GEOJSON_URL;
  if (!sourceUrl) {
    return Response.json(
      {
        type: "FeatureCollection",
        features: [],
        meta: {
          status: "unavailable",
          message: "Aucun flux GeoJSON EFFIS n’est configuré sur ce déploiement.",
          source: "EFFIS / Copernicus",
        },
      },
      { headers: { "cache-control": "public, max-age=300, s-maxage=1800" } },
    );
  }
  try {
    const response = await fetch(sourceUrl, { headers: { Accept: "application/geo+json, application/json" } });
    if (!response.ok) throw new Error(`EFFIS HTTP ${response.status}`);
    const body = (await response.json()) as {
      type?: string;
      features?: Array<{ type?: string; geometry?: { type?: string; coordinates?: unknown }; properties?: unknown }>;
    };
    if (body.type !== "FeatureCollection" || !Array.isArray(body.features) || body.features.length > 5000) {
      throw new Error("GeoJSON EFFIS invalide ou trop volumineux");
    }
    const features = body.features.filter(
      (feature) =>
        feature?.type === "Feature" &&
        (feature.geometry?.type === "Polygon" || feature.geometry?.type === "MultiPolygon") &&
        Array.isArray(feature.geometry.coordinates),
    );
    return Response.json(
      {
        type: "FeatureCollection",
        features,
        meta: { status: "available", source: "EFFIS / Copernicus" },
      },
      { headers: { "cache-control": "public, max-age=300, s-maxage=1800" } },
    );
  } catch (error) {
    console.error("effis_fetch_failed", error instanceof Error ? error.message : "unknown");
    return Response.json(
      {
        type: "FeatureCollection",
        features: [],
        meta: { status: "unavailable", message: "Le flux EFFIS est momentanément indisponible." },
      },
      { status: 502, headers: { "cache-control": "no-store" } },
    );
  }
}
