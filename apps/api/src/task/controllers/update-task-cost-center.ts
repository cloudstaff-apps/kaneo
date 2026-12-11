import { eq } from "drizzle-orm";
import { HTTPException } from "hono/http-exception";
import {
  type CostCenterSummary,
  getCostCenterSummary,
  resolveCostCenterForUpdate,
} from "../../cost-center/cost-center-service";
import db from "../../database";
import { taskTable } from "../../database/schema";
import { publishEvent } from "../../events";

/**
 * Publishes `task.cost_center_changed`; the activity subscriber records it as
 * a `cost_center_changed` activity with the old and new codes in event_data,
 * the same way priority and status changes are logged.
 */
export async function publishCostCenterChanged({
  taskId,
  projectId,
  title,
  userId,
  oldCostCenterId,
  newCostCenter,
}: {
  taskId: string;
  projectId: string;
  title: string;
  userId?: string;
  oldCostCenterId: string | null;
  newCostCenter: CostCenterSummary | null;
}) {
  const oldCostCenter = await getCostCenterSummary(oldCostCenterId);

  await publishEvent("task.cost_center_changed", {
    taskId,
    projectId,
    userId,
    title,
    type: "cost_center_changed",
    oldCostCenterCode: oldCostCenter?.code ?? null,
    oldCostCenterName: oldCostCenter?.name ?? null,
    newCostCenterCode: newCostCenter?.code ?? null,
    newCostCenterName: newCostCenter?.name ?? null,
  });
}

async function updateTaskCostCenter({
  id,
  costCenterId,
  currentUserId,
}: {
  id: string;
  costCenterId: unknown;
  currentUserId: string;
}) {
  const existingTask = await db.query.taskTable.findFirst({
    where: eq(taskTable.id, id),
  });

  if (!existingTask) {
    throw new HTTPException(404, { message: "Task not found" });
  }

  // This endpoint exists to set a value, so null is never accepted here,
  // not even for a legacy task that has none yet.
  const resolvedId = await resolveCostCenterForUpdate(
    costCenterId ?? undefined,
    existingTask.costCenterId,
  );

  const [updatedTask] = await db
    .update(taskTable)
    .set({ costCenterId: resolvedId })
    .where(eq(taskTable.id, id))
    .returning();

  if (!updatedTask) {
    throw new HTTPException(500, {
      message: "Failed to update task cost center",
    });
  }

  const costCenter = await getCostCenterSummary(updatedTask.costCenterId);

  if (existingTask.costCenterId !== updatedTask.costCenterId) {
    await publishCostCenterChanged({
      taskId: updatedTask.id,
      projectId: updatedTask.projectId,
      title: updatedTask.title,
      userId: currentUserId,
      oldCostCenterId: existingTask.costCenterId,
      newCostCenter: costCenter,
    });

    await publishEvent("task.updated", {
      taskId: updatedTask.id,
      projectId: updatedTask.projectId,
      title: updatedTask.title,
      status: updatedTask.status,
      userId: currentUserId,
    });
  }

  return { ...updatedTask, costCenter };
}

export default updateTaskCostCenter;
