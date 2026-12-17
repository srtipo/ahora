import { withDb } from "@/core/db";
import { getTaskById, markTaskById, unmarkTaskById } from "./repository";

/**
 * Marks a task, or takes the mark away if it already had it.
 *
 * The mark belongs to the task: this only touches the one with that id, and
 * the tasks around keep the marks they have. So the long press is a switch:
 * the task is marked, and pressing it again takes the mark away.
 *
 * If there is no task with that id there is nothing to mark: the id is old
 * or the task is not one of ours.
 */
export async function markTask(id: string): Promise<void> {
  await withDb(async (db) => {
    const task = await getTaskById(db, id);

    if (!task) return;

    if (task.marked) {
      await unmarkTaskById(db, id);
      return;
    }

    await markTaskById(db, id);
  });
}
