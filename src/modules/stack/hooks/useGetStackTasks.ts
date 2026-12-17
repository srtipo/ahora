import { useQuery } from "@tanstack/react-query";
import { getTasks } from "@/core";

/**
 * The tasks of the inbox, the marked one first and the oldest after it.
 *
 * The screen draws what comes back and nothing more: what is stored and how
 * it is ordered is the core's business.
 */
export function useGetStackTasks() {
  return useQuery({
    queryKey: ["tasks", "inbox"],
    queryFn: () => getTasks("inbox"),
  });
}
