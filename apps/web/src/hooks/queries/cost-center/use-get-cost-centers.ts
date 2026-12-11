import { useQuery } from "@tanstack/react-query";
import getActiveCostCenters from "@/fetchers/cost-center/get-active-cost-centers";

/** Active cost centers for pickers; the list is instance-wide. */
function useGetCostCenters() {
  return useQuery({
    queryKey: ["cost-centers", "active"],
    queryFn: getActiveCostCenters,
    staleTime: 60_000,
  });
}

export default useGetCostCenters;
