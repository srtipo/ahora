import { useMutation, useQueryClient } from "@tanstack/react-query";
import { moveTaskToNow } from "@/core";

/**
 * Takes a task out of the inbox and puts it in now.
 *
 * The write goes through the core, which is the one that knows what the
 * move means: the task that leaves keeps its mark and its age.
 *
 * The cache of the tasks is invalidated: the task changed of list.
 */
export function useMoveTaskToNow() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (id: string) => moveTaskToNow(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["tasks"] });
    },
  });
}
