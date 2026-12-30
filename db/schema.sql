-- EdgeML-Drive PostgreSQL schema.
-- The application also auto-creates these tables on first use
-- (CREATE TABLE IF NOT EXISTS in src/lib/db.ts). This file is the
-- reference/migration version for manual provisioning.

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
  ear REAL,
  mar REAL,
  confidence REAL,
  duration_ms INT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_sessions_started ON driver_sessions(started_at DESC);
CREATE INDEX IF NOT EXISTS idx_events_session ON detection_events(session_id, created_at);
