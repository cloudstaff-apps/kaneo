import { z } from "../openapi";

const code = z.string().trim().min(1).max(50);
const name = z.string().trim().min(1).max(200);

export const costCenterParam = z.object({ id: z.string() });

export const taskIdParam = z.object({ taskId: z.string() });

export const projectIdParam = z.object({ projectId: z.string() });

export const createCostCenterBody = z.object({ code, name });

export const updateCostCenterBody = z
  .object({ code, name, isActive: z.boolean() })
  .partial()
  .refine((changes) => Object.keys(changes).length > 0, "Nothing to update.");

export const reorderCostCentersBody = z.object({
  ids: z.array(z.string()).min(1).max(1000).openapi({
    description: "Every cost center id, in the order to show them.",
  }),
});

export const setTaskCostCenterBody = z.object({
  costCenterId: z.string().openapi({
    description:
      "An active cost center. A task's cost center can be changed but not removed.",
  }),
});

export const setProjectDefaultCostCenterBody = z.object({
  costCenterId: z.string().nullable().openapi({
    description:
      "Active cost center given to tasks created here without one, such as by integrations and imports. Null clears it.",
  }),
});
