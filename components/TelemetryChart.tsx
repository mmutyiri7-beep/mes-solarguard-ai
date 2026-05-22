"use client";

import {
  Brush,
  CartesianGrid,
  Line,
  LineChart,
  ReferenceDot,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis
} from "recharts";
import type { TelemetryPoint } from "@/lib/types";

function TooltipContent({
  active,
  payload,
  label,
  unit
}: {
  active?: boolean;
  payload?: Array<{ value: number; payload: TelemetryPoint }>;
  label?: string;
  unit: string;
}) {
  if (!active || !payload?.length) return null;
  const point = payload[0];

  return (
    <div className="chart-tooltip">
      <strong>{label}</strong>
      <span>
        {point.value}
        {unit}
      </span>
      {point.payload.anomaly ? <em>Anomaly injected</em> : <em>Normal telemetry</em>}
    </div>
  );
}

export function TelemetryChart({
  title,
  series,
  unit,
  color
}: {
  title: string;
  series: TelemetryPoint[];
  unit: string;
  color: string;
}) {
  const anomalies = series.filter((point) => point.anomaly);

  return (
    <section className="chart-panel">
      <div className="panel-title-row">
        <div>
          <p className="eyebrow">{title}</p>
          <h2>{series[series.length - 1]?.value ?? "--"}{unit}</h2>
        </div>
        <span className="live-chip">3s live</span>
      </div>
      <div className="chart-frame">
        <ResponsiveContainer width="100%" height="100%">
          <LineChart data={series} margin={{ top: 10, right: 18, bottom: 8, left: 0 }}>
            <CartesianGrid stroke="#243033" strokeDasharray="3 3" />
            <XAxis dataKey="time" stroke="#84939a" minTickGap={18} tickLine={false} />
            <YAxis stroke="#84939a" width={52} tickLine={false} />
            <Tooltip content={<TooltipContent unit={unit} />} />
            <Line type="monotone" dataKey="value" stroke={color} strokeWidth={2.5} dot={false} isAnimationActive={false} />
            {anomalies.map((point) => (
              <ReferenceDot key={`${point.timestamp}-${title}`} x={point.time} y={point.value} r={4} fill="#ef4444" stroke="#fca5a5" />
            ))}
            <Brush
              dataKey="time"
              height={24}
              stroke={color}
              travellerWidth={8}
              fill="#101718"
              tickFormatter={(value) => String(value)}
            />
          </LineChart>
        </ResponsiveContainer>
      </div>
    </section>
  );
}
