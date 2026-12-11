import { createFileRoute } from "@tanstack/react-router";
import { useTranslation } from "react-i18next";
import { CostCentersSettings } from "@/components/admin/cost-centers/cost-centers-settings";
import PageTitle from "@/components/page-title";

export const Route = createFileRoute(
  "/_layout/_authenticated/dashboard/settings/admin/cost-centers",
)({
  component: RouteComponent,
});

function RouteComponent() {
  const { t } = useTranslation();

  return (
    <>
      <PageTitle title={t("settings:adminCostCenters.title")} />
      <CostCentersSettings />
    </>
  );
}
