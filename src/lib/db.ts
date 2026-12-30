import { Pool } from "pg";

/**
 * Persistence layer.
 *
 * - If DATABASE_URL is set: PostgreSQL (Neon / Render / Supabase / any PG).
 *   Tables are created automatically on first use (IF NOT EXISTS).
 * - If DATABASE_URL is not set: an in-memory store is used so local
 *   development and API tests work without a database. Data is lost on
 *   restart and `persistence` in /api/health reports "memory" so the
 *   distinction is never hidden.
 *
 * No webcam frames or images are ever stored — only numeric metrics
 * (EAR/MAR/confidence/durations) and event metadata.
 */

export type SessionRecord = {
  id: string;
  startedAt: string;
  endedAt: string | null;
  earThreshold: number;
  alertDurationMs: number;
  marThreshold: number;
  alertCount: number;
  yawnCount: number;
};

export type EventRecord = {
  id: string;
  sessionId: string;
  type: "drowsiness_alert" | "eye_closure" | "yawn" | "no_face";
  ear: number | null;
  mar: number | null;
  confidence: number | null;
  durationMs: number | null;
  createdAt: string;
};

const DATABASE_URL = process.env.DATABASE_URL?.trim() ?? "";
export const persistenceKind = DATABASE_URL ? "postgres" : "memory";

// ---- in-memory fallback ---------------------------------------------------
type MemStore = { sessions: Map<string, SessionRecord>; events: EventRecord[] };
const g = globalThis as unknown as { __edgemlMem?: MemStore; __edgemlPool?: Pool; __edgemlSchema?: Promise<void> };
const mem: MemStore = (g.__edgemlMem ??= { sessions: new Map(), events: [] });

// ---- postgres --------------------------------------------------------------
function getPool(): Pool {
  if (!g.__edgemlPool) {
    const url = DATABASE_URL;
    // Managed Postgres providers (Neon/Render/Supabase) require TLS.
    const needsSsl = /sslmode=require|neon\.tech|render\.com|supabase\.co/.test(url);
    g.__edgemlPool = new Pool({
      connectionString: url,
      ssl: needsSsl ? { rejectUnauthorized: false } : undefined,
      max: 5,
      connectionTimeoutMillis: 8000,
    });
  }
  return g.__edgemlPool;
}

function ensureSchema(): Promise<void> {
  g.__edgemlSchema ??= (async () => {
    const pool = getPool();
    await pool.query(`
      CREATE TABLE IF NOT EXISTS driver_sessions (
        id UUID PRIMARY KEY,
        started_at TIMESTAMPTZ NOT NULL DEFAULT now(),
        ended_at TIMESTAMPTZ,
        ear_threshold REAL NOT NULL DEFAULT 0.21,
        alert_duration_ms INT NOT NULL DEFAULT 1500,
        mar_threshold REAL NOT NULL DEFAULT 0.6,
        alert_count INT NOT NULL DEFAULT 0,
        yawn_count INT NOT NULL DEFAULT 0
      );
      CREATE TABLE IF NOT EXISTS detection_events (
        id UUID PRIMARY KEY,
        session_id UUID NOT NULL REFERENCES driver_sessions(id) ON DELETE CASCADE,
        type TEXT NOT NULL CHECK (type IN ('drowsiness_alert','eye_closure','yawn','no_face')),
        ear REAL, mar REAL, confidence REAL, duration_ms INT,
        created_at TIMESTAMPTZ NOT NULL DEFAULT now()
      );
      CREATE INDEX IF NOT EXISTS idx_sessions_started ON driver_sessions(started_at DESC);
      CREATE INDEX IF NOT EXISTS idx_events_session ON detection_events(session_id, created_at);
    `);
  })();
  return g.__edgemlSchema;
}

export async function dbHealth(): Promise<"ok" | "unavailable"> {
  if (!DATABASE_URL) return "ok"; // memory store is always "ok", but kind is reported separately
  try {
    await ensureSchema();
    await getPool().query("SELECT 1");
    return "ok";
  } catch {
    g.__edgemlSchema = undefined; // allow retry after a transient failure
    return "unavailable";
  }
}

type SessionInput = { earThreshold: number; alertDurationMs: number; marThreshold: number };

export async function createSession(input: SessionInput): Promise<SessionRecord> {
  const rec: SessionRecord = {
    id: crypto.randomUUID(),
    startedAt: new Date().toISOString(),
    endedAt: null,
    earThreshold: input.earThreshold,
    alertDurationMs: input.alertDurationMs,
    marThreshold: input.marThreshold,
    alertCount: 0,
    yawnCount: 0,
  };
  if (!DATABASE_URL) { mem.sessions.set(rec.id, rec); return rec; }
  await ensureSchema();
  await getPool().query(
    `INSERT INTO driver_sessions (id, ear_threshold, alert_duration_ms, mar_threshold)
     VALUES ($1,$2,$3,$4)`,
    [rec.id, rec.earThreshold, rec.alertDurationMs, rec.marThreshold],
  );
  return rec;
}

