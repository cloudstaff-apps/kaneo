import { randomUUID } from "node:crypto";
import { eq } from "drizzle-orm";
import { beforeEach, describe, expect, it } from "vite-plus/test";
import db, { schema } from "../../apps/api/src/database";
import { createApp } from "../../apps/api/src/index";
import { createInstanceAdmin } from "./helpers/admin/create-instance-admin";
import { readAuditLog } from "./helpers/admin/read-audit-log";
import { mockAuthenticatedSession } from "./helpers/auth";
import { resetTestDatabase } from "./helpers/database";
import {
  createProjectFixture,
  createWorkspaceMember,
} from "./helpers/fixtures";

beforeEach(resetTestDatabase);

type App = ReturnType<typeof createApp>["app"];

function send(app: App, path: string, method: string, body?: unknown) {
  return app.request(`/api${path}`, {
    method,
    headers: { "Content-Type": "application/json" },
    body: body === undefined ? undefined : JSON.stringify(body),
  });
}

async function insertCostCenter(code: string, isActive = true) {
  const [row] = await db
    .insert(schema.costCenterTable)
    .values({ code, name: `${code} name`, isActive })
    .returning();
  return row;
}

async function ownerWithProject() {
  const member = await createWorkspaceMember({ role: "owner" });
  const { project } = await createProjectFixture({
    workspaceId: member.workspace.id,
  });
  return { ...member, project };
}

const newTask = (extra: Record<string, unknown> = {}) => ({
  title: "Task",
  description: "",
  priority: "low",
  status: "to-do",
  ...extra,
});

async function taskCostCenterId(taskId: string) {
  const [row] = await db
    .select({ costCenterId: schema.taskTable.costCenterId })
    .from(schema.taskTable)
    .where(eq(schema.taskTable.id, taskId));
  return row?.costCenterId;
}

describe("cost center administration", () => {
  it("lets an instance admin create, edit, reorder and delete, and audits it", async () => {
    mockAuthenticatedSession(await createInstanceAdmin());
    const { app } = createApp();

    const created = await send(app, "/cost-centers", "POST", {
      code: " CC-1 ",
      name: "Operations",
    });
    expect(created.status).toBe(200);
    const first = await created.json();
    expect(first).toMatchObject({ code: "CC-1", isActive: true });

    const duplicate = await send(app, "/cost-centers", "POST", {
      code: "CC-1",
      name: "Again",
    });
    expect(duplicate.status).toBe(409);

    const second = await (
      await send(app, "/cost-centers", "POST", { code: "CC-2", name: "Sales" })
    ).json();

    const reordered = await send(app, "/cost-centers/order", "PUT", {
      ids: [second.id, first.id],
    });
    expect(
      (await reordered.json()).map((c: { code: string }) => c.code),
    ).toEqual(["CC-2", "CC-1"]);

    const deactivated = await send(app, `/cost-centers/${first.id}`, "PUT", {
      isActive: false,
    });
    expect(await deactivated.json()).toMatchObject({ isActive: false });
    const active = await (await send(app, "/cost-centers", "GET")).json();
    expect(active.map((c: { code: string }) => c.code)).toEqual(["CC-2"]);

    expect(
      (await send(app, `/cost-centers/${second.id}`, "DELETE")).status,
    ).toBe(200);
    expect((await readAuditLog()).map((entry) => entry.action)).toEqual([
      "cost_center.created",
      "cost_center.created",
      "cost_center.deleted",
      "cost_center.reordered",
      "cost_center.updated",
    ]);
  });

  it("refuses management to users without the instance settings permission", async () => {
    const { user } = await createWorkspaceMember({ role: "owner" });
    mockAuthenticatedSession(user);
    const { app } = createApp();
    const costCenter = await insertCostCenter("CC-1");

    expect((await send(app, "/cost-centers", "GET")).status).toBe(200);
    expect((await send(app, "/cost-centers/all", "GET")).status).toBe(403);
    expect(
      (await send(app, "/cost-centers", "POST", { code: "X", name: "X" }))
        .status,
    ).toBe(403);
    expect(
      (await send(app, `/cost-centers/${costCenter.id}`, "DELETE")).status,
    ).toBe(403);
  });

  it("will not delete a cost center that a task uses", async () => {
    mockAuthenticatedSession(await createInstanceAdmin());
    const { app } = createApp();
    const { project } = await ownerWithProject();
    const costCenter = await insertCostCenter("CC-1");
    await db.insert(schema.taskTable).values({
      projectId: project.id,
      title: "Uses it",
      status: "to-do",
      number: 1,
      costCenterId: costCenter.id,
    });

    const response = await send(
      app,
      `/cost-centers/${costCenter.id}`,
      "DELETE",
    );
    expect(response.status).toBe(409);
  });
});

