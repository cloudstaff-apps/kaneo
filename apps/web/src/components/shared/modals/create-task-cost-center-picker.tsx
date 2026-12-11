import { Landmark } from "lucide-react";
import { useState } from "react";
import { useTranslation } from "react-i18next";
import { OptionMenu } from "@/components/common/option-menu/option-menu";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
import { cn } from "@/lib/cn";
import type { CostCenter } from "@/types/cost-center";

type CreateTaskCostCenterPickerProps = {
  costCenters: CostCenter[];
  value: string;
  onChange: (costCenterId: string) => void;
  showMissing: boolean;
};

export function CreateTaskCostCenterPicker({
  costCenters,
  value,
  onChange,
  showMissing,
}: CreateTaskCostCenterPickerProps) {
  const { t } = useTranslation();
  const [open, setOpen] = useState(false);
  const selected = costCenters.find((costCenter) => costCenter.id === value);
  const missing = showMissing && !selected;

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>
        <button
          type="button"
          data-cost-center-picker
          className={cn(
            "flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-medium rounded-md transition-colors border border-border hover:bg-accent/50",
            selected ? "bg-accent/30 text-foreground" : "text-muted-foreground",
            missing && "border-destructive text-destructive",
          )}
        >
          <Landmark className="h-3.5 w-3.5" />
          <span className="max-w-48 truncate">
            {selected
              ? `${selected.code} · ${selected.name}`
              : t("tasks:costCenter.required")}
          </span>
        </button>
      </PopoverTrigger>
      <PopoverContent className="w-72 p-0" align="start">
        <OptionMenu
          label={t("tasks:costCenter.label")}
          placeholder={t("tasks:costCenter.searchPlaceholder")}
          options={costCenters.map((costCenter) => ({
            value: costCenter.id,
            label: `${costCenter.code} · ${costCenter.name}`,
            selected: costCenter.id === value,
          }))}
          onSelect={(id) => {
            onChange(id);
            setOpen(false);
          }}
        />
      </PopoverContent>
    </Popover>
  );
}
