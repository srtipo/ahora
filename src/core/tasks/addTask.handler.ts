import { withDb } from "@/core/db";
import type { OpenTaskStatus } from "@/core/types";
import { insertTask, type NewTask } from "./repository";

/**
 * A task that is written in one of the two fields.
 *
 * The name and the mark are what the user wrote: they come from the caller.
 * The status is the place the field writes in: the one of Ahora writes in
 * now, the one of the inbox writes in the inbox. The moment is not asked
 * for: the handler says when the task was written.
 */
export type TaskToAdd = {
  /** What the user wrote. */
  name: string;
  /** It is drawn highlighted. */
  marked: boolean;
  /** Where the task is born. */
  status: OpenTaskStatus;
};

/**
 * Adds a task.
 *
 * There is no limit: whatever is written goes in, and the list orders
 * itself. There is no transaction because the write is a single statement:
 * the database is the one that makes it atomic.
 */
export async function addTask(task: TaskToAdd): Promise<void> {
  // The moment is taken before the write: the task has the age it had when
  // it was written, not the age it has when the base is free.
  const createdAt = Date.now();
  const written: NewTask = { ...task, createdAt };

  await withDb((db) => insertTask(db, written));
}
