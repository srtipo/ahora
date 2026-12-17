import { withDb } from "@/core/db";
import { moveTaskToNowById } from "./repository";

/**
 * Takes a task out of the inbox and puts it in now.
 *
 * The task keeps its id, its name, its mark and its age: it is the same
 * task in another place, so nothing of it is rewritten. If it was marked in
 * the inbox it arrives marked, because the mark belongs to the task.
 *
 * Only a task that is in the inbox moves: one that is already in now has
 * nowhere to go, and one that is done is the record of the day.
 */
export async function moveTaskToNow(id: string): Promise<void> {
  await withDb((db) => moveTaskToNowById(db, id));
}
