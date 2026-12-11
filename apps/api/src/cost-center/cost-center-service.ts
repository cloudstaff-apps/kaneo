import { and, asc, count, eq, inArray, max, ne } from "drizzle-orm";
import { HTTPException } from "hono/http-exception";
import db from "../database";
import { costCenterTable, taskTable } from "../database/schema";

export type CostCenterSummary = {
  id: string;
  code: string;
  name: string;
  isActive: boolean;
};

export const COST_CENTER_REQUIRED_MESSAGE =
  "Cost Center is required: choose one active cost center (costCenterId).";
export const COST_CENTER_SINGLE_MESSAGE =
  "Cost Center accepts exactly one value: send costCenterId as a single id string, not a list.";

const costCenterSummaryColumns = {
  id: costCenterTable.id,
  code: costCenterTable.code,
  name: costCenterTable.name,
  isActive: costCenterTable.isActive,
};

function badRequest(message: string): never {
  throw new HTTPException(400, { message });
}

export async function listActiveCostCenters() {
  return db
    .select(costCenterSummaryColumns)
    .from(costCenterTable)
    .where(eq(costCenterTable.isActive, true))
    .orderBy(asc(costCenterTable.sortOrder), asc(costCenterTable.code));
}

export async function listAllCostCenters() {
  const rows = await db
    .select({
      ...costCenterSummaryColumns,
      sortOrder: costCenterTable.sortOrder,
      createdAt: costCenterTable.createdAt,
      updatedAt: costCenterTable.updatedAt,
      taskCount: count(taskTable.id),
    })
    .from(costCenterTable)
    .leftJoin(taskTable, eq(taskTable.costCenterId, costCenterTable.id))
    .groupBy(costCenterTable.id)
    .orderBy(asc(costCenterTable.sortOrder), asc(costCenterTable.code));

  return rows.map((row) => ({ ...row, taskCount: Number(row.taskCount) }));
}

async function findCostCenter(id: string) {
  const [row] = await db
    .select(costCenterSummaryColumns)
    .from(costCenterTable)
    .where(eq(costCenterTable.id, id))
    .limit(1);
  return row;
}

function normalizeId(value: unknown): string {
  if (Array.isArray(value)) {
    badRequest(COST_CENTER_SINGLE_MESSAGE);
  }
  if (value === undefined || value === null) {
    badRequest(COST_CENTER_REQUIRED_MESSAGE);
  }
  if (typeof value !== "string") {
    badRequest(COST_CENTER_SINGLE_MESSAGE);
  }
  const trimmed = value.trim();
  if (!trimmed) {
    badRequest(COST_CENTER_REQUIRED_MESSAGE);
  }
  return trimmed;
}

async function requireActiveCostCenter(id: string) {
  const costCenter = await findCostCenter(id);
  if (!costCenter) {
    badRequest(`Cost Center "${id}" does not exist.`);
  }
  if (!costCenter.isActive) {
    badRequest(
      `Cost Center ${costCenter.code} is inactive and can no longer be chosen.`,
    );
  }
  return costCenter;
}

/**
 * Validates the cost center for a newly created task: a single id of an
 * existing, active cost center.
 */
export async function resolveCostCenterForCreate(
  value: unknown,
): Promise<CostCenterSummary> {
  return requireActiveCostCenter(normalizeId(value));
}

/**
 * Validates the cost center sent with a task update.
 *
 * - The task's current value is always accepted unchanged, even if that cost
 *   center has since been deactivated (the task keeps showing it).
 * - `null` is accepted only for a legacy task that has never had one, so
 *   board moves of old tasks keep working; it can never clear a set value.
 * - Any other value must be a single id of an existing, active cost center.
 */
export async function resolveCostCenterForUpdate(
  value: unknown,
  currentCostCenterId: string | null,
): Promise<string | null> {
  if (value === null && currentCostCenterId === null) {
    return null;
  }
  if (value === null || value === undefined) {
    badRequest(
      currentCostCenterId
        ? "Cost Center cannot be cleared: choose another active cost center instead."
        : COST_CENTER_REQUIRED_MESSAGE,
    );
  }
  const id = normalizeId(value);
  if (id === currentCostCenterId) {
    return id;
  }
  return (await requireActiveCostCenter(id)).id;
}

