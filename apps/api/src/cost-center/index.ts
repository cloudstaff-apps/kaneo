import { adminAuditRequest } from "../admin/audit/admin-audit-request";
import { requireInstancePermission } from "../admin/roles/require-instance-permission";
import {
  apiRouter,
  type BaseVariables,
  createRoute,
  errorResponse,
  jsonResponse,
} from "../openapi";
import { requireUserSession } from "../utils/require-user-session";
import { requireWorkspacePermission } from "../utils/require-workspace-permission";
import { workspaceAccess } from "../utils/workspace-access-middleware";
import createCostCenter from "./controllers/create-cost-center";
import deleteCostCenter from "./controllers/delete-cost-center";
import getProjectDefaultCostCenter from "./controllers/get-project-default-cost-center";
import listActiveCostCenters from "./controllers/list-active-cost-centers";
import listAllCostCenters from "./controllers/list-all-cost-centers";
import reorderCostCenters from "./controllers/reorder-cost-centers";
import setProjectDefaultCostCenter from "./controllers/set-project-default-cost-center";
import setTaskCostCenter from "./controllers/set-task-cost-center";
import updateCostCenter from "./controllers/update-cost-center";
import {
  costCenterAdminListSchema,
  costCenterListSchema,
  costCenterSchema,
  projectDefaultCostCenterSchema,
  taskCostCenterSchema,
} from "./response";
import {
  costCenterParam,
  createCostCenterBody,
  projectIdParam,
  reorderCostCentersBody,
  setProjectDefaultCostCenterBody,
  setTaskCostCenterBody,
  taskIdParam,
  updateCostCenterBody,
} from "./schema";

const tags = ["Cost Centers"];

const listRoute = createRoute({
  method: "get",
  operationId: "listCostCenters",
  path: "/",
  tags,
  summary: "List active cost centers",
  description:
    "The cost centers any signed-in user can give a task, in display order.",
  responses: {
    200: jsonResponse("Active cost centers", costCenterListSchema),
  },
});

const listAllRoute = createRoute({
  method: "get",
  operationId: "listAllCostCenters",
  path: "/all",
  tags,
  summary: "List all cost centers",
  description:
    "Every cost center, including inactive ones, with how many tasks use it. Requires the instance:settings permission.",
  middleware: [
    requireUserSession,
    // Cost centers are instance configuration, so managing them reuses the
    // instance settings permission that custom roles can already be granted.
    requireInstancePermission("instance:settings"),
  ] as const,
  responses: {
    200: jsonResponse("All cost centers", costCenterAdminListSchema),
    403: errorResponse("Missing instance:settings permission"),
  },
});

const createCostCenterRoute = createRoute({
  method: "post",
  operationId: "createCostCenter",
  path: "/",
  tags,
  summary: "Create a cost center",
  middleware: [
    requireUserSession,
    // Cost centers are instance configuration, so managing them reuses the
    // instance settings permission that custom roles can already be granted.
    requireInstancePermission("instance:settings"),
  ] as const,
  request: {
    body: { content: { "application/json": { schema: createCostCenterBody } } },
  },
  responses: {
    200: jsonResponse("The new cost center", costCenterSchema),
    403: errorResponse("Missing instance:settings permission"),
    409: errorResponse("The code is already used"),
  },
});

const updateCostCenterRoute = createRoute({
  method: "put",
  operationId: "updateCostCenter",
  path: "/{id}",
  tags,
  summary: "Update a cost center",
  description:
    "Rename it, change its code, or set isActive to false to stop it being chosen. Tasks that already use an inactive cost center keep it.",
  middleware: [
    requireUserSession,
    // Cost centers are instance configuration, so managing them reuses the
    // instance settings permission that custom roles can already be granted.
    requireInstancePermission("instance:settings"),
  ] as const,
  request: {
    params: costCenterParam,
    body: { content: { "application/json": { schema: updateCostCenterBody } } },
  },
  responses: {
    200: jsonResponse("The updated cost center", costCenterSchema),
    403: errorResponse("Missing instance:settings permission"),
    404: errorResponse("Cost center not found"),
    409: errorResponse("The code is already used"),
  },
});

const reorderRoute = createRoute({
  method: "put",
  operationId: "reorderCostCenters",
  path: "/order",
  tags,
  summary: "Reorder cost centers",
  middleware: [
    requireUserSession,
    // Cost centers are instance configuration, so managing them reuses the
    // instance settings permission that custom roles can already be granted.
    requireInstancePermission("instance:settings"),
  ] as const,
  request: {
    body: {
      content: { "application/json": { schema: reorderCostCentersBody } },
    },
  },
  responses: {
    200: jsonResponse("All cost centers, reordered", costCenterAdminListSchema),
    400: errorResponse("Duplicate or unknown ids"),
    403: errorResponse("Missing instance:settings permission"),
  },
});

