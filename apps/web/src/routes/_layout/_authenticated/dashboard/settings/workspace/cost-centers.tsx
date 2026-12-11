import { createFileRoute } from "@tanstack/react-router";
import {
  ArrowDown,
  ArrowUp,
  Check,
  Landmark,
  Pencil,
  Plus,
  Trash2,
  X,
} from "lucide-react";
import { useState } from "react";
import { useTranslation } from "react-i18next";
import PageTitle from "@/components/page-title";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardDescription,
  CardFrame,
  CardHeader,
  CardPanel,
  CardTitle,
} from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import {
  useCreateCostCenter,
  useDeleteCostCenter,
  useReorderCostCenters,
  useUpdateCostCenter,
} from "@/hooks/mutations/cost-center/use-cost-center-mutations";
import { useGetAllCostCenters } from "@/hooks/queries/cost-center/use-get-cost-centers";
import { authClient } from "@/lib/auth-client";
import { toast } from "@/lib/toast";
import type { CostCenterAdminRow } from "@/types/cost-center";

export const Route = createFileRoute(
  "/_layout/_authenticated/dashboard/settings/workspace/cost-centers",
)({
  component: RouteComponent,
});

/**
 * Instance-wide Cost Center list. Visible to instance admins only
 * (`user.role === "admin"`); the API enforces the same rule with a 403.
 */
