import { Landmark } from "lucide-react";
import { useTranslation } from "react-i18next";
import { cn } from "@/lib/cn";

type CostCenterValueProps = {
  costCenter: { code: string; name: string } | null | undefined;
};

/** A task without a cost center is flagged, since one is required. */
export function CostCenterValue({ costCenter }: CostCenterValueProps) {
  const { t } = useTranslation();
  return (
    <>
      <Landmark
        className={costCenter ? "text-muted-foreground" : "text-destructive"}
      />
      <span className={cn("truncate", !costCenter && "text-destructive")}>
        {costCenter
          ? `${costCenter.code} · ${costCenter.name}`
          : t("tasks:costCenter.missing")}
      </span>
    </>
  );
}
