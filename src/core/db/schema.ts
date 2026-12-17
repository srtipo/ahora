export const SCHEMA = `
CREATE TABLE IF NOT EXISTS tasks (
  id           TEXT    PRIMARY KEY NOT NULL CHECK (length(id) > 0),
  name         TEXT    NOT NULL CHECK (length(trim(name)) > 0),
  status       TEXT    NOT NULL CHECK (status IN ('inbox', 'now', 'done')),
  marked       BOOLEAN NOT NULL DEFAULT 0 CHECK (marked IN (0, 1)),
  created_at   INTEGER NOT NULL,
  completed_at INTEGER
);

CREATE INDEX IF NOT EXISTS tasks_status_order
  ON tasks (status, marked DESC, created_at ASC);

CREATE INDEX IF NOT EXISTS tasks_completed_at
  ON tasks (completed_at DESC)
  WHERE status = 'done';
`;