function RouteComponent() {
  const { t } = useTranslation();
  const { data: session, isPending: sessionPending } = authClient.useSession();
  const isInstanceAdmin = session?.user?.role === "admin";

  const { data: costCenters = [], isLoading } =
    useGetAllCostCenters(isInstanceAdmin);
  const createCostCenter = useCreateCostCenter();
  const updateCostCenter = useUpdateCostCenter();
  const reorderCostCenters = useReorderCostCenters();
  const deleteCostCenter = useDeleteCostCenter();

  const [newCode, setNewCode] = useState("");
  const [newName, setNewName] = useState("");
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editCode, setEditCode] = useState("");
  const [editName, setEditName] = useState("");

  const fail = (error: unknown) =>
    toast.error(
      error instanceof Error ? error.message : t("settings:costCenters.error"),
    );

  if (sessionPending) return null;

  if (!isInstanceAdmin) {
    return (
      <>
        <PageTitle title={t("settings:costCenters.pageTitle")} />
        <div className="max-w-4xl mx-auto py-12 text-center text-muted-foreground">
          {t("settings:costCenters.adminOnly")}
        </div>
      </>
    );
  }

  const handleCreate = async (event: React.FormEvent) => {
    event.preventDefault();
    if (!newCode.trim() || !newName.trim()) return;
    try {
      await createCostCenter.mutateAsync({
        code: newCode.trim(),
        name: newName.trim(),
      });
      toast.success(t("settings:costCenters.createSuccess"));
      setNewCode("");
      setNewName("");
    } catch (error) {
      fail(error);
    }
  };

  const startEdit = (row: CostCenterAdminRow) => {
    setEditingId(row.id);
    setEditCode(row.code);
    setEditName(row.name);
  };

  const saveEdit = async () => {
    if (!editingId) return;
    try {
      await updateCostCenter.mutateAsync({
        id: editingId,
        code: editCode.trim(),
        name: editName.trim(),
      });
      toast.success(t("settings:costCenters.updateSuccess"));
      setEditingId(null);
    } catch (error) {
      fail(error);
    }
  };

  const toggleActive = async (row: CostCenterAdminRow) => {
    try {
      await updateCostCenter.mutateAsync({
        id: row.id,
        isActive: !row.isActive,
      });
      toast.success(t("settings:costCenters.updateSuccess"));
    } catch (error) {
      fail(error);
    }
  };

  const move = async (index: number, direction: -1 | 1) => {
    const target = index + direction;
    if (target < 0 || target >= costCenters.length) return;
    const ids = costCenters.map((row) => row.id);
    [ids[index], ids[target]] = [ids[target], ids[index]];
    try {
      await reorderCostCenters.mutateAsync(ids);
    } catch (error) {
      fail(error);
    }
  };

  const remove = async (row: CostCenterAdminRow) => {
    try {
      await deleteCostCenter.mutateAsync(row.id);
      toast.success(t("settings:costCenters.deleteSuccess"));
    } catch (error) {
      fail(error);
    }
  };

  const busy =
    updateCostCenter.isPending ||
    reorderCostCenters.isPending ||
    deleteCostCenter.isPending;

  return (
    <>
      <PageTitle title={t("settings:costCenters.pageTitle")} />
      <div className="max-w-4xl mx-auto space-y-8">
        <div className="space-y-2">
          <h1 className="text-2xl font-semibold">
            {t("settings:costCenters.title")}
          </h1>
          <p className="text-muted-foreground">
            {t("settings:costCenters.subtitle")}
          </p>
        </div>

        <CardFrame>
          <Card className="!rounded-none !border-t-0">
            <CardHeader>
              <CardTitle className="inline-flex items-center gap-2 text-base">
                <Landmark className="size-4" />
                {t("settings:costCenters.title")}
              </CardTitle>
              <CardDescription>
                {t("settings:costCenters.deactivateHint")}{" "}
                {t("settings:costCenters.deleteHint")}
              </CardDescription>
            </CardHeader>
            <CardPanel className="px-4 pb-4">
              <form
                onSubmit={handleCreate}
                className="flex flex-wrap items-center gap-2"
              >
                <Input
                  aria-label={t("settings:costCenters.codeLabel")}
                  placeholder={t("settings:costCenters.codePlaceholder")}
                  value={newCode}
                  onChange={(event) => setNewCode(event.target.value)}
                  className="w-40"
                />
                <Input
                  aria-label={t("settings:costCenters.nameLabel")}
                  placeholder={t("settings:costCenters.namePlaceholder")}
                  value={newName}
                  onChange={(event) => setNewName(event.target.value)}
                  className="min-w-48 flex-1"
                />
                <Button
                  type="submit"
                  className="gap-2"
                  disabled={
                    !newCode.trim() ||
                    !newName.trim() ||
                    createCostCenter.isPending
                  }
                >
                  <Plus className="size-4" />
                  {t("settings:costCenters.add")}
                </Button>
              </form>
            </CardPanel>
          </Card>

          <Card className="!rounded-none">
            <CardPanel className="p-4">
              {!isLoading && costCenters.length === 0 ? (
                <p className="py-6 text-center text-sm text-muted-foreground">
                  {t("settings:costCenters.empty")}
                </p>
              ) : (
                <div className="divide-y divide-border">
                  {costCenters.map((row, index) => (
                    <div
                      key={row.id}
                      className="flex items-center gap-3 py-2.5 px-1"
                    >
                      <div className="flex flex-col">
                        <Button
                          variant="ghost"
                          size="icon"
                          className="h-5 w-5"
                          aria-label={t("settings:costCenters.moveUp")}
                          disabled={busy || index === 0}
                          onClick={() => move(index, -1)}
                        >
                          <ArrowUp className="size-3" />
                        </Button>
                        <Button
                          variant="ghost"
                          size="icon"
                          className="h-5 w-5"
                          aria-label={t("settings:costCenters.moveDown")}
                          disabled={busy || index === costCenters.length - 1}
                          onClick={() => move(index, 1)}
                        >
                          <ArrowDown className="size-3" />
                        </Button>
                      </div>

                      {editingId === row.id ? (
                        <div className="flex flex-1 flex-wrap items-center gap-2">
                          <Input
                            aria-label={t("settings:costCenters.codeLabel")}
                            value={editCode}
                            onChange={(event) =>
                              setEditCode(event.target.value)
                            }
                            className="w-36"
                          />
                          <Input
                            aria-label={t("settings:costCenters.nameLabel")}
                            value={editName}
                            onChange={(event) =>
                              setEditName(event.target.value)
                            }
                            onKeyDown={(event) => {
                              if (event.key === "Enter") void saveEdit();
                              if (event.key === "Escape") setEditingId(null);
                            }}
                            className="min-w-40 flex-1"
                          />
                          <Button
                            size="icon"
                            variant="ghost"
                            className="h-8 w-8"
                            aria-label={t("settings:costCenters.save")}
                            disabled={!editCode.trim() || !editName.trim()}
                            onClick={() => void saveEdit()}
                          >
                            <Check className="size-3.5" />
                          </Button>
                          <Button
                            size="icon"
                            variant="ghost"
                            className="h-8 w-8"
                            aria-label={t("settings:costCenters.cancel")}
                            onClick={() => setEditingId(null)}
                          >
                            <X className="size-3.5" />
                          </Button>
                        </div>
                      ) : (
                        <>
                          <div className="flex min-w-0 flex-1 items-center gap-2">
                            <span className="truncate text-sm">
                              <span className="font-medium">{row.code}</span>
                              <span className="text-muted-foreground">
                                {" - "}
                                {row.name}
                              </span>
                            </span>
                            <Badge
                              variant={row.isActive ? "outline" : "secondary"}
                            >
                              {row.isActive
                                ? t("settings:costCenters.statusActive")
                                : t("settings:costCenters.statusInactive")}
                            </Badge>
                          </div>
                          <span className="shrink-0 text-xs text-muted-foreground">
                            {t("settings:costCenters.tasksUsing", {
                              count: row.taskCount,
                            })}
                          </span>
                          <div className="flex shrink-0 items-center gap-1">
                            <Button
                              variant="ghost"
                              size="icon"
                              className="h-8 w-8"
                              aria-label={t("settings:costCenters.edit")}
                              disabled={busy}
                              onClick={() => startEdit(row)}
                            >
                              <Pencil className="size-3.5" />
                            </Button>
                            <Button
                              variant="outline"
                              size="sm"
                              disabled={busy}
                              onClick={() => void toggleActive(row)}
                            >
                              {row.isActive
                                ? t("settings:costCenters.deactivate")
                                : t("settings:costCenters.activate")}
                            </Button>
                            {row.taskCount === 0 && (
                              <Button
                                variant="ghost"
                                size="icon"
                                className="h-8 w-8 text-destructive hover:text-destructive"
                                aria-label={t("settings:costCenters.delete")}
                                disabled={busy}
                                onClick={() => void remove(row)}
                              >
                                <Trash2 className="size-3.5" />
                              </Button>
                            )}
                          </div>
                        </>
                      )}
                    </div>
                  ))}
                </div>
              )}
            </CardPanel>
          </Card>
        </CardFrame>
      </div>
    </>
  );
}
