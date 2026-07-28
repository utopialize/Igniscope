export type Confidence = "low" | "nominal" | "high" | "official";
export type EventStatus = "detection" | "consolidated" | "confirmed";

export interface FireObservation {
  id: string;
  latitude: number;
  longitude: number;
  observedAt: string;
  importedAt: string;
  satellite: string;
  instrument: string;
  confidence: Confidence;
  frp?: number;
  brightness?: number;
  sourceName: string;
  sourceUrl: string;
  license: string;
  locationLabel?: string;
  department?: string;
  nearbyCommunes?: string[];
}

export interface OfficialSource {
  title: string;
  url: string;
  publishedAt: string;
  publisher: string;
}

export interface FireEvent {
  id: string;
  name: string;
  department?: string;
  nearbyCommunes: string[];
  status: EventStatus;
  confidence: Confidence;
  firstObservedAt: string;
  lastObservedAt: string;
  latitude: number;
  longitude: number;
  observations: FireObservation[];
  sensors: string[];
  officialSources: OfficialSource[];
  burnedAreaHa?: number;
}

export interface DatasetMeta {
  mode: "live" | "demo";
  generatedAt: string;
  lastSuccessfulSync?: string;
  sourceStatus: "available" | "delayed" | "unavailable" | "demo";
  message?: string;
  observationCount: number;
}

export interface IncidentResponse {
  observations: FireObservation[];
  meta: DatasetMeta;
}

export interface MapState {
  latitude: number;
  longitude: number;
  zoom: number;
  selectedTime: string;
  selectedEventId?: string;
  view: "map" | "list";
}

export interface WindData {
  speed: number;
  direction: number;
  observedAt: string;
  sourceUrl: string;
}
