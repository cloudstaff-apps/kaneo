import { asc, eq } from "drizzle-orm";
import db from "../../database";
import { costCenterTable } from "../../database/schema";
import { costCenterSummaryColumns } from "../find-cost-center";

/** The cost centers anyone can pick, in the admin-defined order. */
async function listActiveCostCenters() {
  return db
    .select(costCenterSummaryColumns)
    .from(costCenterTable)
    .where(eq(costCenterTable.isActive, true))
    .orderBy(asc(costCenterTable.sortOrder), asc(costCenterTable.code));
}

export default listActiveCostCenters;
