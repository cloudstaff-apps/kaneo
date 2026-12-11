import { client } from "@kaneo/libs";
import { HttpError } from "@/lib/http-error";

async function getAllCostCenters() {
  const response = await client["cost-centers"].all.$get();
  if (!response.ok) throw await HttpError.fromResponse(response);
  return response.json();
}

export default getAllCostCenters;
