import { z } from "../openapi";

export const costCenterSchema = z
  .object({
    id: z.string(),
    code: z.string(),
    name: z.string(),
    isActive: z.boolean(),
  })
  .openapi("CostCenter");

export const costCenterListSchema = z.array(costCenterSchema);

export const costCenterAdminListSchema = z.array(
  costCenterSchema
    .extend({
      sortOrder: z.number().int(),
      taskCount: z.number().int().openapi({
        description: "Tasks using it. Only unused cost centers can be deleted.",
      }),
    })
    .openapi("CostCenterWithUsage"),
);

export const taskCostCenterSchema = z
  .object({ taskId: z.string(), costCenter: costCenterSchema })
  .openapi("TaskCostCenter");

export const projectDefaultCostCenterSchema = z
  .object({ projectId: z.string(), costCenter: costCenterSchema.nullable() })
  .openapi("ProjectDefaultCostCenter");