export async function getCostCenterSummary(id: string | null) {
  return id ? ((await findCostCenter(id)) ?? null) : null;
}

function cleanText(value: string, field: string, maxLength: number) {
  const trimmed = value.trim();
  if (!trimmed) {
    badRequest(`${field} is required.`);
  }
  if (trimmed.length > maxLength) {
    badRequest(`${field} must be at most ${maxLength} characters.`);
  }
  return trimmed;
}

async function assertCodeAvailable(code: string, exceptId?: string) {
  const [existing] = await db
    .select({ id: costCenterTable.id })
    .from(costCenterTable)
    .where(
      exceptId
        ? and(eq(costCenterTable.code, code), ne(costCenterTable.id, exceptId))
        : eq(costCenterTable.code, code),
    )
    .limit(1);
  if (existing) {
    throw new HTTPException(409, {
      message: `A cost center with code ${code} already exists.`,
    });
  }
}

export async function createCostCenter(input: { code: string; name: string }) {
  const code = cleanText(input.code, "Code", 50);
  const name = cleanText(input.name, "Name", 200);
  await assertCodeAvailable(code);

  const [{ maxSort } = { maxSort: 0 }] = await db
    .select({ maxSort: max(costCenterTable.sortOrder) })
    .from(costCenterTable);

  const [created] = await db
    .insert(costCenterTable)
    .values({ code, name, sortOrder: (maxSort ?? 0) + 10 })
    .returning();
  return created;
}

export async function updateCostCenter(
  id: string,
  input: { code?: string; name?: string; isActive?: boolean },
) {
  const existing = await findCostCenter(id);
  if (!existing) {
    throw new HTTPException(404, { message: "Cost center not found" });
  }

  const changes: Partial<typeof costCenterTable.$inferInsert> = {};
  if (input.code !== undefined) {
    changes.code = cleanText(input.code, "Code", 50);
    await assertCodeAvailable(changes.code, id);
  }
  if (input.name !== undefined) {
    changes.name = cleanText(input.name, "Name", 200);
  }
  if (input.isActive !== undefined) {
    changes.isActive = input.isActive;
  }
  if (Object.keys(changes).length === 0) {
    badRequest("Nothing to update.");
  }

  const [updated] = await db
    .update(costCenterTable)
    .set(changes)
    .where(eq(costCenterTable.id, id))
    .returning();
  return updated;
}

export async function reorderCostCenters(ids: string[]) {
  if (new Set(ids).size !== ids.length) {
    badRequest("Each cost center may appear only once in the order.");
  }
  const found = await db
    .select({ id: costCenterTable.id })
    .from(costCenterTable)
    .where(inArray(costCenterTable.id, ids));
  if (found.length !== ids.length) {
    badRequest("The order contains unknown cost center ids.");
  }

  await db.transaction(async (tx) => {
    for (const [index, id] of ids.entries()) {
      await tx
        .update(costCenterTable)
        .set({ sortOrder: (index + 1) * 10 })
        .where(eq(costCenterTable.id, id));
    }
  });

  return listAllCostCenters();
}

/**
 * Hard-deletes a cost center only if no task has ever been given it; one in
 * use must be deactivated instead (the FK is ON DELETE RESTRICT as a backstop).
 */
export async function deleteUnusedCostCenter(id: string) {
  const existing = await findCostCenter(id);
  if (!existing) {
    throw new HTTPException(404, { message: "Cost center not found" });
  }
  const [{ used } = { used: 0 }] = await db
    .select({ used: count() })
    .from(taskTable)
    .where(eq(taskTable.costCenterId, id));
  if (Number(used) > 0) {
    throw new HTTPException(409, {
      message: `Cost center ${existing.code} is used by ${used} task(s); deactivate it instead.`,
    });
  }
  await db.delete(costCenterTable).where(eq(costCenterTable.id, id));
  return existing;
}
