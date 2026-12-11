import { type FormEvent, useId, useState } from "react";
import { useTranslation } from "react-i18next";
import { Button } from "@/components/ui/button";
import {
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogPanel,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import useManageCostCenters from "@/hooks/mutations/cost-center/use-manage-cost-centers";
import { toast } from "@/lib/toast";
import type { CostCenter } from "@/types/cost-center";

type CostCenterFormProps = {
  costCenter: CostCenter | null;
  onClose: () => void;
};

export function CostCenterForm({ costCenter, onClose }: CostCenterFormProps) {
  const { t } = useTranslation();
  const { create, update } = useManageCostCenters();
  const [code, setCode] = useState(costCenter?.code ?? "");
  const [name, setName] = useState(costCenter?.name ?? "");
  const [error, setError] = useState("");
  const codeId = useId();
  const nameId = useId();
  const errorId = useId();
  const isEditing = costCenter !== null;
  const isPending = create.isPending || update.isPending;

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (isPending) return;
    const input = { code: code.trim(), name: name.trim() };
    if (!input.code || !input.name) {
      setError(t("settings:adminCostCenters.fieldsRequired"));
      return;
    }
    try {
      if (costCenter) {
        await update.mutateAsync({ id: costCenter.id, ...input });
      } else {
        await create.mutateAsync(input);
      }
      toast.success(t("settings:adminCostCenters.saved"));
      onClose();
    } catch (submitError) {
      toast.error(
        submitError instanceof Error
          ? submitError.message
          : t("settings:adminCostCenters.saveError"),
      );
    }
  };

  return (
    <form className="contents" noValidate onSubmit={handleSubmit}>
      <DialogHeader>
        <DialogTitle>
          {t(
            isEditing
              ? "settings:adminCostCenters.edit"
              : "settings:adminCostCenters.new",
          )}
        </DialogTitle>
        <DialogDescription>
          {t("settings:adminCostCenters.formDescription")}
        </DialogDescription>
      </DialogHeader>
      <DialogPanel className="space-y-5">
        <div className="space-y-2">
          <Label htmlFor={codeId}>{t("settings:adminCostCenters.code")}</Label>
          <Input
            id={codeId}
            value={code}
            maxLength={50}
            placeholder={t("settings:adminCostCenters.codePlaceholder")}
            aria-invalid={error ? true : undefined}
            aria-describedby={error ? errorId : undefined}
            onChange={(event) => {
              setCode(event.target.value);
              setError("");
            }}
          />
        </div>
        <div className="space-y-2">
          <Label htmlFor={nameId}>{t("settings:adminCostCenters.name")}</Label>
          <Input
            id={nameId}
            value={name}
            maxLength={200}
            placeholder={t("settings:adminCostCenters.namePlaceholder")}
            aria-invalid={error ? true : undefined}
            aria-describedby={error ? errorId : undefined}
            onChange={(event) => {
              setName(event.target.value);
              setError("");
            }}
          />
          {error ? (
            <p id={errorId} className="text-destructive-foreground text-xs">
              {error}
            </p>
          ) : null}
        </div>
      </DialogPanel>
      <DialogFooter>
        <Button type="button" variant="outline" onClick={onClose}>
          {t("common:actions.cancel")}
        </Button>
        <Button type="submit" disabled={isPending}>
          {t("settings:adminCostCenters.save")}
        </Button>
      </DialogFooter>
    </form>
  );
}
