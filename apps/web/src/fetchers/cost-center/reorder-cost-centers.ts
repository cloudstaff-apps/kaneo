import { client } from "@kaneo/libs";
import { HttpError } from "@/lib/http-error";

async function reorderCostCenters(ids: string[]) {
  const response = await client["cost-centers"].order.$put({ json: { ids } });
  if (!response.ok) throw await HttpError.fromResponse(response);
  return response.json();
}

export default reorderCostCenters;
