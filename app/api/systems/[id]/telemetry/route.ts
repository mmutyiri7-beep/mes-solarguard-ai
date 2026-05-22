import { NextResponse } from "next/server";
import { calculateHealth, getFleetStatus } from "@/lib/fleet";
import { analyzeTelemetry } from "@/lib/ml";
import { getSystemSnapshot } from "@/lib/systems";
import type { TelemetryRange } from "@/lib/types";

export const dynamic = "force-dynamic";

const validRanges: TelemetryRange[] = ["1h", "24h", "7d"];

export async function GET(request: Request, context: { params: Promise<{ id: string }> }) {
  const { id } = await context.params;
  const url = new URL(request.url);
  const requestedRange = url.searchParams.get("range") as TelemetryRange | null;
  const range = requestedRange && validRanges.includes(requestedRange) ? requestedRange : "1h";
  const system = getSystemSnapshot(id, range);

  if (!system) {
    return NextResponse.json({ error: "System not found" }, { status: 404 });
  }

  const ml = await analyzeTelemetry(
    {
      soc: system.soc,
      solar: system.solar,
      load: system.load,
      temp: system.temp
    },
    request.url
  );
  const health = calculateHealth({ ...system, ml });

  return NextResponse.json(
    {
      ...system,
      ml,
      health,
      status: getFleetStatus(health, ml.risk_score)
    },
    {
      headers: {
        "cache-control": "no-store"
      }
    }
  );
}
