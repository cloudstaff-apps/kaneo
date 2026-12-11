import { eq } from "drizzle-orm";
import { HTTPException } from "hono/http-exception";
import db from "../../database";
import { projectTable } from "../../database/schema";
import { requireActiveCostCenter } from "../require-active-cost-center";

/** `null` clears the default; new automated tasks then get no cost center. */
async function setProjectDefaultCostCenter(
  projectId: string,
  costCenterId: string | null,
) {
  const costCenter = costCenterId
    ? await requireActiveCostCenter(costCenterId)
    : null;
  const [updated] = await db
    .update(projectTable)
    .set({ defaultCostCenterId: costCenterId })
    .where(eq(projectTable.id, projectId))
    .returning({ id: projectTable.id });
  if (!updated) {
    throw new HTTPException(404, { message: "Project not found" });
  }
  return { projectId, costCenter };
}

export default setProjectDefaultCostCenter;
