import { client } from "@kaneo/libs";
import type { CostCenter, CostCenterAdminRow } from "@/types/cost-center";

async function readJson<T>(response: Response): Promise<T> {
  if (!response.ok) {
    const text = await response.text();
    let message = text;
    try {
      message = (JSON.parse(text) as { message?: string }).message ?? text;
    } catch {
      // plain-text error body
    }
    throw new Error(message || `Request failed (${response.status})`);
  }
  return (await response.json()) as T;
}

/** Active cost centers, in display order. Any signed-in user. */
export async function getActiveCostCenters() {
  return readJson<CostCenter[]>(await client["cost-centers"].$get());
}

/** Every cost center, inactive included, with usage counts. Admins only. */
export async function getAllCostCenters() {
  return readJson<CostCenterAdminRow[]>(
    await client["cost-centers"].all.$get(),
  );
}

export async function createCostCenter(input: { code: string; name: string }) {
  return readJson<CostCenter>(
    await client["cost-centers"].$post({ json: input }),
  );
}

export async function updateCostCenter(
  id: string,
  input: { code?: string; name?: string; isActive?: boolean },
) {
  return readJson<CostCenter>(
    await client["cost-centers"][":id"].$put({ param: { id }, json: input }),
  );
}

export async function reorderCostCenters(ids: string[]) {
  return readJson<CostCenterAdminRow[]>(
    await client["cost-centers"].reorder.$put({ json: { ids } }),
  );
}

export async function deleteCostCenter(id: string) {
  return readJson<CostCenter>(
    await client["cost-centers"][":id"].$delete({ param: { id } }),
  );
}

export async function updateTaskCostCenter(
  taskId: string,
  costCenterId: string,
) {
  return readJson<{ id: string; costCenterId: string | null }>(
    await client.task["cost-center"][":id"].$put({
      param: { id: taskId },
      json: { costCenterId },
    }),
  );
}
