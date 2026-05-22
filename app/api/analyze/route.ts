import { NextResponse } from "next/server";
import { localAnalyzeTelemetry, type MlTelemetryInput } from "@/lib/ml";

export const dynamic = "force-dynamic";

export async function POST(request: Request) {
  const body = (await request.json()) as MlTelemetryInput;
  const analysis = localAnalyzeTelemetry(body);

  return NextResponse.json(analysis, {
    headers: {
      "cache-control": "no-store"
    }
  });
}
