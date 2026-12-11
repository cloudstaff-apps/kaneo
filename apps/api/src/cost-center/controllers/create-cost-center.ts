import { max } from "drizzle-orm";
import { HTTPException } from "hono/http-exception";
import type { AdminAuditRequest } from "../../admin/audit/admin-audit-request";
import recordAdminAction from "../../admin/audit/record-admin-action";
import db from "../../database";
import { costCenterTable } from "../../database/schema";
import { assertCodeAvailable } from "../assert-code-available";

async function createCostCenter(
  input: { code: string; name: string },
  audit: AdminAuditRequest,
) {
  await assertCodeAvailable(input.code);

  return db.transaction(async (tx) => {
    const [{ maxSort } = { maxSort: 0 }] = await tx
      .select({ maxSort: max(costCenterTable.sortOrder) })
      .from(costCenterTable);
    const [created] = await tx
      .insert(costCenterTable)
      .values({ ...input, sortOrder: (maxSort ?? 0) + 10 })
      .returning();
    if (!created) {
      throw new HTTPException(500, { message: "Failed to create cost center" });
    }
    await recordAdminAction(
      {
        ...audit,
        action: "cost_center.created",
        targetType: "cost_center",
        targetId: created.id,
        targetLabel: `${created.code} ${created.name}`,
      },
      tx,
    );
    return created;
  });
}

export default createCostCenter;
