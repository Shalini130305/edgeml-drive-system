import { createEvent, listEvents, type EventRecord } from "@/lib/db";
import { apiError, json, numInRange, preflight, readJson } from "@/lib/api";

export const dynamic = "force-dynamic";
export const OPTIONS = preflight;

type Ctx = { params: Promise<{ id: string }> };
const TYPES: EventRecord["type"][] = ["drowsiness_alert", "eye_closure", "yawn", "no_face"];

export async function GET(req: Request, { params }: Ctx) {
  try {
    const { id } = await params;
    return json(req, { events: await listEvents(id) });
  } catch (e) {
    return apiError(req, e);
  }
}

export async function POST(req: Request, { params }: Ctx) {
  try {
    const { id } = await params;
    const body = await readJson(req);
    const type = TYPES.includes(body.type as EventRecord["type"]) ? (body.type as EventRecord["type"]) : undefined;
    if (!type) return json(req, { error: `type must be one of: ${TYPES.join(", ")}` }, 400);
    const nullable = (v: unknown, min: number, max: number) =>
      v === null || v === undefined ? null : numInRange(v, min, max) ?? null;
    const event = await createEvent(id, {
      type,
      ear: nullable(body.ear, 0, 2),
      mar: nullable(body.mar, 0, 3),
      confidence: nullable(body.confidence, 0, 1),
      durationMs: (() => { const n = nullable(body.durationMs, 0, 86_400_000); return n === null ? null : Math.round(n); })(),
    });
    if (!event) return json(req, { error: "Session not found" }, 404);
    return json(req, { event }, 201);
  } catch (e) {
    return apiError(req, e);
  }
}
