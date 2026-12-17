import { useMutation, useQueryClient } from "@tanstack/react-query";
import { completeTask } from "@/core";

/**
 * Completes a task of now.
 *
 * The write goes through the core, which is the one that knows what
 * completing means: the task is done and nothing comes up in its place.
 *
 * The cache of the tasks is invalidated: the list of now lost a task and
 * the completed ones of the day are a new row.
 */
export function useCompleteTask() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (id: string) => completeTask(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["tasks"] });
    },
  });
}
