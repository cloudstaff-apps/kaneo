import { LandmarkIcon, PlusIcon } from "lucide-react";
import { useState } from "react";
import { useTranslation } from "react-i18next";
import { ConfirmDialog } from "@/components/settings/confirm-dialog";
import { SettingsCard } from "@/components/settings/settings-card";
import { SettingsEmpty } from "@/components/settings/settings-empty";
import { SettingsPage } from "@/components/settings/settings-page";
import { SettingsRowsSkeleton } from "@/components/settings/settings-rows-skeleton";
import { SettingsSection } from "@/components/settings/settings-section";
import { Button } from "@/components/ui/button";
import { Dialog, DialogPopup } from "@/components/ui/dialog";
import useManageCostCenters from "@/hooks/mutations/cost-center/use-manage-cost-centers";
import useGetAllCostCenters from "@/hooks/queries/cost-center/use-get-all-cost-centers";
import { toast } from "@/lib/toast";
import type { CostCenterWithUsage } from "@/types/cost-center";
import { CostCenterForm } from "./cost-center-form";
import { CostCenterRow } from "./cost-center-row";

export function CostCentersSettings() {
  const { t } = useTranslation();
  const query = useGetAllCostCenters();
  const costCenters = query.data ?? [];
  const { update, reorder, remove } = useManageCostCenters();
  const [editing, setEditing] = useState<CostCenterWithUsage | null>(null);
  const [formOpen, setFormOpen] = useState(false);
  const [deleting, setDeleting] = useState<CostCenterWithUsage | null>(null);

  const report = (error: unknown) =>
    toast.error(
      error instanceof Error
        ? error.message
        : t("settings:adminCostCenters.saveError"),
    );

  const openForm = (costCenter: CostCenterWithUsage | null) => {
    setEditing(costCenter);
    setFormOpen(true);
  };

  const move = (index: number, direction: -1 | 1) => {
    const ids = costCenters.map((costCenter) => costCenter.id);
    const target = index + direction;
    [ids[index], ids[target]] = [ids[target], ids[index]];
    reorder.mutateAsync(ids).catch(report);
  };

  const newButton = (
    <Button
      type="button"
      variant="outline"
      size="sm"
      onClick={() => openForm(null)}
    >
      <PlusIcon aria-hidden="true" />
      {t("settings:adminCostCenters.new")}
    </Button>
  );

  const renderRows = () => {
    if (query.isPending) return <SettingsRowsSkeleton />;
    if (query.isError) {
      return (
        <p
          role="alert"
          className="px-4 py-3.5 text-destructive-foreground text-sm"
        >
          {t("settings:adminCostCenters.loadError")}
        </p>
      );
    }
    if (costCenters.length === 0) {
      return (
        <SettingsEmpty
          icon={<LandmarkIcon />}
          title={t("settings:adminCostCenters.emptyTitle")}
          description={t("settings:adminCostCenters.emptyDescription")}
          action={newButton}
        />
      );
    }
    return costCenters.map((costCenter, index) => (
      <CostCenterRow
        key={costCenter.id}
        costCenter={costCenter}
        isFirst={index === 0}
        isLast={index === costCenters.length - 1}
        onEdit={() => openForm(costCenter)}
        onMove={(direction) => move(index, direction)}
        onToggleActive={() =>
          update
            .mutateAsync({ id: costCenter.id, isActive: !costCenter.isActive })
            .catch(report)
        }
        onDelete={() => setDeleting(costCenter)}
      />
    ));
  };

  return (
    <>
      <SettingsPage
        title={t("settings:adminCostCenters.title")}
        description={t("settings:adminCostCenters.subtitle")}
        actions={costCenters.length > 0 ? newButton : null}
      >
        <SettingsSection
          title={t("settings:adminCostCenters.sectionTitle")}
          description={t("settings:adminCostCenters.sectionDescription")}
        >
          <SettingsCard>{renderRows()}</SettingsCard>
        </SettingsSection>
      </SettingsPage>

      <Dialog open={formOpen} onOpenChange={setFormOpen}>
        <DialogPopup className="sm:max-w-md">
          <CostCenterForm
            key={editing?.id ?? "new"}
            costCenter={editing}
            onClose={() => setFormOpen(false)}
          />
        </DialogPopup>
      </Dialog>

      <ConfirmDialog
        open={deleting !== null}
        onOpenChange={(open) => !open && setDeleting(null)}
        title={t("settings:adminCostCenters.deleteTitle")}
        description={t("settings:adminCostCenters.deleteDescription", {
          name: deleting ? `${deleting.code} · ${deleting.name}` : "",
        })}
        confirmLabel={t("settings:adminCostCenters.delete")}
        pending={remove.isPending}
        destructive
        onConfirm={() => {
          if (!deleting) return;
          remove
            .mutateAsync(deleting.id)
            .then(() => setDeleting(null))
            .catch(report);
        }}
      />
    </>
  );
}
