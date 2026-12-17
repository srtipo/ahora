import { useQuery } from "@tanstack/react-query";
import { getTask } from "@/core";

/**
 * The task of the block.
 *
 * The screen asks for it by id: the id comes in the route, from the card
 * that was tapped in Ahora, and the name comes from the base. Without an id
 * there is no task to ask for, so the query does not run.
 *
 * The id is part of the key of the query, so each task has its own entry in
 * the cache.
 */
export function useGetTask(id: string | undefined) {
  return useQuery({
    queryKey: ["tasks", "one", id],
    queryFn: () => getTask(id ?? ""),
    enabled: !!id,
  });
}
