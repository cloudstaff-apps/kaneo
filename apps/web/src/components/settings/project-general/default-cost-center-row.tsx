import { LandmarkIcon } from "lucide-react";
import { useTranslation } from "react-i18next";
import { SettingsRow } from "@/components/settings/settings-row";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import useSetProjectDefaultCostCenter from "@/hooks/mutations/cost-center/use-set-project-default-cost-center";
import useGetCostCenters from "@/hooks/queries/cost-center/use-get-cost-centers";
import useGetProjectDefaultCostCenter from "@/hooks/queries/cost-center/use-get-project-default-cost-center";
import { useWorkspacePermission } from "@/hooks/use-workspace-permission";
import { toast } from "@/lib/toast";

const NONE = "none";

/** Cost center given to tasks that integrations and imports create here. */
export function DefaultCostCenterRow({ projectId }: { projectId: string }) {
  const { t } = useTranslation();
  const { canUpdateProjects } = useWorkspacePermission();
  const { data: costCenters = [] } = useGetCostCenters();
  const { data: projectDefault } = useGetProjectDefaultCostCenter(projectId);
  const { mutateAsync: setDefault, isPending } =
    useSetProjectDefaultCostCenter(projectId);

  if (costCenters.length === 0) return null;

  const current = projectDefault?.costCenter ?? null;
  const label = (costCenter: { code: string; name: string } | null) =>
    costCenter
      ? `${costCenter.code} · ${costCenter.name}`
      : t("settings:projectGeneral.defaultCostCenterNone");

  return (
    <SettingsRow
      stack
      icon={<LandmarkIcon />}
      title={t("settings:projectGeneral.defaultCostCenter")}
      description={t("settings:projectGeneral.defaultCostCenterDescription")}
    >
      <Select
        value={current?.id ?? NONE}
        disabled={!canUpdateProjects() || isPending}
        onValueChange={(value) =>
          setDefault(value && value !== NONE ? value : null).catch((error) =>
            toast.error(
              error instanceof Error
                ? error.message
                : t("settings:projectGeneral.defaultCostCenterError"),
            ),
          )
        }
      >
        <SelectTrigger
          className="w-64"
          aria-label={t("settings:projectGeneral.defaultCostCenter")}
        >
          <SelectValue>{label(current)}</SelectValue>
        </SelectTrigger>
        <SelectContent>
          <SelectItem value={NONE}>{label(null)}</SelectItem>
          {costCenters.map((costCenter) => (
            <SelectItem key={costCenter.id} value={costCenter.id}>
              {label(costCenter)}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
    </SettingsRow>
  );
}
