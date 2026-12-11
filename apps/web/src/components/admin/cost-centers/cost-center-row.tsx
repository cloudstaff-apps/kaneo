import {
  ArrowDownIcon,
  ArrowUpIcon,
  CircleCheckIcon,
  CircleSlashIcon,
  PencilIcon,
  Trash2Icon,
} from "lucide-react";
import { useTranslation } from "react-i18next";
import {
  type RowAction,
  RowActionsMenu,
} from "@/components/settings/row-actions-menu";
import { SettingsRow } from "@/components/settings/settings-row";
import { StatusBadge } from "@/components/settings/status-badge";
import type { CostCenterWithUsage } from "@/types/cost-center";

type CostCenterRowProps = {
  costCenter: CostCenterWithUsage;
  isFirst: boolean;
  isLast: boolean;
  onEdit: () => void;
  onMove: (direction: -1 | 1) => void;
  onToggleActive: () => void;
  onDelete: () => void;
};

export function CostCenterRow({
  costCenter,
  isFirst,
  isLast,
  onEdit,
  onMove,
  onToggleActive,
  onDelete,
}: CostCenterRowProps) {
  const { t } = useTranslation();
  const actions: RowAction[] = [
    {
      id: "edit",
      label: t("settings:adminCostCenters.edit"),
      icon: PencilIcon,
      onSelect: onEdit,
    },
    {
      id: "up",
      label: t("settings:adminCostCenters.moveUp"),
      icon: ArrowUpIcon,
      disabled: isFirst,
      onSelect: () => onMove(-1),
    },
    {
      id: "down",
      label: t("settings:adminCostCenters.moveDown"),
      icon: ArrowDownIcon,
      disabled: isLast,
      onSelect: () => onMove(1),
    },
    costCenter.isActive
      ? {
          id: "deactivate",
          label: t("settings:adminCostCenters.deactivate"),
          icon: CircleSlashIcon,
          onSelect: onToggleActive,
        }
      : {
          id: "activate",
          label: t("settings:adminCostCenters.activate"),
          icon: CircleCheckIcon,
          onSelect: onToggleActive,
        },
  ];
  // A cost center in use can only be deactivated; the API refuses the delete.
  if (costCenter.taskCount === 0) {
    actions.push({
      id: "delete",
      label: t("settings:adminCostCenters.delete"),
      icon: Trash2Icon,
      destructive: true,
      onSelect: onDelete,
    });
  }

  return (
    <SettingsRow
      title={`${costCenter.code} · ${costCenter.name}`}
      titleClassName={costCenter.isActive ? undefined : "text-muted-foreground"}
      description={t("settings:adminCostCenters.taskCount", {
        count: costCenter.taskCount,
      })}
      badge={
        costCenter.isActive ? undefined : (
          <StatusBadge tone="neutral">
            {t("settings:adminCostCenters.inactive")}
          </StatusBadge>
        )
      }
    >
      <RowActionsMenu
        label={t("settings:adminCostCenters.rowActions", {
          name: costCenter.code,
        })}
        actions={actions}
      />
    </SettingsRow>
  );
}
