import { useQuery } from "@tanstack/react-query";
import getProjectDefaultCostCenter from "@/fetchers/cost-center/get-project-default-cost-center";

function useGetProjectDefaultCostCenter(projectId: string) {
  return useQuery({
    queryKey: ["cost-centers", "project", projectId],
    queryFn: () => getProjectDefaultCostCenter(projectId),
    enabled: !!projectId,
  });
}

export default useGetProjectDefaultCostCenter;
