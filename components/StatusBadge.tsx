import type { FleetStatus } from "@/lib/types";

export function StatusBadge({ status }: { status?: FleetStatus }) {
  const normalized = status ?? "WARNING";
  return <span className={`status-badge ${normalized.toLowerCase()}`}>{normalized}</span>;
}
