import { NextResponse } from "next/server";
import { REGION, modelFor } from "@/lib/models";
import { DEEP_KEY_HEADER, deepCheckAllowed } from "@/lib/health";

export const dynamic = "force-dynamic";

// GET /api/health        -> 200 rápido, sin llamar a servicios (para jueces y para `deploy`)
// GET /api/health?deep=1 -> además hace una llamada mínima a cada modelo configurado.
//   Llama a Bedrock (costo por uso) y la URL es pública: exige el header x-health-key con el
//   valor del secreto HEALTH_DEEP_KEY. Sin secreto configurado, el chequeo profundo está apagado.
export async function GET(req: Request) {
  const deep = new URL(req.url).searchParams.get("deep") === "1";
  if (deep && !deepCheckAllowed(req.headers.get(DEEP_KEY_HEADER), process.env.HEALTH_DEEP_KEY)) {
    return NextResponse.json(
      { status: "forbidden", error: `el chequeo profundo requiere el header ${DEEP_KEY_HEADER}` },
      { status: 403 },
    );
  }
  const body: Record<string, unknown> = {
    status: "ok",
    version: process.env.APP_VERSION ?? "local",
    region: REGION,
    models: { script: modelFor("script"), slidesync: modelFor("slidesync"), cheap: modelFor("cheap") },
    demo: "static",
    time: new Date().toISOString(),
  };
  if (deep) {
    const { ping } = await import("@/lib/bedrock");
    const results = await Promise.all((["script", "cheap"] as const).map((t) => ping(t)));
    body.bedrock = results;
    if (results.some((r) => !r.ok)) body.status = "degraded";
  }
  return NextResponse.json(body);
}
