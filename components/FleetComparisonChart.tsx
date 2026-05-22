"use client";

import { useMemo } from "react";
import { CartesianGrid, Line, LineChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import type { SolarSystemSnapshot, TelemetryMetric } from "@/lib/types";

const colors = ["#22c55e", "#38bdf8", "#f59e0b", "#f97316", "#a3e635", "#eab308"];

export function FleetComparisonChart({
  systems,
  selectedIds,
  metric
}: {
  systems: SolarSystemSnapshot[];
  selectedIds: string[];
  metric: Extract<TelemetryMetric, "soc" | "load" | "temp">;
}) {
  const selectedSystems = systems.filter((system) => selectedIds.includes(system.id)).slice(0, 6);

  const chartData = useMemo(() => {
    const maxPoints = Math.max(...selectedSystems.map((system) => system.history?.[metric]?.length ?? 0), 0);
    return Array.from({ length: maxPoints }).map((_, index) => {
      const row: Record<string, string | number | undefined> = {
        time: selectedSystems[0]?.history?.[metric]?.[index]?.time ?? `${index}`
      };

      selectedSystems.forEach((system) => {
        row[system.id] = system.history?.[metric]?.[index]?.value;
      });

      return row;
    });
  }, [metric, selectedSystems]);

  const unit = metric === "soc" ? "%" : metric === "temp" ? " C" : " W";

  return (
    <div className="comparison-chart">
      <ResponsiveContainer width="100%" height="100%">
        <LineChart data={chartData} margin={{ top: 8, right: 18, left: 0, bottom: 0 }}>
          <CartesianGrid stroke="#243033" strokeDasharray="3 3" />
          <XAxis dataKey="time" stroke="#84939a" minTickGap={20} tickLine={false} />
          <YAxis stroke="#84939a" width={54} tickLine={false} />
          <Tooltip
            contentStyle={{ background: "#0b1112", border: "1px solid #293638", borderRadius: 8, color: "#e8f1f2" }}
            formatter={(value, name) => [`${value}${unit}`, selectedSystems.find((system) => system.id === name)?.name ?? name]}
          />
          {selectedSystems.map((system, index) => (
            <Line
              key={system.id}
              type="monotone"
              dataKey={system.id}
              name={system.name}
              stroke={colors[index % colors.length]}
              strokeWidth={2}
              dot={false}
              isAnimationActive={false}
            />
          ))}
        </LineChart>
      </ResponsiveContainer>
    </div>
  );
}
