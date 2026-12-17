import { withDb } from "@/core/db";
import { completeTaskById } from "./repository";

/**
 * Marks a task as done.
 *
 * The task stays in the table with the moment it was completed, so that the
 * row of the completed ones of the day can be drawn above the others.
 *
 * Nothing comes up in its place: the place it leaves free stays free until
 * the user writes something in Ahora.
 *
 * The moment is taken here and not asked for: the repository only writes
 * what it is given, and the moment a task was completed is the one of the
 * tap, not the one of the moment the base was free.
 */
export async function completeTask(id: string): Promise<void> {
  const completedAt = Date.now();

  await withDb((db) => completeTaskById(db, id, completedAt));
}
