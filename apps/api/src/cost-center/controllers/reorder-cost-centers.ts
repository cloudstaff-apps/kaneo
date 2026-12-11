import { eq, inArray } from "drizzle-orm";
import { HTTPException } from "hono/http-exception";
import type { AdminAuditRequest } from "../../admin/audit/admin-audit-request";
import recordAdminAction from "../../admin/audit/record-admin-action";
import db from "../../database";
import { costCenterTable } from "../../database/schema";
import listAllCostCenters from "./list-all-cost-centers";

async function reorderCostCenters(ids: string[], audit: AdminAuditRequest) {
  if (new Set(ids).size !== ids.length) {
    throw new HTTPException(400, {
      message: "Each cost center may appear only once in the order.",
    });
  }
  const found = await db
    .select({ id: costCenterTable.id })
    .from(costCenterTable)
    .where(inArray(costCenterTable.id, ids));
  if (found.length !== ids.length) {
    throw new HTTPException(400, {
      message: "The order contains unknown cost center ids.",
    });
  }

  await db.transaction(async (tx) => {
    for (const [index, id] of ids.entries()) {
      await tx
        .update(costCenterTable)
        .set({ sortOrder: (index + 1) * 10 })
        .where(eq(costCenterTable.id, id));
    }
    await recordAdminAction(
      {
        ...audit,
        action: "cost_center.reordered",
        targetType: "cost_center",
        metadata: { order: ids },
      },
      tx,
    );
  });

  return listAllCostCenters();
}

export default reorderCostCenters;
