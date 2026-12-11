import { HTTPException } from "hono/http-exception";
import { type CostCenterSummary, findCostCenter } from "./find-cost-center";

/** A cost center being newly given to a task must exist and be active. */
export async function requireActiveCostCenter(
  id: string,
): Promise<CostCenterSummary> {
  const costCenter = await findCostCenter(id);
  if (!costCenter) {
    throw new HTTPException(400, {
      message: `Cost center "${id}" does not exist.`,
    });
  }
  if (!costCenter.isActive) {
    throw new HTTPException(400, {
      message: `Cost center ${costCenter.code} is inactive and can no longer be chosen.`,
    });
  }
  return costCenter;
}
