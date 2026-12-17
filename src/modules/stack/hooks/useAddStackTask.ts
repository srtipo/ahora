import { useMutation, useQueryClient } from "@tanstack/react-query";
import { addTask, type TaskToAdd } from "@/core";

/** A task that is written in the field of the inbox: it is born in the inbox. */
export type StackTaskToAdd = Omit<TaskToAdd, "status">;

/**
 * Adds a task to the inbox.
 *
 * The cache of the tasks is invalidated, so the screen draws what is stored
 * and not what it had.
 */
export function useAddStackTask() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (task: StackTaskToAdd) => addTask({ ...task, status: "inbox" }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["tasks"] });
    },
  });
}
