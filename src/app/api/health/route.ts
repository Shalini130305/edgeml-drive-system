import { dbHealth, persistenceKind } from "@/lib/db";
import { apiError, json, preflight } from "@/lib/api";

export const dynamic = "force-dynamic";
export const OPTIONS = preflight;

export async function GET(req: Request) {
  try {
    const db = await dbHealth();
    return json(req, {
      status: db === "ok" ? "ok" : "degraded",
      persistence: persistenceKind, // "postgres" | "memory" (local dev without DATABASE_URL)
      database: db,
      model: "MediaPipe Face Landmarker (client-side, loaded in the browser)",
      timestamp: new Date().toISOString(),
    });
  } catch (e) {
    return apiError(req, e);
  }
}
