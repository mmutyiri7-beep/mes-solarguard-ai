"use client";

import Link from "next/link";
import { useParams } from "next/navigation";
import { useEffect, useState } from "react";
import { AlertTriangle, Battery, Flame, Gauge, SunMedium, Zap } from "lucide-react";
import { DashboardShell } from "@/components/DashboardShell";
import { MetricCard } from "@/components/MetricCard";
import { StatusBadge } from "@/components/StatusBadge";
import { TelemetryChart } from "@/components/TelemetryChart";
import type { SolarSystemSnapshot, TelemetryRange } from "@/lib/types";

const rangeOptions: TelemetryRange[] = ["1h", "24h", "7d"];

function formatNumber(value: number, suffix = "") {
  return `${new Intl.NumberFormat("en-US", { maximumFractionDigits: value >= 100 ? 0 : 1 }).format(value)}${suffix}`;
}

export default function SystemDetailPage() {
  const params = useParams<{ id: string }>();
  const [range, setRange] = useState<TelemetryRange>("1h");
  const [system, setSystem] = useState<SolarSystemSnapshot | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [lastUpdated, setLastUpdated] = useState<Date | null>(null);

  useEffect(() => {
    let active = true;

    async function fetchTelemetry() {
      const response = await fetch(`/api/systems/${params.id}/telemetry?range=${range}`, { cache: "no-store" });
      if (!response.ok) {
        setError("System telemetry is unavailable.");
        return;
      }
      const data = (await response.json()) as SolarSystemSnapshot;
      if (!active) return;
      setSystem(data);
      setError(null);
      setLastUpdated(new Date());
    }

    fetchTelemetry();
    const interval = window.setInterval(fetchTelemetry, 3000);

    return () => {
      active = false;
      window.clearInterval(interval);
    };
  }, [params.id, range]);

  return (
    <DashboardShell>
      <section className="page-heading">
        <div>
          <p className="eyebrow">Grafana-style realtime dashboard</p>
          <h2>{system?.name ?? "System Telemetry"}</h2>
        </div>
        <div className="heading-actions">
          <Link className="text-link" href="/dashboard/fleet">Fleet overview</Link>
          {system?.status ? <StatusBadge status={system.status} /> : null}
        </div>
      </section>

      {error ? <section className="panel error-panel">{error}</section> : null}

      <section className="metric-grid">
        <MetricCard label="Battery SOC" value={system ? formatNumber(system.soc, "%") : "--"} detail="Current reserve level" icon={Battery} tone={(system?.soc ?? 100) < 30 ? "critical" : "good"} />
        <MetricCard label="Solar Output" value={system ? formatNumber(system.solar, " W") : "--"} detail="PV generation" icon={SunMedium} tone="neutral" />
        <MetricCard label="Load Demand" value={system ? formatNumber(system.load, " W") : "--"} detail="Consumption against generation" icon={Zap} tone={system && system.load > system.solar ? "warning" : "good"} />
        <MetricCard label="Temperature" value={system ? formatNumber(system.temp, " C") : "--"} detail="Thermal operating state" icon={Flame} tone={(system?.temp ?? 0) > 70 ? "critical" : "neutral"} />
      </section>

      <section className="panel detail-control-panel">
        <div>
          <p className="eyebrow">Telemetry range</p>
          <h3>Live updating every 3 seconds</h3>
        </div>
        <div className="segmented-control" aria-label="Time range">
          {rangeOptions.map((option) => (
            <button key={option} type="button" className={range === option ? "active" : ""} onClick={() => setRange(option)}>
              {option}
            </button>
          ))}
        </div>
        <div className="refresh-meta">Updated {lastUpdated ? lastUpdated.toLocaleTimeString() : "loading..."}</div>
      </section>

      <section className="detail-grid">
        <section className="panel ml-panel">
          <div className="panel-title-row">
            <div>
              <p className="eyebrow">AI anomaly detection</p>
              <h3>{system?.ml?.status ?? "Pending analysis"}</h3>
            </div>
            {(system?.ml?.risk_score ?? 0) > 0.5 ? <AlertTriangle size={20} /> : <Gauge size={20} />}
          </div>
          <div className="summary-stack">
            <span>Risk score: {system ? formatNumber((system.ml?.risk_score ?? 0) * 100, "%") : "--"}</span>
            <span>Confidence: {system ? formatNumber((system.ml?.confidence ?? 0) * 100, "%") : "--"}</span>
            <span>{system?.ml?.recommendation ?? "Awaiting model response."}</span>
          </div>
          <ul className="signal-list">
            {(system?.ml?.signals ?? []).map((signal) => (
              <li key={signal}>{signal}</li>
            ))}
          </ul>
        </section>

        <section className="panel asset-panel">
          <div className="panel-title-row">
            <div>
              <p className="eyebrow">Asset context</p>
              <h3>{system?.location ?? "Loading"}</h3>
            </div>
          </div>
          <div className="summary-stack">
            <span>Installer: {system?.installer ?? "--"}</span>
            <span>PV capacity: {system ? formatNumber(system.capacityKw, " kW") : "--"}</span>
            <span>Battery: {system ? formatNumber(system.batteryKwh, " kWh") : "--"}</span>
            <span>Injected profile: {system?.anomalyProfile.replace("_", " ") ?? "--"}</span>
          </div>
        </section>
      </section>

      <section className="chart-grid">
        <TelemetryChart title="Battery SOC" series={system?.history.soc ?? []} unit="%" color="#22c55e" />
        <TelemetryChart title="Solar Generation" series={system?.history.solar ?? []} unit=" W" color="#f59e0b" />
        <TelemetryChart title="Load Consumption" series={system?.history.load ?? []} unit=" W" color="#38bdf8" />
        <TelemetryChart title="Temperature" series={system?.history.temp ?? []} unit=" C" color="#f97316" />
      </section>
    </DashboardShell>
  );
}
