type Translate = (key: string, options?: Record<string, unknown>) => string;

function label(code: unknown, name: unknown) {
  return typeof code === "string" ? `${code} · ${String(name ?? "")}` : null;
}

/** Text for a cost_center_changed activity's event data. */
export function describeCostCenterChange(
  eventData: Record<string, unknown>,
  t: Translate,
) {
  const to = label(eventData.newCostCenterCode, eventData.newCostCenterName);
  const from = label(eventData.oldCostCenterCode, eventData.oldCostCenterName);
  return from
    ? t("activity:changedCostCenter", { from, to })
    : t("activity:setCostCenter", { to });
}
