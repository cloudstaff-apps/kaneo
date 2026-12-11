import { count, eq } from "drizzle-orm";
import { HTTPException } from "hono/http-exception";
import type { AdminAuditRequest } from "../../admin/audit/admin-audit-request";
import recordAdminAction from "../../admin/audit/record-admin-action";
import db from "../../database";
import { costCenterTable, taskTable } from "../../database/schema";
import { findCostCenter } from "../find-cost-center";

/**
 * Deletes a cost center that no task has ever been given. One in use must be
 * deactivated instead; the task FK restricts the delete as a backstop.
 */
async function deleteCostCenter(id: string, audit: AdminAuditRequest) {
  const existing = await findCostCenter(id);
  if (!existing) {
    throw new HTTPException(404, { message: "Cost center not found" });
  }
  const [{ used } = { used: 0 }] = await db
    .select({ used: count() })
    .from(taskTable)
    .where(eq(taskTable.costCenterId, id));
  if (Number(used) > 0) {
    throw new HTTPException(409, {
      message: `Cost center ${existing.code} is used by ${used} task(s); deactivate it instead.`,
    });
  }

  await db.transaction(async (tx) => {
    await tx.delete(costCenterTable).where(eq(costCenterTable.id, id));
    await recordAdminAction(
      {
        ...audit,
        action: "cost_center.deleted",
        targetType: "cost_center",
        targetId: id,
        targetLabel: `${existing.code} ${existing.name}`,
      },
      tx,
    );
  });
  return existing;
}

export default deleteCostCenter;
