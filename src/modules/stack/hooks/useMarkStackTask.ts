import { useMutation, useQueryClient } from "@tanstack/react-query";
import { markTask } from "@/core";

/**
 * Marks a task of the inbox, or takes the mark away if it already had it.
 *
 * The write goes through the core, which is the one that knows what the
 * mark means: it is of the task, so marking one does not take the mark
 * away from the others.
 *
 * The cache of the tasks is invalidated because the list changed: the
 * marked task goes first.
 */
export function useMarkStackTask() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (id: string) => markTask(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["tasks"] });
    },
  });
}
