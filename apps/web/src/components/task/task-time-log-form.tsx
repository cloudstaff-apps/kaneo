import { type FormEvent, useState } from "react";
import { useTranslation } from "react-i18next";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import useCreateTimeEntry from "@/hooks/mutations/time-entry/use-create-time-entry";
import { parseDuration } from "@/lib/duration";
import { toast } from "@/lib/toast";
import formatDuration from "./format-tracked-duration";

type TaskTimeLogFormProps = {
  taskId: string;
};

/**
 * Logs time already spent ("2h 30m") without running the timer. Tickets are
 * moved by the GitHub integration, so time can't be asked for on a status
 * change and has to be easy to add afterwards.
 */
export function TaskTimeLogForm({ taskId }: TaskTimeLogFormProps) {
  const { t } = useTranslation();
  const [value, setValue] = useState("");
  const [note, setNote] = useState("");
  const { mutateAsync: createTimeEntry, isPending } = useCreateTimeEntry();

  const parsed = parseDuration(value);
  const isInvalid = value.trim().length > 0 && parsed === null;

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
        t("tasks:timeLog.logged", { duration: formatDuration(parsed, t) }),
      );
    } catch (error) {
      toast.error(
        error instanceof Error ? error.message : t("tasks:timeLog.failed"),
      );
    }
  }

  return (
    <form onSubmit={handleSubmit} className="mt-2 flex items-start gap-2">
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
  );
}
