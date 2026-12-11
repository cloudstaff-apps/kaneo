import { useMutation, useQueryClient } from "@tanstack/react-query";
import setTaskCostCenter from "@/fetchers/cost-center/set-task-cost-center";

function useSetTaskCostCenter(taskId: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (costCenterId: string) =>
      setTaskCostCenter(taskId, costCenterId),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["task", taskId] });
      queryClient.invalidateQueries({ queryKey: ["activities", taskId] });
      queryClient.invalidateQueries({ queryKey: ["cost-centers", "all"] });
    },
  });
}

export default useSetTaskCostCenter;
