import type { MlAnalysis } from "@/lib/types";

export interface MlTelemetryInput {
  soc: number;
  solar: number;
  load: number;
  temp: number;
}

function resolveEndpoint(origin?: string) {
  const configured = process.env.ML_API_URL;
  if (configured) {
    return configured.endsWith("/analyze") ? configured : `${configured.replace(/\/$/, "")}/analyze`;
  }

  return origin ? new URL("/api/analyze", origin).toString() : undefined;
}

export function localAnalyzeTelemetry(input: MlTelemetryInput): MlAnalysis {
  const signals: string[] = [];
  let risk = 0.08;

  if (input.temp > 70) {
    risk += 0.35;
    signals.push("Thermal excursion above 70 C");
  }

  if (input.soc < 30) {
    risk += 0.24;
    signals.push("Battery SOC below operating reserve");
  }

  if (input.load > input.solar) {
    risk += 0.22;
    signals.push("Load is exceeding current solar generation");
  }

  if (input.solar < 800 && input.load > 1800) {
    risk += 0.18;
    signals.push("Generation collapse under active load");
  }

  const riskScore = Math.min(0.98, Number(risk.toFixed(2)));
  const status = riskScore >= 0.52 ? "ANOMALY" : "NORMAL";

  return {
    status,
    risk_score: riskScore,
    confidence: status === "ANOMALY" ? 0.91 : 0.86,
    signals: signals.length ? signals : ["No critical telemetry deviation detected"],
    recommendation:
      status === "ANOMALY"
        ? "Prioritize technician review and inspect inverter, thermal, and battery telemetry."
        : "Continue monitoring on standard cadence."
  };
}

export async function analyzeTelemetry(input: MlTelemetryInput, origin?: string): Promise<MlAnalysis> {
  const endpoint = resolveEndpoint(origin);
  if (!endpoint) return localAnalyzeTelemetry(input);

  try {
    const response = await fetch(endpoint, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify(input),
      cache: "no-store"
    });

    if (!response.ok) {
      throw new Error(`ML API returned ${response.status}`);
    }

    return (await response.json()) as MlAnalysis;
  } catch {
    return localAnalyzeTelemetry(input);
  }
}
