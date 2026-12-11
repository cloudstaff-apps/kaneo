import { useMutation, useQueryClient } from "@tanstack/react-query";
import setProjectDefaultCostCenter from "@/fetchers/cost-center/set-project-default-cost-center";

function useSetProjectDefaultCostCenter(projectId: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (costCenterId: string | null) =>
      setProjectDefaultCostCenter(projectId, costCenterId),
    onSuccess: (result) => {
      queryClient.setQueryData(["cost-centers", "project", projectId], result);
    },
  });
}

export default useSetProjectDefaultCostCenter;
