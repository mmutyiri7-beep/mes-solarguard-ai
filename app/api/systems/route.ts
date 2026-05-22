import { NextResponse } from "next/server";
import { calculateHealth, getFleetStatus } from "@/lib/fleet";
import { analyzeTelemetry } from "@/lib/ml";
import { getFleetSnapshots } from "@/lib/systems";

export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  const systems = getFleetSnapshots("1h");
  const enriched = await Promise.all(
    systems.map(async (system) => {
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

      return {
        ...system,
        ml,
        health,
        status: getFleetStatus(health, ml.risk_score)
      };
    })
  );

  return NextResponse.json(enriched, {
    headers: {
      "cache-control": "no-store"
    }
  });
}
