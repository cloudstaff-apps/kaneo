import { useMutation, useQueryClient } from "@tanstack/react-query";
import createCostCenter from "@/fetchers/cost-center/create-cost-center";
import deleteCostCenter from "@/fetchers/cost-center/delete-cost-center";
import reorderCostCenters from "@/fetchers/cost-center/reorder-cost-centers";
import updateCostCenter from "@/fetchers/cost-center/update-cost-center";

/** Admin mutations; every change refreshes both the admin list and pickers. */
function useManageCostCenters() {
  const queryClient = useQueryClient();
  const onSuccess = () =>
    queryClient.invalidateQueries({ queryKey: ["cost-centers"] });
  return {
    create: useMutation({ mutationFn: createCostCenter, onSuccess }),
    update: useMutation({ mutationFn: updateCostCenter, onSuccess }),
    reorder: useMutation({ mutationFn: reorderCostCenters, onSuccess }),
    remove: useMutation({ mutationFn: deleteCostCenter, onSuccess }),
  };
}

export default useManageCostCenters;
