import { generateTimeSeries } from "@/lib/telemetry";
import type { SolarSystemSnapshot, SystemDefinition, TelemetryMetric, TelemetryRange } from "@/lib/types";

export const solarInstallations: SystemDefinition[] = [
  {
    id: "mes-gp-001",
    name: "Gauteng Logistics Hub",
    location: "Johannesburg, ZA",
    installer: "MES Energy Ops",
    capacityKw: 420,
    batteryKwh: 950,
    baseSoc: 76,
    baseSolar: 3150,
    baseLoad: 2180,
    baseTemp: 42,
    anomalyProfile: "stable"
  },
  {
    id: "mes-wc-014",
    name: "Cape Coastal Plant",
    location: "Cape Town, ZA",
    installer: "Atlantic Renewables",
    capacityKw: 310,
    batteryKwh: 720,
    baseSoc: 63,
    baseSolar: 2720,
    baseLoad: 2320,
    baseTemp: 46,
    anomalyProfile: "solar_drop"
  },
  {
    id: "mes-kzn-021",
    name: "Durban Cold Chain",
    location: "Durban, ZA",
    installer: "MES Energy Ops",
    capacityKw: 520,
    batteryKwh: 1180,
    baseSoc: 58,
    baseSolar: 3610,
    baseLoad: 3860,
    baseTemp: 51,
    anomalyProfile: "load_spike"
  },
  {
    id: "mes-ec-033",
    name: "Gqeberha Packaging",
    location: "Gqeberha, ZA",
    installer: "SunRail Industrial",
    capacityKw: 280,
    batteryKwh: 640,
    baseSoc: 47,
    baseSolar: 2410,
    baseLoad: 1840,
    baseTemp: 39,
    anomalyProfile: "soc_drop"
  },
  {
    id: "mes-nw-044",
    name: "Rustenburg Smelter",
    location: "Rustenburg, ZA",
    installer: "Northern Grid",
    capacityKw: 760,
    batteryKwh: 1600,
    baseSoc: 82,
    baseSolar: 4310,
    baseLoad: 3370,
    baseTemp: 61,
    anomalyProfile: "overheat"
  },
  {
    id: "mes-fs-052",
    name: "Free State AgriPark",
    location: "Bloemfontein, ZA",
    installer: "Harvest Solar",
    capacityKw: 190,
    batteryKwh: 410,
    baseSoc: 71,
    baseSolar: 1960,
    baseLoad: 1240,
    baseTemp: 38,
    anomalyProfile: "stable"
  },
  {
    id: "mes-lp-063",
    name: "Limpopo Water Works",
    location: "Polokwane, ZA",
    installer: "MES Energy Ops",
    capacityKw: 360,
    batteryKwh: 860,
    baseSoc: 66,
    baseSolar: 2860,
    baseLoad: 2120,
    baseTemp: 44,
    anomalyProfile: "stable"
  },
  {
    id: "mes-mp-079",
    name: "Mpumalanga Quarry",
    location: "Mbombela, ZA",
    installer: "Highveld Power",
    capacityKw: 610,
    batteryKwh: 1330,
    baseSoc: 52,
    baseSolar: 3880,
    baseLoad: 2940,
    baseTemp: 49,
    anomalyProfile: "soc_drop"
  }
];

const metrics: TelemetryMetric[] = ["soc", "solar", "load", "temp"];

function latestValue(series: ReturnType<typeof generateTimeSeries>) {
  return series[series.length - 1]?.value ?? 0;
}

export function getSystemSnapshot(id: string, range: TelemetryRange = "1h"): SolarSystemSnapshot | undefined {
  const definition = solarInstallations.find((system) => system.id === id);
  if (!definition) return undefined;

  const history = metrics.reduce((accumulator, metric) => {
    const base = definition[`base${metric.charAt(0).toUpperCase()}${metric.slice(1)}` as keyof SystemDefinition] as number;
    accumulator[metric] = generateTimeSeries(base, {
      metric,
      range,
      systemId: definition.id,
      anomalyProfile: definition.anomalyProfile
    });
    return accumulator;
  }, {} as SolarSystemSnapshot["history"]);

  return {
    id: definition.id,
    name: definition.name,
    location: definition.location,
    installer: definition.installer,
    capacityKw: definition.capacityKw,
    batteryKwh: definition.batteryKwh,
    anomalyProfile: definition.anomalyProfile,
    soc: latestValue(history.soc),
    solar: latestValue(history.solar),
    load: latestValue(history.load),
    temp: latestValue(history.temp),
    history
  };
}

export function getFleetSnapshots(range: TelemetryRange = "1h") {
  return solarInstallations
    .map((system) => getSystemSnapshot(system.id, range))
    .filter((system): system is SolarSystemSnapshot => Boolean(system));
}
