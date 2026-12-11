import { client } from "@kaneo/libs";
import { HttpError } from "@/lib/http-error";

async function getActiveCostCenters() {
  const response = await client["cost-centers"].$get();
  if (!response.ok) throw await HttpError.fromResponse(response);
  return response.json();
}

export default getActiveCostCenters;
