import { Hono } from "hono";
import { describeRoute, resolver, validator } from "hono-openapi";
import * as v from "valibot";
import { costCenterSchema } from "../schemas";
import { requireInstanceAdmin } from "../utils/require-instance-admin";
import {
  createCostCenter,
  deleteUnusedCostCenter,
  listActiveCostCenters,
  listAllCostCenters,
  reorderCostCenters,
  updateCostCenter,
} from "./cost-center-service";

const jsonResponse = (description: string, schema: v.GenericSchema) => ({
  200: {
    description,
    content: { "application/json": { schema: resolver(schema) } },
  },
});

const costCenter = new Hono<{
  Variables: {
    userId: string;
  };
}>()
  .get(
    "/",
    describeRoute({
      operationId: "listCostCenters",
      tags: ["Cost Centers"],
      description:
        "List active cost centers (instance-wide), ordered for display. Available to any authenticated user.",
      responses: jsonResponse("Active cost centers", v.array(costCenterSchema)),
    }),
    async (c) => c.json(await listActiveCostCenters()),
  )
  .get(
    "/all",
    describeRoute({
      operationId: "listAllCostCenters",
      tags: ["Cost Centers"],
      description:
        "List every cost center, including inactive ones, with task usage counts. Instance admins only.",
      responses: jsonResponse("All cost centers", v.array(v.any())),
    }),
    requireInstanceAdmin,
    async (c) => c.json(await listAllCostCenters()),
  )
  .post(
    "/",
    describeRoute({
      operationId: "createCostCenter",
      tags: ["Cost Centers"],
      description: "Create a cost center. Instance admins only.",
      responses: jsonResponse("Created cost center", v.any()),
    }),
    requireInstanceAdmin,
    validator("json", v.object({ code: v.string(), name: v.string() })),
    async (c) => c.json(await createCostCenter(c.req.valid("json"))),
  )
  .put(
    "/reorder",
    describeRoute({
      operationId: "reorderCostCenters",
      tags: ["Cost Centers"],
      description:
        "Set the display order of cost centers. Instance admins only.",
      responses: jsonResponse("Cost centers in their new order", v.any()),
    }),
    requireInstanceAdmin,
    validator(
      "json",
      v.object({ ids: v.pipe(v.array(v.string()), v.minLength(1)) }),
    ),
    async (c) => c.json(await reorderCostCenters(c.req.valid("json").ids)),
  )
  .put(
    "/:id",
    describeRoute({
      operationId: "updateCostCenter",
      tags: ["Cost Centers"],
      description:
        "Rename, recode, deactivate or reactivate a cost center. Instance admins only.",
      responses: jsonResponse("Updated cost center", v.any()),
    }),
    requireInstanceAdmin,
    validator("param", v.object({ id: v.string() })),
    validator(
      "json",
      v.object({
        code: v.optional(v.string()),
        name: v.optional(v.string()),
        isActive: v.optional(v.boolean()),
      }),
    ),
    async (c) =>
      c.json(
        await updateCostCenter(c.req.valid("param").id, c.req.valid("json")),
      ),
  )
  .delete(
    "/:id",
    describeRoute({
      operationId: "deleteCostCenter",
      tags: ["Cost Centers"],
      description:
        "Delete a cost center that no task uses (409 if any does; deactivate it instead). Instance admins only.",
      responses: jsonResponse("Deleted cost center", v.any()),
    }),
    requireInstanceAdmin,
    validator("param", v.object({ id: v.string() })),
    async (c) => c.json(await deleteUnusedCostCenter(c.req.valid("param").id)),
  );

export default costCenter;