const deleteCostCenterRoute = createRoute({
  method: "delete",
  operationId: "deleteCostCenter",
  path: "/{id}",
  tags,
  summary: "Delete an unused cost center",
  middleware: [
    requireUserSession,
    // Cost centers are instance configuration, so managing them reuses the
    // instance settings permission that custom roles can already be granted.
    requireInstancePermission("instance:settings"),
  ] as const,
  request: { params: costCenterParam },
  responses: {
    200: jsonResponse("The deleted cost center", costCenterSchema),
    403: errorResponse("Missing instance:settings permission"),
    404: errorResponse("Cost center not found"),
    409: errorResponse("Tasks use it; deactivate it instead"),
  },
});

const setTaskCostCenterRoute = createRoute({
  method: "put",
  operationId: "setTaskCostCenter",
  path: "/task/{taskId}",
  tags,
  summary: "Set a task's cost center",
  middleware: [
    workspaceAccess.fromTaskId(),
    requireWorkspacePermission({ task: ["update"] }),
  ] as const,
  request: {
    params: taskIdParam,
    body: {
      content: { "application/json": { schema: setTaskCostCenterBody } },
    },
  },
  responses: {
    200: jsonResponse("The task's cost center", taskCostCenterSchema),
    400: errorResponse("Unknown or inactive cost center"),
    403: errorResponse("Missing task:update permission"),
    404: errorResponse("Task not found"),
  },
});

const getProjectDefaultRoute = createRoute({
  method: "get",
  operationId: "getProjectDefaultCostCenter",
  path: "/project/{projectId}",
  tags,
  summary: "Get a project's default cost center",
  middleware: [
    workspaceAccess.fromProject("projectId"),
    requireWorkspacePermission({ project: ["read"] }),
  ] as const,
  request: { params: projectIdParam },
  responses: {
    200: jsonResponse("The project's default", projectDefaultCostCenterSchema),
    403: errorResponse("Missing project:read permission"),
    404: errorResponse("Project not found"),
  },
});

const setProjectDefaultRoute = createRoute({
  method: "put",
  operationId: "setProjectDefaultCostCenter",
  path: "/project/{projectId}",
  tags,
  summary: "Set a project's default cost center",
  description:
    "Given to tasks created in the project without a cost center, such as by integrations, imports and API clients.",
  middleware: [
    workspaceAccess.fromProject("projectId"),
    requireWorkspacePermission({ project: ["update"] }),
  ] as const,
  request: {
    params: projectIdParam,
    body: {
      content: {
        "application/json": { schema: setProjectDefaultCostCenterBody },
      },
    },
  },
  responses: {
    200: jsonResponse("The project's default", projectDefaultCostCenterSchema),
    400: errorResponse("Unknown or inactive cost center"),
    403: errorResponse("Missing project:update permission"),
    404: errorResponse("Project not found"),
  },
});

const costCenter = apiRouter<BaseVariables & { workspaceId: string }>()
  .openapi(listRoute, async (c) => c.json(await listActiveCostCenters(), 200))
  .openapi(listAllRoute, async (c) => c.json(await listAllCostCenters(), 200))
  .openapi(createCostCenterRoute, async (c) =>
    c.json(
      await createCostCenter(c.req.valid("json"), adminAuditRequest(c)),
      200,
    ),
  )
  .openapi(reorderRoute, async (c) =>
    c.json(
      await reorderCostCenters(c.req.valid("json").ids, adminAuditRequest(c)),
      200,
    ),
  )
  .openapi(updateCostCenterRoute, async (c) => {
    const { id } = c.req.valid("param");
    return c.json(
      await updateCostCenter(id, c.req.valid("json"), adminAuditRequest(c)),
      200,
    );
  })
  .openapi(deleteCostCenterRoute, async (c) => {
    const { id } = c.req.valid("param");
    return c.json(await deleteCostCenter(id, adminAuditRequest(c)), 200);
  })
  .openapi(setTaskCostCenterRoute, async (c) => {
    const { taskId } = c.req.valid("param");
    const { costCenterId } = c.req.valid("json");
    return c.json(
      await setTaskCostCenter(taskId, costCenterId, c.get("userId")),
      200,
    );
  })
  .openapi(getProjectDefaultRoute, async (c) => {
    const { projectId } = c.req.valid("param");
    return c.json(await getProjectDefaultCostCenter(projectId), 200);
  })
  .openapi(setProjectDefaultRoute, async (c) => {
    const { projectId } = c.req.valid("param");
    const { costCenterId } = c.req.valid("json");
    return c.json(
      await setProjectDefaultCostCenter(projectId, costCenterId),
      200,
    );
  });

export default costCenter;
