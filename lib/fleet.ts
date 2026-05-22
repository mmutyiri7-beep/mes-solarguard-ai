import type { FleetStatus, SolarSystemSnapshot } from "@/lib/types";

export function calculateHealth(system: Partial<SolarSystemSnapshot>) {
  let score = 100;

  if ((system.temp ?? 0) > 70) score -= 25;
  if ((system.soc ?? 100) < 30) score -= 20;
  if ((system.load ?? 0) > (system.solar ?? 0)) score -= 30;
  if (system.ml?.status === "ANOMALY") score -= 25;
  if ((system.ml?.risk_score ?? 0) > 0.82) score -= 10;

  return Math.max(0, Math.round(score));
}

export function getFleetStatus(health: number, risk: number): FleetStatus {
  if (health < 55 || risk >= 0.78) return "CRITICAL";
  if (health < 78 || risk >= 0.48) return "WARNING";
  return "HEALTHY";
}

export function averageHealth(systems: Array<Pick<SolarSystemSnapshot, "health">>) {
  if (!systems.length) return 0;
  return systems.reduce((total, system) => total + (system.health ?? 0), 0) / systems.length;
}
