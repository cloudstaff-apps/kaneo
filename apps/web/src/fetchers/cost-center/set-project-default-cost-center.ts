import { client } from "@kaneo/libs";
import { HttpError } from "@/lib/http-error";

async function setProjectDefaultCostCenter(
  projectId: string,
  costCenterId: string | null,
) {
  const response = await client["cost-centers"].project[":projectId"].$put({
    param: { projectId },
    json: { costCenterId },
  });
  if (!response.ok) throw await HttpError.fromResponse(response);
  return response.json();
}

export default setProjectDefaultCostCenter;
