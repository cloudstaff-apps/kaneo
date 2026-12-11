import { client } from "@kaneo/libs";
import { HttpError } from "@/lib/http-error";

async function deleteCostCenter(id: string) {
  const response = await client["cost-centers"][":id"].$delete({
    param: { id },
  });
  if (!response.ok) throw await HttpError.fromResponse(response);
  return response.json();
}

export default deleteCostCenter;
