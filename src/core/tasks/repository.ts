import type { Executor } from "@/core/db";
import { newId } from "@/core/ids";
import type { OpenTaskStatus, Task, TaskStatus } from "@/core/types";

/**
 * The row of a task, as the database gives it back.
 *
 * The names are the ones of the table and not the ones of the code: the
 * translation happens here, in one place. The status comes as it is because
 * the table does not accept any other value.
 */
type TaskRow = {
  id: string;
  name: string;
  status: TaskStatus;
  marked: number;
  created_at: number;
  completed_at: number | null;
};

const COLUMNS = "id, name, status, marked, created_at, completed_at";

/** The row as the code knows it. */
function toTask(row: TaskRow): Task {
  const task: Task = {
    id: row.id,
    name: row.name,
    status: row.status,
    marked: row.marked === 1,
    createdAt: row.created_at,
  };

  if (row.completed_at !== null) task.completedAt = row.completed_at;

  return task;
}

/**
 * A task that is added to the table.
 *
 * The name, the mark, the status and the moment come from the caller: the
 * repository does not decide them, it only writes them. The id is made up
 * here, so two tasks written in the same millisecond do not share it.
 */
export type NewTask = {
  /** What the user wrote. */
  name: string;
  /** It is drawn highlighted. */
  marked: boolean;
  /** Where the task is born: the inbox or now. */
  status: OpenTaskStatus;
  /** Epoch in milliseconds. It orders the tasks by age. */
  createdAt: number;
};

/**
 * The tasks with the given status, the marked one first.
 *
 * The order is the one of the priority: the marked one goes first, even if
 * it is the newest, and the rest go by age, the oldest first.
 */
export async function listTasksByStatus(
  db: Executor,
  status: TaskStatus,
): Promise<Task[]> {
  const rows = await db.getAllAsync<TaskRow>(
    `SELECT ${COLUMNS}
     FROM tasks
     WHERE status = ?
     ORDER BY marked DESC, created_at ASC`,
    [status],
  );

  return rows.map(toTask);
}

/**
 * The task with the given id.
 *
 * If there is no task with that id there is nothing: the id is not one of
 * ours.
 */
export async function getTaskById(
  db: Executor,
  id: string,
): Promise<Task | null> {
  const row = await db.getFirstAsync<TaskRow>(
    `SELECT ${COLUMNS}
     FROM tasks
     WHERE id = ?`,
    [id],
  );

  return row ? toTask(row) : null;
}

/**
 * The tasks that were completed in a day, the most recent first, up to a
 * number of them.
 *
 * The day is the one of the clock of the phone: from its first minute to
 * the first minute of the next one. A task that is done but was completed
 * another day is not in it. The limit is the one the caller asks for: the
 * order is by moment of completion, so the ones that stay out of it are the
 * oldest of the day.
 */
export async function listTasksDoneBetween(
  db: Executor,
  since: number,
  until: number,
  limit: number,
): Promise<Task[]> {
  const rows = await db.getAllAsync<TaskRow>(
    `SELECT ${COLUMNS}
     FROM tasks
     WHERE status = 'done' AND completed_at >= ? AND completed_at < ?
     ORDER BY completed_at DESC
     LIMIT ?`,
    [since, until, limit],
  );

  return rows.map(toTask);
}

/** Adds a task to the table. */
export async function insertTask(db: Executor, task: NewTask): Promise<void> {
  await db.runAsync(
    `INSERT INTO tasks (id, name, status, marked, created_at, completed_at)
     VALUES (?, ?, ?, ?, ?, NULL)`,
    [newId(), task.name, task.status, task.marked ? 1 : 0, task.createdAt],
  );
}

/**
 * Marks a task as done.
 *
 * The task stays in the table: a done task is not deleted, it is kept with
 * the moment it was completed, so that the row of the completed ones of the
 * day can be drawn above the others.
 *
 * The moment of completion comes from the caller: the repository does not
 * decide when the task was done, it only writes it. If the task was already
 * done, the moment is replaced by the new one.
 */
export async function completeTaskById(
  db: Executor,
  id: string,
  completedAt: number,
): Promise<void> {
  await db.runAsync(
    `UPDATE tasks
     SET status = 'done', completed_at = ?
     WHERE id = ?`,
    [completedAt, id],
  );
}

/**
 * Sends a task of now back to the inbox.
 *
 * The task does not change: it keeps its id, its name, its mark and its age,
 * because it is the same task in another place. Only a task that is in now
 * moves: a task that is already done is the record of the day, and one that
 * is already in the inbox has nowhere to go back to.
 */
export async function moveTaskToInboxById(
  db: Executor,
  id: string,
): Promise<void> {
  await db.runAsync(
    `UPDATE tasks
     SET status = 'inbox'
     WHERE id = ? AND status = 'now'`,
    [id],
  );
}

/**
 * Takes a task of the inbox to now.
 *
 * The task does not change: it keeps its id, its name, its mark and its age,
 * because it is the same task in another place. Only a task that is in the
 * inbox moves: one that is already done is the record of the day.
 */
export async function moveTaskToNowById(db: Executor, id: string): Promise<void> {
  await db.runAsync(
    `UPDATE tasks
     SET status = 'now'
     WHERE id = ? AND status = 'inbox'`,
    [id],
  );
}

/**
 * Marks a task as the priority one.
 *
 * The mark is written and nothing else is decided here: who else is marked
 * is not this function's business, because the mark belongs to the task.
 */
export async function markTaskById(db: Executor, id: string): Promise<void> {
  await db.runAsync("UPDATE tasks SET marked = 1 WHERE id = ?", [id]);
}

/**
 * Takes the mark away from a task.
 *
 * Only that task: the ones around keep the marks they have.
 */
export async function unmarkTaskById(db: Executor, id: string): Promise<void> {
  await db.runAsync("UPDATE tasks SET marked = 0 WHERE id = ?", [id]);
}
