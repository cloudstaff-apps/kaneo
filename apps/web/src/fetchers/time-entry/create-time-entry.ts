import { client } from "@kaneo/libs";
import type { InferRequestType } from "hono/client";

export type CreateTimeEntryRequest = InferRequestType<
  (typeof client)["time-entry"]["$post"]
>["json"];

async function createTimeEntry({
  taskId,
  description,
  startTime,
  endTime,
}: CreateTimeEntryRequest) {
  const response = await client["time-entry"].$post({
    json: {
      taskId,
      description,
      startTime,
      // Omitting endTime starts an open-ended entry the API treats as still
      // running, so it has to be forwarded for a closed manual log.
      endTime,
    },
  });

  if (!response.ok) {
    const error = await response.text();
    throw new Error(error);
  }

  const data = await response.json();
  return data;
}

export default createTimeEntry;
