import { useMutation, useQueryClient } from "@tanstack/react-query";
import { addTask, type TaskToAdd } from "@/core";

/** A task that is written in the field of Ahora: it is born in now. */
export type NowTaskToAdd = Omit<TaskToAdd, "status">;

/**
 * Adds a task to now.
 *
 * The cache of the tasks is invalidated, so the screen draws what is stored
 * and not what it had. One key covers every list of tasks: they are all the
 * same table now.
 */
export function useAddNowTask() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (task: NowTaskToAdd) => addTask({ ...task, status: "now" }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["tasks"] });
    },
  });
}
