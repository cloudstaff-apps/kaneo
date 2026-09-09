import { ChevronDown, ChevronRight, Clock } from "lucide-react";
import { type FormEvent, useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import useAuth from "@/components/providers/auth-provider/hooks/use-auth";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import {
  Collapsible,
  CollapsibleContent,
  CollapsibleTrigger,
} from "@/components/ui/collapsible";
import { Input } from "@/components/ui/input";
import useCreateTimeEntry from "@/hooks/mutations/time-entry/use-create-time-entry";
import useGetTimeEntriesByTaskId from "@/hooks/queries/time-entry/use-get-time-entries";
import { useGetActiveWorkspaceUsers } from "@/hooks/queries/workspace-users/use-get-active-workspace-users";
import { useWorkspacePermission } from "@/hooks/use-workspace-permission";
import {
  formatDuration,
  parseDuration,
  totalLoggedSeconds,
} from "@/lib/duration";
import { formatRelativeTime } from "@/lib/format";
import { getInitials } from "@/lib/get-initials";
import { toast } from "@/lib/toast";

type TaskTimeLogProps = {
  taskId: string;
  workspaceId: string;
};

export default function TaskTimeLog({ taskId, workspaceId }: TaskTimeLogProps) {
  const { t } = useTranslation();
  const { user } = useAuth();
  const { canUpdateTasks } = useWorkspacePermission();
  const canEdit = canUpdateTasks();

  const [isOpen, setIsOpen] = useState(true);
  const [value, setValue] = useState("");
  const [note, setNote] = useState("");

  const { data: entries = [] } = useGetTimeEntriesByTaskId(taskId);
  const { data: workspaceUsers } = useGetActiveWorkspaceUsers(workspaceId);
  const { mutateAsync: createTimeEntry, isPending } = useCreateTimeEntry();

  const total = useMemo(() => totalLoggedSeconds(entries), [entries]);
  const parsed = parseDuration(value);
  const isInvalid = value.trim().length > 0 && parsed === null;

  const sortedEntries = useMemo(
    () =>
      [...entries].sort(
        (a, b) =>
          new Date(b.startTime).getTime() - new Date(a.startTime).getTime(),
      ),
    [entries],
  );

  async function handleSubmit(event: FormEvent) {
    event.preventDefault();
    if (!parsed || isPending) return;

    // The API derives duration from the interval, so a manual log is recorded
    // as having just finished: it ends now and starts `parsed` seconds back.
    const endTime = new Date();
    const startTime = new Date(endTime.getTime() - parsed * 1000);

    try {
      await createTimeEntry({
        taskId,
        startTime: startTime.toISOString(),
        endTime: endTime.toISOString(),
        description: note.trim() || undefined,
      });
      setValue("");
      setNote("");
      toast.success(
        t("tasks:timeLog.logged", { duration: formatDuration(parsed) }),
      );
    } catch (error) {
      toast.error(
        error instanceof Error ? error.message : t("tasks:timeLog.failed"),
      );
    }
  }

  return (
    <Collapsible open={isOpen} onOpenChange={setIsOpen} className="w-full">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-1.5">
          <CollapsibleTrigger asChild>
            <button
              type="button"
              className="flex items-center gap-1 text-sm text-muted-foreground hover:text-foreground transition-colors"
            >
              {isOpen ? (
                <ChevronDown className="size-4" />
              ) : (
                <ChevronRight className="size-4" />
              )}
              <span>{t("tasks:timeLog.title")}</span>
            </button>
          </CollapsibleTrigger>
          {total > 0 && (
            <span className="flex items-center gap-1 text-xs font-medium text-muted-foreground">
              <Clock className="size-3" />
              {formatDuration(total)}
            </span>
          )}
        </div>
      </div>

      <CollapsibleContent>
        {canEdit && (
          <form onSubmit={handleSubmit} className="flex items-start gap-2 mt-2">
            <div className="flex flex-col gap-1">
              <Input
                value={value}
                onChange={(event) => setValue(event.target.value)}
                placeholder={t("tasks:timeLog.durationPlaceholder")}
                aria-label={t("tasks:timeLog.durationLabel")}
                aria-invalid={isInvalid}
                className="h-8 w-28 text-sm"
              />
              {isInvalid && (
                <span className="text-[11px] text-destructive">
                  {t("tasks:timeLog.invalid")}
                </span>
              )}
            </div>
            <Input
              value={note}
              onChange={(event) => setNote(event.target.value)}
              placeholder={t("tasks:timeLog.notePlaceholder")}
              aria-label={t("tasks:timeLog.noteLabel")}
              className="h-8 flex-1 text-sm"
            />
            <Button
              type="submit"
              size="sm"
              variant="secondary"
              disabled={!parsed || isPending}
            >
              {t("tasks:timeLog.log")}
            </Button>
          </form>
        )}

        {sortedEntries.length > 0 ? (
          <div className="flex flex-col mt-2">
            {sortedEntries.map((entry) => {
              const member = workspaceUsers?.members?.find(
                (candidate) => candidate.userId === entry.userId,
              );
              const isRunning = entry.endTime === null;

              return (
                <div
                  key={entry.id}
                  className="flex items-center gap-2 py-1.5 px-2 rounded-md hover:bg-muted/50"
                >
                  <Avatar className="h-5 w-5 shrink-0">
                    <AvatarImage
                      src={member?.user?.image ?? ""}
                      alt={member?.user?.name || ""}
                    />
                    <AvatarFallback className="text-[9px] font-medium border border-border/30">
                      {getInitials(member?.user?.name)}
                    </AvatarFallback>
                  </Avatar>
                  <span className="text-sm font-medium tabular-nums shrink-0">
                    {isRunning
                      ? t("tasks:timeLog.running")
                      : formatDuration(entry.duration)}
                  </span>
                  {entry.description && (
                    <span className="text-sm text-muted-foreground truncate flex-1">
                      {entry.description}
                    </span>
                  )}
                  <span className="text-xs text-muted-foreground ml-auto shrink-0">
                    {entry.userId === user?.id
                      ? t("tasks:timeLog.you")
                      : (member?.user?.name ?? t("tasks:timeLog.unknownUser"))}
                    {" · "}
                    {formatRelativeTime(entry.startTime)}
                  </span>
                </div>
              );
            })}
          </div>
        ) : (
          <p className="text-sm text-muted-foreground mt-2">
            {t("tasks:timeLog.empty")}
          </p>
        )}
      </CollapsibleContent>
    </Collapsible>
  );
}
