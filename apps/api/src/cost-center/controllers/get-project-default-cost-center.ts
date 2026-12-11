import { eq } from "drizzle-orm";
import { HTTPException } from "hono/http-exception";
import db from "../../database";
import { costCenterTable, projectTable } from "../../database/schema";
import { costCenterSummaryColumns } from "../find-cost-center";

async function getProjectDefaultCostCenter(projectId: string) {
  const [row] = await db
    .select({
      projectId: projectTable.id,
      costCenter: costCenterSummaryColumns,
    })
    .from(projectTable)
    .leftJoin(
      costCenterTable,
      eq(costCenterTable.id, projectTable.defaultCostCenterId),
    )
    .where(eq(projectTable.id, projectId))
    .limit(1);
  if (!row) {
    throw new HTTPException(404, { message: "Project not found" });
  }
  return { projectId, costCenter: row.costCenter };
}

export default getProjectDefaultCostCenter;
