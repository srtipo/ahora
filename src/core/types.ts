/**
 * The data of the app.
 *
 * The state lives in a SQLite database: one table of tasks, and the status of
 * a task says where it is.
 */

/** Where a task is: waiting in the inbox, in now, or already done. */
export type TaskStatus = "inbox" | "now" | "done";

/** The statuses of the tasks that are not done yet. */
export type OpenTaskStatus = "inbox" | "now";

export type Task = {
  /** Unique id of the task. */
  id: string;
  /** What the user wrote. */
  name: string;
  /** Where the task is. */
  status: TaskStatus;
  /** It is drawn highlighted. */
  marked: boolean;
  /** Epoch in milliseconds. It orders the tasks by age. */
  createdAt: number;
  /** Epoch in milliseconds. Only the done tasks have it. */
  completedAt?: number;
};
