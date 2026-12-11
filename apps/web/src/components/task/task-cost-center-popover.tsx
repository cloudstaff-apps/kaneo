import { useState } from "react";
import { useTranslation } from "react-i18next";
import { OptionMenu } from "@/components/common/option-menu/option-menu";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
import useSetTaskCostCenter from "@/hooks/mutations/cost-center/use-set-task-cost-center";
import useGetCostCenters from "@/hooks/queries/cost-center/use-get-cost-centers";
import { useWorkspacePermission } from "@/hooks/use-workspace-permission";
import { toast } from "@/lib/toast";

type TaskCostCenterPopoverProps = {
  taskId: string;
  costCenterId: string | null | undefined;
  children: React.ReactNode;
};

export default function TaskCostCenterPopover({
  taskId,
  costCenterId,
  children,
}: TaskCostCenterPopoverProps) {
  const { t } = useTranslation();
  const [open, setOpen] = useState(false);
  const { data: costCenters = [] } = useGetCostCenters();
  const { mutateAsync: setCostCenter } = useSetTaskCostCenter(taskId);
  const { canUpdateTasks } = useWorkspacePermission();

  if (!canUpdateTasks()) return <>{children}</>;

  const change = async (id: string) => {
    setOpen(false);
    if (id === costCenterId) return;
    try {
      await setCostCenter(id);
    } catch (error) {
      toast.error(
        error instanceof Error
          ? error.message
          : t("tasks:costCenter.updateError"),
      );
    }
  };

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>{children}</PopoverTrigger>
      <PopoverContent className="w-72 p-0" align="start">
        <OptionMenu
          label={t("tasks:costCenter.label")}
          placeholder={t("tasks:costCenter.searchPlaceholder")}
          options={costCenters.map((costCenter) => ({
            value: costCenter.id,
            label: `${costCenter.code} · ${costCenter.name}`,
            selected: costCenter.id === costCenterId,
          }))}
          onSelect={change}
        />
      </PopoverContent>
    </Popover>
  );
}
