import { useMutation, useQueryClient } from "@tanstack/react-query";
import { moveTaskToInbox } from "@/core";

/**
 * Takes a task out of now and sends it back to the inbox.
 *
 * The write goes through the core, which is the one that knows what the
 * move means: the task that leaves keeps its mark and its age, and nothing
 * comes up in its place.
 *
 * The cache of the tasks is invalidated: the task changed of list.
 */
export function useMoveTaskToInbox() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (id: string) => moveTaskToInbox(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["tasks"] });
    },
  });
}
