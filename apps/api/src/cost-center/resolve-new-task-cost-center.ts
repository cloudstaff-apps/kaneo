import { and, eq } from "drizzle-orm";
import { HTTPException } from "hono/http-exception";
import db from "../database";
import { costCenterTable, projectTable } from "../database/schema";
import { requireActiveCostCenter } from "./require-active-cost-center";

/**
 * The cost center for a task created through the API: the one the caller
 * chose, else the project's default. Required only once an admin has added an
 * active cost center, so the instance keeps working until the list exists.
 */
export async function resolveNewTaskCostCenter(
  projectId: string,
  costCenterId: string | undefined,
): Promise<string | null> {
  if (costCenterId) {
    return (await requireActiveCostCenter(costCenterId)).id;
  }
  const [projectDefault] = await db
    .select({ id: costCenterTable.id })
    .from(projectTable)
    .innerJoin(
      costCenterTable,
      and(
        eq(costCenterTable.id, projectTable.defaultCostCenterId),
        eq(costCenterTable.isActive, true),
      ),
    )
    .where(eq(projectTable.id, projectId))
    .limit(1);
  if (projectDefault) return projectDefault.id;

  const [anyActive] = await db
    .select({ id: costCenterTable.id })
    .from(costCenterTable)
    .where(eq(costCenterTable.isActive, true))
    .limit(1);
  if (!anyActive) return null;

  throw new HTTPException(400, {
    message:
      "Cost center is required: choose one (costCenterId), or set a default cost center for this project.",
  });
}
