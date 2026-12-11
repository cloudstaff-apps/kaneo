import { Check, Landmark, Search } from "lucide-react";
import { useMemo, useRef, useState } from "react";
import { useTranslation } from "react-i18next";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
import { useGetCostCenters } from "@/hooks/queries/cost-center/use-get-cost-centers";
import { cn } from "@/lib/cn";
import { formatCostCenter } from "@/types/cost-center";
import type { TaskCostCenter } from "@/types/task";

type CostCenterPickerProps = {
  /** Selected cost center id, or null when none is chosen yet. */
  value: string | null;
  /**
   * The task's stored cost center, when editing a task. Lets the trigger show
   * a value that has since been deactivated (and so is no longer offered).
   */
  current?: TaskCostCenter | null;
  onChange: (costCenterId: string) => void;
  /** Shows the required-field error styling. */
  invalid?: boolean;
  disabled?: boolean;
  className?: string;
  align?: "start" | "center" | "end";
  id?: string;
};

/**
 * Single-select, searchable Cost Center dropdown. Offers active cost centers
 * only and has no "clear" action: once a task has a cost center it can be
 * changed but never removed.
 */
export function CostCenterPicker({
  value,
  current,
  onChange,
  invalid,
  disabled,
  className,
  align = "start",
  id,
}: CostCenterPickerProps) {
  const { t } = useTranslation();
  const [open, setOpen] = useState(false);
  const [search, setSearch] = useState("");
  const searchRef = useRef<HTMLInputElement>(null);
  const { data: costCenters = [], isLoading } = useGetCostCenters();

  const selected = useMemo(() => {
    if (!value) return null;
    const active = costCenters.find((costCenter) => costCenter.id === value);
    if (active) return { ...active, isActive: true };
    if (current && current.id === value) {
      return { ...current, isActive: current.isActive ?? false };
    }
    return null;
  }, [costCenters, current, value]);

  const filtered = useMemo(() => {
    const query = search.trim().toLowerCase();
    if (!query) return costCenters;
    return costCenters.filter((costCenter) =>
      formatCostCenter(costCenter).toLowerCase().includes(query),
    );
  }, [costCenters, search]);

  const choose = (costCenterId: string) => {
    setOpen(false);
    setSearch("");
    if (costCenterId !== value) onChange(costCenterId);
  };

  return (
    <Popover
      open={open}
      onOpenChange={(next) => {
        setOpen(next);
        if (next) setTimeout(() => searchRef.current?.focus(), 50);
        else setSearch("");
      }}
    >
      <PopoverTrigger asChild>
        <button
          id={id}
          type="button"
          disabled={disabled}
          aria-invalid={invalid || undefined}
          aria-label={t("tasks:costCenter.label")}
          className={cn(
            "flex max-w-full items-center gap-1.5 px-2.5 py-1.5 text-xs font-medium rounded-md transition-colors border hover:bg-accent/50 disabled:cursor-not-allowed disabled:opacity-60",
            selected
              ? "bg-accent/30 text-foreground border-border"
              : "text-muted-foreground border-border",
            invalid && "border-destructive text-destructive",
            className,
          )}
        >
          <Landmark className="w-3.5 h-3.5 shrink-0" />
          <span className="truncate">
            {selected
              ? formatCostCenter(selected)
              : t("tasks:costCenter.placeholder")}
          </span>
          {selected && !selected.isActive && (
            <span className="shrink-0 rounded bg-muted px-1 text-[10px] uppercase tracking-wide text-muted-foreground">
              {t("tasks:costCenter.inactive")}
            </span>
          )}
        </button>
      </PopoverTrigger>
      <PopoverContent className="w-72 p-0" align={align}>
        <div className="flex items-center gap-2 border-b border-border px-2 py-1.5">
          <Search className="h-3.5 w-3.5 text-muted-foreground" />
          <input
            ref={searchRef}
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            onKeyDown={(event) => {
              if (event.key === "Enter") {
                event.preventDefault();
                const [first] = filtered;
                if (first) choose(first.id);
              }
            }}
            placeholder={t("tasks:costCenter.searchPlaceholder")}
            className="w-full bg-transparent text-sm outline-none placeholder:text-muted-foreground"
          />
        </div>
        <div className="max-h-64 overflow-y-auto py-1" role="listbox">
          {isLoading && (
            <p className="px-2 py-1.5 text-xs text-muted-foreground">
              {t("tasks:costCenter.loading")}
            </p>
          )}
          {!isLoading && filtered.length === 0 && (
            <p className="px-2 py-1.5 text-xs text-muted-foreground">
              {costCenters.length === 0
                ? t("tasks:costCenter.noneConfigured")
                : t("tasks:costCenter.noMatches")}
            </p>
          )}
          {filtered.map((costCenter) => (
            <button
              key={costCenter.id}
              type="button"
              role="option"
              aria-selected={costCenter.id === value}
              className="flex h-8 w-full items-center gap-2 px-2 text-left text-sm transition-colors hover:bg-accent/50"
              onClick={() => choose(costCenter.id)}
            >
              <span className="truncate">{formatCostCenter(costCenter)}</span>
              {costCenter.id === value && (
                <Check className="ml-auto h-4 w-4 shrink-0" />
              )}
            </button>
          ))}
        </div>
      </PopoverContent>
    </Popover>
  );
}

export default CostCenterPicker;
