import { eq } from "drizzle-orm";
import { HTTPException } from "hono/http-exception";
import createActivities from "../../activity/controllers/create-activities";
import db from "../../database";
import { taskTable } from "../../database/schema";
import { publishEvent } from "../../events";
import { findCostCenter } from "../find-cost-center";
import { requireActiveCostCenter } from "../require-active-cost-center";

/**
 * Gives a task a cost center. A task can move to another active cost center
 * but cannot have its cost center removed.
 */
async function setTaskCostCenter(
  taskId: string,
  costCenterId: string,
  userId: string,
) {
  const [task] = await db
    .select({
      id: taskTable.id,
      projectId: taskTable.projectId,
      costCenterId: taskTable.costCenterId,
    })
    .from(taskTable)
    .where(eq(taskTable.id, taskId))
    .limit(1);
  if (!task) {
    throw new HTTPException(404, { message: "Task not found" });
  }
  if (task.costCenterId === costCenterId) {
    // Unchanged, so an inactive current value is fine: the task keeps it.
    const current = await findCostCenter(costCenterId);
    if (current) return { taskId, costCenter: current };
  }

  const next = await requireActiveCostCenter(costCenterId);
  const previous = task.costCenterId
    ? await findCostCenter(task.costCenterId)
    : undefined;

  await db.transaction(async (tx) => {
    await tx
      .update(taskTable)
      .set({ costCenterId })
      .where(eq(taskTable.id, taskId));
    await createActivities(
      [
        {
          taskId,
          type: "cost_center_changed",
          userId,
          content: null,
          eventData: {
            oldCostCenterCode: previous?.code ?? null,
            oldCostCenterName: previous?.name ?? null,
            newCostCenterCode: next.code,
            newCostCenterName: next.name,
          },
        },
      ],
      tx,
    );
  });

  await publishEvent("task.updated", {
    taskId,
    projectId: task.projectId,
    userId,
  });

  return { taskId, costCenter: next };
}

export default setTaskCostCenter;
