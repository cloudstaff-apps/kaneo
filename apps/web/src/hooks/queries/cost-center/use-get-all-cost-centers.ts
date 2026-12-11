import { useQuery } from "@tanstack/react-query";
import getAllCostCenters from "@/fetchers/cost-center/get-all-cost-centers";

function useGetAllCostCenters() {
  return useQuery({
    queryKey: ["cost-centers", "all"],
    queryFn: getAllCostCenters,
  });
}

export default useGetAllCostCenters;
