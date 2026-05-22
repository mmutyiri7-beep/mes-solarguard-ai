"use client";

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import { AlertTriangle, ArrowDownUp, BatteryCharging, BrainCircuit, Gauge, Network, ThermometerSun } from "lucide-react";
import { DashboardShell } from "@/components/DashboardShell";
import { FleetComparisonChart } from "@/components/FleetComparisonChart";
import { MetricCard } from "@/components/MetricCard";
import { StatusBadge } from "@/components/StatusBadge";
import { averageHealth } from "@/lib/fleet";
import type { SolarSystemSnapshot } from "@/lib/types";

type SortKey = "name" | "health" | "risk" | "soc" | "temp" | "load";
type SortDirection = "asc" | "desc";
type ComparisonMetric = "soc" | "load" | "temp";

function formatNumber(value: number, suffix = "") {
  return `${new Intl.NumberFormat("en-US", { maximumFractionDigits: value >= 100 ? 0 : 1 }).format(value)}${suffix}`;
}

function SortButton({
  label,
  sortKey,
  activeKey,
  direction,
  onSort
}: {
  label: string;
  sortKey: SortKey;
  activeKey: SortKey;
  direction: SortDirection;
  onSort: (key: SortKey) => void;
}) {
  return (
    <button type="button" className="sort-button" onClick={() => onSort(sortKey)}>
      <span>{label}</span>
      <ArrowDownUp size={14} className={activeKey === sortKey ? `sort-icon ${direction}` : "sort-icon"} />
    </button>
  );
}

