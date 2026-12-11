import { asc, count, eq } from "drizzle-orm";
import db from "../../database";
import { costCenterTable, taskTable } from "../../database/schema";
import { costCenterSummaryColumns } from "../find-cost-center";

/** Every cost center, active or not, with how many tasks use it. */
async function listAllCostCenters() {
  const rows = await db
    .select({
      ...costCenterSummaryColumns,
      sortOrder: costCenterTable.sortOrder,
      taskCount: count(taskTable.id),
    })
    .from(costCenterTable)
    .leftJoin(taskTable, eq(taskTable.costCenterId, costCenterTable.id))
    .groupBy(costCenterTable.id)
    .orderBy(asc(costCenterTable.sortOrder), asc(costCenterTable.code));
  return rows.map((row) => ({ ...row, taskCount: Number(row.taskCount) }));
}

export default listAllCostCenters;
