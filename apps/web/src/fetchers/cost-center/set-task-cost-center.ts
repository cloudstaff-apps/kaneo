import { client } from "@kaneo/libs";
import { HttpError } from "@/lib/http-error";

async function setTaskCostCenter(taskId: string, costCenterId: string) {
  const response = await client["cost-centers"].task[":taskId"].$put({
    param: { taskId },
    json: { costCenterId },
  });
  if (!response.ok) throw await HttpError.fromResponse(response);
  return response.json();
}

export default setTaskCostCenter;
