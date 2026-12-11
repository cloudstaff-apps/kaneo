import { client } from "@kaneo/libs";
import { HttpError } from "@/lib/http-error";

export type UpdateCostCenterRequest = {
  id: string;
  code?: string;
  name?: string;
  isActive?: boolean;
};

async function updateCostCenter({ id, ...json }: UpdateCostCenterRequest) {
  const response = await client["cost-centers"][":id"].$put({
    param: { id },
    json,
  });
  if (!response.ok) throw await HttpError.fromResponse(response);
  return response.json();
}

export default updateCostCenter;
