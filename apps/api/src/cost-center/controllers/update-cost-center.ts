import { eq } from "drizzle-orm";
import { HTTPException } from "hono/http-exception";
import type { AdminAuditRequest } from "../../admin/audit/admin-audit-request";
import recordAdminAction from "../../admin/audit/record-admin-action";
import db from "../../database";
import { costCenterTable } from "../../database/schema";
import { assertCodeAvailable } from "../assert-code-available";
import { findCostCenter } from "../find-cost-center";

async function updateCostCenter(
  id: string,
  changes: { code?: string; name?: string; isActive?: boolean },
  audit: AdminAuditRequest,
) {
  const existing = await findCostCenter(id);
  if (!existing) {
    throw new HTTPException(404, { message: "Cost center not found" });
  }
  if (changes.code !== undefined) {
    await assertCodeAvailable(changes.code, id);
  }

  return db.transaction(async (tx) => {
    const [updated] = await tx
      .update(costCenterTable)
      .set(changes)
      .where(eq(costCenterTable.id, id))
      .returning();
    if (!updated) {
      throw new HTTPException(404, { message: "Cost center not found" });
    }
    await recordAdminAction(
      {
        ...audit,
        action: "cost_center.updated",
        targetType: "cost_center",
        targetId: id,
        targetLabel: `${updated.code} ${updated.name}`,
        metadata: { before: existing, changes },
      },
      tx,
    );
    return updated;
  });
}

export default updateCostCenter;
