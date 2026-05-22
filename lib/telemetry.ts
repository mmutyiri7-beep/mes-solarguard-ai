import type { TelemetryMetric, TelemetryPoint, TelemetryRange } from "@/lib/types";

const RANGE_CONFIG: Record<TelemetryRange, { points: number; stepMs: number }> = {
  "1h": { points: 28, stepMs: 2.2 * 60 * 1000 },
  "24h": { points: 48, stepMs: 30 * 60 * 1000 },
  "7d": { points: 56, stepMs: 3 * 60 * 60 * 1000 }
};

const METRIC_LIMITS: Record<TelemetryMetric, { min: number; max: number; precision: number }> = {
  soc: { min: 4, max: 100, precision: 1 },
  solar: { min: 0, max: 5800, precision: 0 },
  load: { min: 80, max: 6100, precision: 0 },
  temp: { min: 18, max: 96, precision: 1 }
};

export interface GenerateTimeSeriesOptions {
  metric?: TelemetryMetric;
  range?: TelemetryRange;
  systemId?: string;
  anomalyProfile?: "stable" | "soc_drop" | "overheat" | "load_spike" | "solar_drop";
}

function hash(input: string) {
  let value = 2166136261;
  for (let index = 0; index < input.length; index += 1) {
    value ^= input.charCodeAt(index);
    value = Math.imul(value, 16777619);
  }
  return Math.abs(value);
}

function clamp(value: number, min: number, max: number) {
  return Math.min(max, Math.max(min, value));
}

function round(value: number, precision: number) {
  const factor = 10 ** precision;
  return Math.round(value * factor) / factor;
}

function formatTime(date: Date, range: TelemetryRange) {
  if (range === "7d") {
    return date.toLocaleDateString("en-US", { weekday: "short", hour: "2-digit" });
  }

  return date.toLocaleTimeString("en-US", { hour: "2-digit", minute: "2-digit" });
}

function anomalyForPoint(
  value: number,
  metric: TelemetryMetric,
  profile: GenerateTimeSeriesOptions["anomalyProfile"],
  index: number,
  total: number
) {
  const inRecentWindow = index >= total - 7 && index <= total - 3;
  if (!inRecentWindow || !profile || profile === "stable") {
    return { value, anomaly: false };
  }

  if (profile === "soc_drop" && metric === "soc") {
    return { value: value - 32, anomaly: true };
  }

  if (profile === "overheat" && metric === "temp") {
    return { value: value + 34, anomaly: true };
  }

  if (profile === "load_spike" && metric === "load") {
    return { value: value + 1600, anomaly: true };
  }

  if (profile === "solar_drop" && metric === "solar") {
    return { value: value * 0.34, anomaly: true };
  }

  return { value, anomaly: false };
}

export function generateTimeSeries(base: number, options: GenerateTimeSeriesOptions = {}): TelemetryPoint[] {
  const metric = options.metric ?? "solar";
  const range = options.range ?? "1h";
  const systemSeed = hash(options.systemId ?? "mes-system");
  const config = RANGE_CONFIG[range];
  const liveBucket = Math.floor(Date.now() / 3000);
  const now = Date.now();
  const limits = METRIC_LIMITS[metric];

  return Array.from({ length: config.points }).map((_, index) => {
    const timestamp = new Date(now - (config.points - index - 1) * config.stepMs);
    const cycle = Math.sin((index + liveBucket / 4 + systemSeed % 13) / 4);
    const slowerCycle = Math.cos((index + systemSeed % 19) / 8);
    const jitter = ((hash(`${systemSeed}-${liveBucket}-${index}-${metric}`) % 100) / 100 - 0.5) * 2;

    const volatility = metric === "soc" ? 4 : metric === "temp" ? 3 : 180;
    const trend = metric === "soc" ? slowerCycle * 5 : metric === "temp" ? cycle * 4 : cycle * 420;
    const rawValue = base + trend + jitter * volatility;
    const anomaly = anomalyForPoint(rawValue, metric, options.anomalyProfile, index, config.points);
    const value = round(clamp(anomaly.value, limits.min, limits.max), limits.precision);

    return {
      timestamp: timestamp.toISOString(),
      time: formatTime(timestamp, range),
      value,
      anomaly: anomaly.anomaly
    };
  });
}
