import { client } from "@kaneo/libs";
import { HttpError } from "@/lib/http-error";

async function createCostCenter(json: { code: string; name: string }) {
  const response = await client["cost-centers"].$post({ json });
  if (!response.ok) throw await HttpError.fromResponse(response);
  return response.json();
}

export default createCostCenter;