const toSession = (r: Record<string, unknown>): SessionRecord => ({
  id: String(r.id),
  startedAt: new Date(r.started_at as string).toISOString(),
  endedAt: r.ended_at ? new Date(r.ended_at as string).toISOString() : null,
  earThreshold: Number(r.ear_threshold),
  alertDurationMs: Number(r.alert_duration_ms),
  marThreshold: Number(r.mar_threshold),
  alertCount: Number(r.alert_count),
  yawnCount: Number(r.yawn_count),
});

export async function listSessions(limit = 20): Promise<SessionRecord[]> {
  if (!DATABASE_URL) {
    return [...mem.sessions.values()].sort((a, b) => b.startedAt.localeCompare(a.startedAt)).slice(0, limit);
  }
  await ensureSchema();
  const { rows } = await getPool().query(
    `SELECT * FROM driver_sessions ORDER BY started_at DESC LIMIT $1`, [limit],
  );
  return rows.map(toSession);
}

export async function getSession(id: string): Promise<SessionRecord | null> {
  if (!DATABASE_URL) return mem.sessions.get(id) ?? null;
  await ensureSchema();
  const { rows } = await getPool().query(`SELECT * FROM driver_sessions WHERE id=$1`, [id]);
  return rows[0] ? toSession(rows[0]) : null;
}

export async function endSession(
  id: string,
  patch: { alertCount?: number; yawnCount?: number },
): Promise<SessionRecord | null> {
  if (!DATABASE_URL) {
    const s = mem.sessions.get(id);
    if (!s) return null;
    s.endedAt = new Date().toISOString();
    if (patch.alertCount !== undefined) s.alertCount = patch.alertCount;
    if (patch.yawnCount !== undefined) s.yawnCount = patch.yawnCount;
    return s;
  }
  await ensureSchema();
  const { rows } = await getPool().query(
    `UPDATE driver_sessions SET ended_at=now(),
       alert_count=COALESCE($2, alert_count), yawn_count=COALESCE($3, yawn_count)
     WHERE id=$1 RETURNING *`,
    [id, patch.alertCount ?? null, patch.yawnCount ?? null],
  );
  return rows[0] ? toSession(rows[0]) : null;
}

export async function createEvent(
  sessionId: string,
  e: Omit<EventRecord, "id" | "sessionId" | "createdAt">,
): Promise<EventRecord | null> {
  const rec: EventRecord = { ...e, id: crypto.randomUUID(), sessionId, createdAt: new Date().toISOString() };
  if (!DATABASE_URL) {
    const s = mem.sessions.get(sessionId);
    if (!s) return null;
    mem.events.push(rec);
    if (e.type === "drowsiness_alert") s.alertCount++;
    if (e.type === "yawn") s.yawnCount++;
    return rec;
  }
  await ensureSchema();
  const pool = getPool();
  const client = await pool.connect();
  try {
    await client.query("BEGIN");
    const found = await client.query(`SELECT 1 FROM driver_sessions WHERE id=$1 FOR UPDATE`, [sessionId]);
    if (!found.rowCount) { await client.query("ROLLBACK"); return null; }
    await client.query(
      `INSERT INTO detection_events (id, session_id, type, ear, mar, confidence, duration_ms)
       VALUES ($1,$2,$3,$4,$5,$6,$7)`,
      [rec.id, sessionId, e.type, e.ear, e.mar, e.confidence, e.durationMs],
    );
    if (e.type === "drowsiness_alert") await client.query(`UPDATE driver_sessions SET alert_count=alert_count+1 WHERE id=$1`, [sessionId]);
    if (e.type === "yawn") await client.query(`UPDATE driver_sessions SET yawn_count=yawn_count+1 WHERE id=$1`, [sessionId]);
    await client.query("COMMIT");
    return rec;
  } catch (err) {
    await client.query("ROLLBACK").catch(() => undefined);
    throw err;
  } finally {
    client.release();
  }
}

export async function listEvents(sessionId: string): Promise<EventRecord[]> {
  if (!DATABASE_URL) return mem.events.filter((e) => e.sessionId === sessionId);
  await ensureSchema();
  const { rows } = await getPool().query(
    `SELECT * FROM detection_events WHERE session_id=$1 ORDER BY created_at ASC`, [sessionId],
  );
  return rows.map((r: Record<string, unknown>) => ({
    id: String(r.id), sessionId: String(r.session_id), type: r.type as EventRecord["type"],
    ear: r.ear === null ? null : Number(r.ear), mar: r.mar === null ? null : Number(r.mar),
    confidence: r.confidence === null ? null : Number(r.confidence),
    durationMs: r.duration_ms === null ? null : Number(r.duration_ms),
    createdAt: new Date(r.created_at as string).toISOString(),
  }));
}
