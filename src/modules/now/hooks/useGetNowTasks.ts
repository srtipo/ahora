import { useQuery } from "@tanstack/react-query";
import { getTasks } from "@/core";

/**
 * The tasks of now, the marked one first and the oldest after it.
 *
 * The screen draws what comes back and nothing more: what is stored and how
 * it is ordered is the core's business.
 */
export function useGetNowTasks() {
  return useQuery({
    queryKey: ["tasks", "now"],
    queryFn: () => getTasks("now"),
  });
}
