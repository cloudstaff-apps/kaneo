import { TriangleAlert } from "lucide-react";
import { useTranslation } from "react-i18next";
import CostCenterPicker from "@/components/cost-center/cost-center-picker";
import { useUpdateTaskCostCenter } from "@/hooks/mutations/cost-center/use-cost-center-mutations";
import { useWorkspacePermission } from "@/hooks/use-workspace-permission";
import { cn } from "@/lib/cn";
import { toast } from "@/lib/toast";
import type Task from "@/types/task";

type TaskCostCenterFieldProps = {
  task: Task;
  /** Full-width layout with the "required" explanation under the picker. */
  showHint?: boolean;
  className?: string;
};

/**
 * The task's Cost Center in the details sidebar. Saves on selection; offers
 * only active cost centers but keeps showing a deactivated current value.
 * A task without one (created before the field existed, or by an
 * integration/import) is flagged as needing a value.
 */
export default function TaskCostCenterField({
  task,
  showHint = false,
  className,
}: TaskCostCenterFieldProps) {
  const { t } = useTranslation();
  const { canUpdateTasks } = useWorkspacePermission();
  const { mutateAsync: updateCostCenter, isPending } =
    useUpdateTaskCostCenter();
  const missing = !task.costCenterId;

  const handleChange = async (costCenterId: string) => {
    try {
      await updateCostCenter({ task, costCenterId });
      toast.success(t("tasks:costCenter.updateSuccess"));
    } catch (error) {
      toast.error(
        error instanceof Error
          ? error.message
          : t("tasks:costCenter.updateError"),
      );
    }
  };

  return (
    <div className={cn("flex min-w-0 flex-col gap-1", className)}>
      <CostCenterPicker
        value={task.costCenterId ?? null}
        current={task.costCenter ?? null}
        onChange={handleChange}
        invalid={missing}
        disabled={!canUpdateTasks() || isPending}
        // The sidebar sits at the window's right edge.
        align="end"
        className={showHint ? "w-full" : undefined}
      />
      {missing && showHint && (
        <p className="flex items-start gap-1 px-1 text-xs text-destructive">
          <TriangleAlert className="mt-0.5 h-3 w-3 shrink-0" />
          <span>
            <span className="font-medium">
              {t("tasks:costCenter.missingTitle")}.
            </span>{" "}
            {t("tasks:costCenter.missingDescription")}
          </span>
        </p>
      )}
    </div>
  );
}
