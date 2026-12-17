import { withDb } from "@/core/db";
import { startOfDay, startOfNextDay } from "@/core/dates";
import type { Task, TaskStatus } from "@/core/types";
import {
  getTaskById,
  listTasksByStatus,
  listTasksDoneBetween,
} from "./repository";

/**
 * How many of the tasks completed today are returned: the three most
 * recent.
 *
 * The completed ones are drawn above the open ones, so they are the record
 * of the day and not a list to browse: only the last three are brought
 * back, and the ones that fall out of them are the oldest.
 */
export const MAX_DONE_TASKS = 3;

/**
 * The tasks with the given status, read from the database.
 *
 * This is the action the screens ask for: it goes to the storage and comes
 * back with the list ready to draw, the marked one first and the oldest
 * after it.
 */
export async function getTasks(status: TaskStatus): Promise<Task[]> {
  return withDb((db) => listTasksByStatus(db, status));
}

/**
 * The task with the given id.
 *
 * It is what the block screen asks for: the task that was tapped in Ahora,
 * the one the block is about. If there is no task with that id there is
 * none, and the screen is left without a name to show.
 */
export async function getTask(id: string): Promise<Task | null> {
  return withDb((db) => getTaskById(db, id));
}

/**
 * The tasks that were completed today, the most recent first.
 *
 * A task that is done is not in now anymore, but the ones completed today
 * are still of the day, so they can be told apart from the older ones.
 */
export async function getTasksDoneToday(): Promise<Task[]> {
  const now = Date.now();

  return withDb((db) =>
    listTasksDoneBetween(
      db,
      startOfDay(now),
      startOfNextDay(now),
      MAX_DONE_TASKS,
    ),
  );
}
