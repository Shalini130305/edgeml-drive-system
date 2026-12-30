import { createSession, listSessions } from "@/lib/db";
import { apiError, json, numInRange, preflight, readJson } from "@/lib/api";

export const dynamic = "force-dynamic";
export const OPTIONS = preflight;

export async function GET(req: Request) {
  try {
    const limitParam = Number(new URL(req.url).searchParams.get("limit") ?? 20);
    const limit = Number.isFinite(limitParam) ? Math.min(100, Math.max(1, Math.floor(limitParam))) : 20;
    return json(req, { sessions: await listSessions(limit) });
  } catch (e) {
    return apiError(req, e);
  }
}

export async function POST(req: Request) {
  try {
    const body = await readJson(req);
    const earThreshold = numInRange(body.earThreshold, 0.05, 0.5) ?? 0.21;
    const alertDurationMs = numInRange(body.alertDurationMs, 100, 10000) ?? 1500;
    const marThreshold = numInRange(body.marThreshold, 0.2, 1.5) ?? 0.6;
    const session = await createSession({
      earThreshold,
      alertDurationMs: Math.round(alertDurationMs),
      marThreshold,
    });
    return json(req, { session }, 201);
  } catch (e) {
    return apiError(req, e);
  }
}