export default function FleetPage() {
  const [systems, setSystems] = useState<SolarSystemSnapshot[]>([]);
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [comparisonMetric, setComparisonMetric] = useState<ComparisonMetric>("soc");
  const [sortKey, setSortKey] = useState<SortKey>("health");
  const [sortDirection, setSortDirection] = useState<SortDirection>("desc");
  const [lastUpdated, setLastUpdated] = useState<Date | null>(null);

  useEffect(() => {
    let active = true;

    async function fetchSystems() {
      const response = await fetch("/api/systems", { cache: "no-store" });
      const data = (await response.json()) as SolarSystemSnapshot[];
      if (!active) return;
      setSystems(data);
      setLastUpdated(new Date());
      setSelectedIds((current) => {
        const validCurrent = current.filter((id) => data.some((system) => system.id === id));
        return validCurrent.length ? validCurrent : data.slice(0, 4).map((system) => system.id);
      });
    }

    fetchSystems();
    const interval = window.setInterval(fetchSystems, 4000);

    return () => {
      active = false;
      window.clearInterval(interval);
    };
  }, []);

  const sortedSystems = useMemo(() => {
    const direction = sortDirection === "asc" ? 1 : -1;
    return [...systems].sort((a, b) => {
      const riskA = a.ml?.risk_score ?? 0;
      const riskB = b.ml?.risk_score ?? 0;
      const valueA = sortKey === "risk" ? riskA : sortKey === "name" ? a.name : a[sortKey] ?? 0;
      const valueB = sortKey === "risk" ? riskB : sortKey === "name" ? b.name : b[sortKey] ?? 0;
      if (typeof valueA === "string" && typeof valueB === "string") {
        return valueA.localeCompare(valueB) * direction;
      }
      return ((valueA as number) - (valueB as number)) * direction;
    });
  }, [systems, sortDirection, sortKey]);

  const topHealthy = useMemo(() => [...systems].sort((a, b) => (b.health ?? 0) - (a.health ?? 0)).slice(0, 3), [systems]);
  const atRisk = useMemo(
    () => [...systems].sort((a, b) => (b.ml?.risk_score ?? 0) - (a.ml?.risk_score ?? 0)).slice(0, 3),
    [systems]
  );
  const fleetHealth = averageHealth(systems);
  const criticalCount = systems.filter((system) => system.status === "CRITICAL").length;
  const averageRisk = systems.length ? systems.reduce((total, system) => total + (system.ml?.risk_score ?? 0), 0) / systems.length : 0;

  function handleSort(key: SortKey) {
    if (key === sortKey) {
      setSortDirection((direction) => (direction === "asc" ? "desc" : "asc"));
      return;
    }
    setSortKey(key);
    setSortDirection(key === "name" ? "asc" : "desc");
  }

  function toggleSystem(id: string) {
    setSelectedIds((current) => {
      if (current.includes(id)) {
        return current.length === 1 ? current : current.filter((systemId) => systemId !== id);
      }
      return [...current, id].slice(-6);
    });
  }

  return (
    <DashboardShell>
      <section className="page-heading">
        <div>
          <p className="eyebrow">Fleet intelligence dashboard</p>
          <h2>Realtime health ranking and predictive maintenance queue</h2>
        </div>
        <div className="refresh-meta">Updated {lastUpdated ? lastUpdated.toLocaleTimeString() : "loading..."}</div>
      </section>

      <section className="metric-grid">
        <MetricCard label="Fleet Health" value={formatNumber(fleetHealth, "%")} detail="Average across all sites" icon={Gauge} tone={fleetHealth > 78 ? "good" : "warning"} />
        <MetricCard label="Systems Online" value={String(systems.length)} detail="Streaming every 4 seconds" icon={Network} tone="neutral" />
        <MetricCard label="ML Risk" value={formatNumber(averageRisk * 100, "%")} detail="Mean anomaly probability" icon={BrainCircuit} tone={averageRisk > 0.5 ? "critical" : "good"} />
        <MetricCard label="Critical Assets" value={String(criticalCount)} detail="Immediate review queue" icon={AlertTriangle} tone={criticalCount ? "critical" : "good"} />
      </section>

      <section className="insight-grid">
        <section className="panel">
          <div className="panel-title-row">
            <div>
              <p className="eyebrow">Top 3 healthiest systems</p>
              <h3>Best operating profile</h3>
            </div>
            <BatteryCharging size={19} />
          </div>
          <div className="rank-list">
            {topHealthy.map((system, index) => (
              <Link href={`/dashboard/system/${system.id}`} className="rank-row" key={system.id}>
                <strong>{index + 1}</strong>
                <span>{system.name}</span>
                <em>{system.health}</em>
              </Link>
            ))}
          </div>
        </section>

        <section className="panel">
          <div className="panel-title-row">
            <div>
              <p className="eyebrow">Top 3 at risk systems</p>
              <h3>Maintenance priority</h3>
            </div>
            <ThermometerSun size={19} />
          </div>
          <div className="rank-list">
            {atRisk.map((system, index) => (
              <Link href={`/dashboard/system/${system.id}`} className="rank-row risk" key={system.id}>
                <strong>{index + 1}</strong>
                <span>{system.name}</span>
                <em>{formatNumber((system.ml?.risk_score ?? 0) * 100, "%")}</em>
              </Link>
            ))}
          </div>
        </section>

        <section className="panel">
          <div className="panel-title-row">
            <div>
              <p className="eyebrow">Fleet summary</p>
              <h3>{systems.filter((system) => system.ml?.status === "ANOMALY").length} active anomalies</h3>
            </div>
            <StatusBadge status={criticalCount ? "CRITICAL" : fleetHealth > 78 ? "HEALTHY" : "WARNING"} />
          </div>
          <div className="summary-stack">
            <span>Total capacity: {formatNumber(systems.reduce((total, system) => total + system.capacityKw, 0), " kW")}</span>
            <span>Battery storage: {formatNumber(systems.reduce((total, system) => total + system.batteryKwh, 0), " kWh")}</span>
            <span>ML endpoint: POST /analyze</span>
          </div>
        </section>
      </section>

      <section className="panel table-panel">
        <div className="panel-title-row">
          <div>
            <p className="eyebrow">Solar installations</p>
            <h3>Sortable fleet table</h3>
          </div>
        </div>
        <div className="fleet-table-wrap">
          <table className="fleet-table">
            <thead>
              <tr>
                <th><SortButton label="System" sortKey="name" activeKey={sortKey} direction={sortDirection} onSort={handleSort} /></th>
                <th>Status</th>
                <th><SortButton label="Health" sortKey="health" activeKey={sortKey} direction={sortDirection} onSort={handleSort} /></th>
                <th><SortButton label="Risk" sortKey="risk" activeKey={sortKey} direction={sortDirection} onSort={handleSort} /></th>
                <th><SortButton label="SOC" sortKey="soc" activeKey={sortKey} direction={sortDirection} onSort={handleSort} /></th>
                <th><SortButton label="Load" sortKey="load" activeKey={sortKey} direction={sortDirection} onSort={handleSort} /></th>
                <th><SortButton label="Temp" sortKey="temp" activeKey={sortKey} direction={sortDirection} onSort={handleSort} /></th>
                <th>Action</th>
              </tr>
            </thead>
            <tbody>
              {sortedSystems.map((system) => (
                <tr key={system.id}>
                  <td>
                    <strong>{system.name}</strong>
                    <span>{system.location}</span>
                  </td>
                  <td><StatusBadge status={system.status} /></td>
                  <td>{system.health}</td>
                  <td>{formatNumber((system.ml?.risk_score ?? 0) * 100, "%")}</td>
                  <td>{formatNumber(system.soc, "%")}</td>
                  <td>{formatNumber(system.load, " W")}</td>
                  <td>{formatNumber(system.temp, " C")}</td>
                  <td><Link className="text-link" href={`/dashboard/system/${system.id}`}>Open</Link></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      <section className="panel comparison-panel">
        <div className="panel-title-row comparison-title">
          <div>
            <p className="eyebrow">Cross-system comparison view</p>
            <h3>Compare SOC, load, and temperature across selected systems</h3>
          </div>
          <div className="segmented-control" aria-label="Comparison metric">
            {(["soc", "load", "temp"] as ComparisonMetric[]).map((metric) => (
              <button key={metric} type="button" className={comparisonMetric === metric ? "active" : ""} onClick={() => setComparisonMetric(metric)}>
                {metric.toUpperCase()}
              </button>
            ))}
          </div>
        </div>

        <div className="system-toggle-grid">
          {systems.map((system) => (
            <label key={system.id} className="system-toggle">
              <input type="checkbox" checked={selectedIds.includes(system.id)} onChange={() => toggleSystem(system.id)} />
              <span>{system.name}</span>
            </label>
          ))}
        </div>

        <FleetComparisonChart systems={systems} selectedIds={selectedIds} metric={comparisonMetric} />
      </section>
    </DashboardShell>
  );
}
