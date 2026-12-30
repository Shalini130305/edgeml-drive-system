import { endSession, getSession } from "@/lib/db";
import { apiError, json, numInRange, preflight, readJson } from "@/lib/api";

export const dynamic = "force-dynamic";
export const OPTIONS = preflight;

type Ctx = { params: Promise<{ id: string }> };

export async function GET(req: Request, { params }: Ctx) {
  try {
    const { id } = await params;
    const session = await getSession(id);
    if (!session) return json(req, { error: "Session not found" }, 404);
    return json(req, { session });
  } catch (e) {
    return apiError(req, e);
  }
}

export async function PATCH(req: Request, { params }: Ctx) {
  try {
    const { id } = await params;
    const body = await readJson(req);
    const alertCount = numInRange(body.alertCount, 0, 1_000_000);
    const yawnCount = numInRange(body.yawnCount, 0, 1_000_000);
    const session = await endSession(id, {
      alertCount: alertCount === undefined ? undefined : Math.round(alertCount),
      yawnCount: yawnCount === undefined ? undefined : Math.round(yawnCount),
    });
    if (!session) return json(req, { error: "Session not found" }, 404);
    return json(req, { session });
  } catch (e) {
    return apiError(req, e);
  }
}
