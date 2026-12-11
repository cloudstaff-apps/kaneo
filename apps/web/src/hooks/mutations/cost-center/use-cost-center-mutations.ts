import { useMutation, useQueryClient } from "@tanstack/react-query";
import {
  createCostCenter,
  deleteCostCenter,
  reorderCostCenters,
  updateCostCenter,
  updateTaskCostCenter,
} from "@/fetchers/cost-center";
import { COST_CENTERS_QUERY_KEY } from "@/hooks/queries/cost-center/use-get-cost-centers";
import type Task from "@/types/task";

function useInvalidateCostCenters() {
  const queryClient = useQueryClient();
  return () =>
    queryClient.invalidateQueries({ queryKey: COST_CENTERS_QUERY_KEY });
}

export function useCreateCostCenter() {
  const invalidate = useInvalidateCostCenters();
  return useMutation({ mutationFn: createCostCenter, onSuccess: invalidate });
}

export function useUpdateCostCenter() {
  const invalidate = useInvalidateCostCenters();
  return useMutation({
    mutationFn: ({
      id,
      ...input
    }: {
      id: string;
      code?: string;
      name?: string;
      isActive?: boolean;
    }) => updateCostCenter(id, input),
    onSuccess: invalidate,
  });
}

export function useReorderCostCenters() {
  const invalidate = useInvalidateCostCenters();
  return useMutation({ mutationFn: reorderCostCenters, onSuccess: invalidate });
}

export function useDeleteCostCenter() {
  const invalidate = useInvalidateCostCenters();
  return useMutation({ mutationFn: deleteCostCenter, onSuccess: invalidate });
}

export function useUpdateTaskCostCenter() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({
      task,
      costCenterId,
    }: {
      task: Task;
      costCenterId: string;
    }) => updateTaskCostCenter(task.id, costCenterId),
    onSuccess: (_, { task }) => {
      for (const queryKey of [
        ["task", task.id],
        ["tasks", task.projectId],
        ["activities", task.id],
      ]) {
        void queryClient.invalidateQueries({ queryKey });
      }
    },
  });
}
