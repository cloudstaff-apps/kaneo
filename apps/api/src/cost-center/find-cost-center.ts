import { eq } from "drizzle-orm";
import db from "../database";
import { costCenterTable } from "../database/schema";

export const costCenterSummaryColumns = {
  id: costCenterTable.id,
  code: costCenterTable.code,
  name: costCenterTable.name,
  isActive: costCenterTable.isActive,
};

export type CostCenterSummary = {
  id: string;
  code: string;
  name: string;
  isActive: boolean;
};

export async function findCostCenter(
  id: string,
): Promise<CostCenterSummary | undefined> {
  const [row] = await db
    .select(costCenterSummaryColumns)
    .from(costCenterTable)
    .where(eq(costCenterTable.id, id))
    .limit(1);
  return row;
}
