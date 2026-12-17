import { withDb } from "@/core/db";
import { moveTaskToInboxById } from "./repository";

/**
 * Takes a task out of now and sends it back to the inbox.
 *
 * The task keeps its id, its name, its mark and its age: it is the same
 * task in another place, so nothing of it is rewritten. The mark belongs to
 * the task, so the one that waits in the inbox can be the marked one.
 *
 * Nothing comes up in its place: now is a list the user fills, not a list
 * of three that refills itself.
 *
 * A task that is already done does not move: it stays with the moment it
 * was completed, because that row is the record of the day.
 */
export async function moveTaskToInbox(id: string): Promise<void> {
  await withDb((db) => moveTaskToInboxById(db, id));
}