describe("cost center on task creation", () => {
  it("is not required until an active cost center exists", async () => {
    const { user, project } = await ownerWithProject();
    mockAuthenticatedSession(user);
    const { app } = createApp();

    const response = await send(app, `/task/${project.id}`, "POST", newTask());
    expect(response.status).toBe(200);
    const { id } = await response.json();
    expect(await taskCostCenterId(id)).toBeNull();

    // A missing cost center must read as null, not an object of nulls.
    const details = await (await send(app, `/task/${id}`, "GET")).json();
    expect(details.costCenter).toBeNull();
  });

  it("is required once cost centers exist and the project has no default", async () => {
    const { user, project } = await ownerWithProject();
    mockAuthenticatedSession(user);
    const { app } = createApp();
    const costCenter = await insertCostCenter("CC-1");

    const missing = await send(app, `/task/${project.id}`, "POST", newTask());
    expect(missing.status).toBe(400);

    const chosen = await send(
      app,
      `/task/${project.id}`,
      "POST",
      newTask({ costCenterId: costCenter.id }),
    );
    expect(chosen.status).toBe(200);
    expect(await taskCostCenterId((await chosen.json()).id)).toBe(
      costCenter.id,
    );
  });

  it("rejects an inactive or unknown cost center", async () => {
    const { user, project } = await ownerWithProject();
    mockAuthenticatedSession(user);
    const { app } = createApp();
    const inactive = await insertCostCenter("OLD", false);

    for (const costCenterId of [inactive.id, randomUUID()]) {
      const response = await send(
        app,
        `/task/${project.id}`,
        "POST",
        newTask({ costCenterId }),
      );
      expect(response.status).toBe(400);
    }
  });

  it("uses the project default when none is chosen", async () => {
    const { user, project } = await ownerWithProject();
    mockAuthenticatedSession(user);
    const { app } = createApp();
    const costCenter = await insertCostCenter("CC-1");

    const setDefault = await send(
      app,
      `/cost-centers/project/${project.id}`,
      "PUT",
      { costCenterId: costCenter.id },
    );
    expect(setDefault.status).toBe(200);

    const response = await send(app, `/task/${project.id}`, "POST", newTask());
    expect(response.status).toBe(200);
    expect(await taskCostCenterId((await response.json()).id)).toBe(
      costCenter.id,
    );
  });
});

describe("project default for tasks created without the API", () => {
  async function insertTask(projectId: string) {
    const [task] = await db
      .insert(schema.taskTable)
      .values({ projectId, title: "From GitHub", status: "to-do", number: 1 })
      .returning();
    return task;
  }

  it("is applied by the database to any insert without a cost center", async () => {
    const { project } = await ownerWithProject();
    const costCenter = await insertCostCenter("CC-1");
    await db
      .update(schema.projectTable)
      .set({ defaultCostCenterId: costCenter.id })
      .where(eq(schema.projectTable.id, project.id));

    expect((await insertTask(project.id)).costCenterId).toBe(costCenter.id);
  });

  it("is skipped when the default has been deactivated", async () => {
    const { project } = await ownerWithProject();
    const costCenter = await insertCostCenter("CC-1", false);
    await db
      .update(schema.projectTable)
      .set({ defaultCostCenterId: costCenter.id })
      .where(eq(schema.projectTable.id, project.id));

    expect((await insertTask(project.id)).costCenterId).toBeNull();
  });
});

describe("changing a task's cost center", () => {
  it("changes it, records activity and returns it on task details", async () => {
    const { user, project } = await ownerWithProject();
    mockAuthenticatedSession(user);
    const { app } = createApp();
    const before = await insertCostCenter("CC-1");
    const after = await insertCostCenter("CC-2");
    const task = await (
      await send(
        app,
        `/task/${project.id}`,
        "POST",
        newTask({ costCenterId: before.id }),
      )
    ).json();

    const response = await send(app, `/cost-centers/task/${task.id}`, "PUT", {
      costCenterId: after.id,
    });
    expect(response.status).toBe(200);

    const details = await (await send(app, `/task/${task.id}`, "GET")).json();
    expect(details.costCenter).toMatchObject({ id: after.id, code: "CC-2" });

    const [activity] = await db
      .select()
      .from(schema.activityTable)
      .where(eq(schema.activityTable.type, "cost_center_changed"));
    expect(activity?.eventData).toMatchObject({
      oldCostCenterCode: "CC-1",
      newCostCenterCode: "CC-2",
    });
  });

  it("refuses an inactive cost center and users who cannot update tasks", async () => {
    const owner = await ownerWithProject();
    const viewer = await createWorkspaceMember({ role: "viewer" });
    await db.insert(schema.workspaceUserTable).values({
      workspaceId: owner.workspace.id,
      userId: viewer.user.id,
      role: "viewer",
      joinedAt: new Date(),
    });
    const active = await insertCostCenter("CC-1");
    const inactive = await insertCostCenter("OLD", false);
    const [task] = await db
      .insert(schema.taskTable)
      .values({
        projectId: owner.project.id,
        title: "Task",
        status: "to-do",
        number: 1,
        costCenterId: active.id,
      })
      .returning();

    mockAuthenticatedSession(owner.user);
    const asOwner = createApp().app;
    const toInactive = await send(
      asOwner,
      `/cost-centers/task/${task.id}`,
      "PUT",
      {
        costCenterId: inactive.id,
      },
    );
    expect(toInactive.status).toBe(400);

    mockAuthenticatedSession(viewer.user);
    const asViewer = createApp().app;
    const forbidden = await send(
      asViewer,
      `/cost-centers/task/${task.id}`,
      "PUT",
      {
        costCenterId: active.id,
      },
    );
    expect(forbidden.status).toBe(403);
  });

  it("is kept when a task is duplicated", async () => {
    const { user, project } = await ownerWithProject();
    mockAuthenticatedSession(user);
    const { app } = createApp();
    const costCenter = await insertCostCenter("CC-1");
    const task = await (
      await send(
        app,
        `/task/${project.id}`,
        "POST",
        newTask({ costCenterId: costCenter.id }),
      )
    ).json();

    const copy = await send(app, `/task/duplicate/${task.id}`, "POST", {});
    expect(copy.status).toBe(200);
    expect(await taskCostCenterId((await copy.json()).id)).toBe(costCenter.id);
  });
});
