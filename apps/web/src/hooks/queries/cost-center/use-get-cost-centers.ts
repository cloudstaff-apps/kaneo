import { useQuery } from "@tanstack/react-query";
import {
  getActiveCostCenters,
  getAllCostCenters,
} from "@/fetchers/cost-center";

export const COST_CENTERS_QUERY_KEY = ["cost-centers"] as const;

/** Active cost centers for pickers. The list is instance-wide. */
export function useGetCostCenters() {
  return useQuery({
    queryKey: [...COST_CENTERS_QUERY_KEY, "active"],
    queryFn: getActiveCostCenters,
    staleTime: 60_000,
  });
}

/** Admin view: every cost center, including inactive ones. */
export function useGetAllCostCenters(enabled: boolean) {
  return useQuery({
    enabled,
    queryKey: [...COST_CENTERS_QUERY_KEY, "all"],
    queryFn: getAllCostCenters,
  });
}
