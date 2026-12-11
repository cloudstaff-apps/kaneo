import type { client } from "@kaneo/libs";
import type { InferResponseType } from "hono/client";

export type CostCenter = InferResponseType<
  (typeof client)["cost-centers"]["$get"],
  200
>[number];

export type CostCenterWithUsage = InferResponseType<
  (typeof client)["cost-centers"]["all"]["$get"],
  200
>[number];
