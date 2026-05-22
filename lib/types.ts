export type TelemetryMetric = "soc" | "solar" | "load" | "temp";

export type TelemetryRange = "1h" | "24h" | "7d";

export type FleetStatus = "HEALTHY" | "WARNING" | "CRITICAL";

export type MlStatus = "NORMAL" | "ANOMALY";

export interface TelemetryPoint {
  timestamp: string;
  time: string;
  value: number;
  anomaly?: boolean;
}

export interface MlAnalysis {
  status: MlStatus;
  risk_score: number;
  confidence: number;
  signals: string[];
  recommendation: string;
}

export interface SystemDefinition {
  id: string;
  name: string;
  location: string;
  installer: string;
  capacityKw: number;
  batteryKwh: number;
  baseSoc: number;
  baseSolar: number;
  baseLoad: number;
  baseTemp: number;
  anomalyProfile: "stable" | "soc_drop" | "overheat" | "load_spike" | "solar_drop";
}

export interface SolarSystemSnapshot {
  id: string;
  name: string;
  location: string;
  installer: string;
  capacityKw: number;
  batteryKwh: number;
  soc: number;
  solar: number;
  load: number;
  temp: number;
  anomalyProfile: SystemDefinition["anomalyProfile"];
  history: Record<TelemetryMetric, TelemetryPoint[]>;
  ml?: MlAnalysis;
  health?: number;
  status?: FleetStatus;
}
