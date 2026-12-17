import { useQuery } from "@tanstack/react-query";
import { getTasksDoneToday } from "@/core";

/**
 * The tasks that were completed today, the most recent first.
 *
 * The screen draws what comes back and nothing more: what is stored and how
 * it is ordered is the core's business.
 */
export function useGetNowTasksDoneToday() {
  return useQuery({
    queryKey: ["tasks", "doneToday"],
    queryFn: () => getTasksDoneToday(),
  });
}
