import { and, eq } from "drizzle-orm";
import { beforeEach, describe, expect, it, vi } from "vitest";
import db, { schema } from "../../apps/api/src/database";
import { createApp } from "../../apps/api/src/index";
import { mockAuthenticatedSession } from "./helpers/auth";
import { resetTestDatabase } from "./helpers/database";
import {
  createProjectFixture,
  createWorkspaceMember,
} from "./helpers/fixtures";

type CostCenterRow = typeof schema.costCenterTable.$inferSelect;
type TaskPayload = {
  id: string;
  projectId: string;
  costCenterId: string | null;
  costCenter: { id: string; code: string; name: string } | null;
};

const json = (body: unknown) => ({
  headers: { "content-type": "application/json" },
  body: JSON.stringify(body),
});

async function seedCostCenters() {
  const rows = await db
    .insert(schema.costCenterTable)
    .values([
      { code: "CC-1001", name: "Engineering", sortOrder: 20 },
      { code: "CC-1002", name: "Sales", sortOrder: 10 },
      { code: "CC-9999", name: "Retired", sortOrder: 30, isActive: false },
    ])
    .returning();
  const byCode = new Map(rows.map((row) => [row.code, row]));
  return {
    engineering: byCode.get("CC-1001") as CostCenterRow,
    sales: byCode.get("CC-1002") as CostCenterRow,
    retired: byCode.get("CC-9999") as CostCenterRow,
  };
}

async function makeInstanceAdmin(userId: string) {
  const [user] = await db
    .update(schema.userTable)
    .set({ role: "admin" })
    .where(eq(schema.userTable.id, userId))
    .returning();
  return user;
}

function createTaskRequest(
  app: ReturnType<typeof createApp>["app"],
  projectId: string,
  extra: Record<string, unknown>,
) {
  return app.request(`/api/task/${projectId}`, {
    method: "POST",
    ...json({
      title: "Costed task",
      description: "",
      priority: "low",
      status: "to-do",
      ...extra,
    }),
  });
}

async function insertTask(
  projectId: string,
  overrides: Partial<typeof schema.taskTable.$inferInsert> = {},
) {
  const [task] = await db
    .insert(schema.taskTable)
    .values({
      projectId,
      title: "Existing task",
      status: "to-do",
      priority: "low",
      number: 1,
      position: 1,
      ...overrides,
    })
    .returning();
  return task;
}

function fullUpdateBody(
  task: typeof schema.taskTable.$inferSelect,
  extra: Record<string, unknown>,
) {
  return {
    title: task.title,
    description: task.description ?? "",
    priority: task.priority,
    status: task.status,
    projectId: task.projectId,
    position: task.position ?? 0,
    ...extra,
  };
}

describe("API integration: cost centers", () => {
  beforeEach(async () => {
    await resetTestDatabase();
  });

  describe("reading the list", () => {
    it("returns only active cost centers, in sort order, to members of different workspaces", async () => {
      const { sales, engineering } = await seedCostCenters();
      const first = await createWorkspaceMember({ workspaceName: "One" });
      const second = await createWorkspaceMember({ workspaceName: "Two" });

      for (const member of [first, second]) {
        mockAuthenticatedSession(member.user);
        const { app } = createApp();
        const response = await app.request("/api/cost-centers");

        expect(response.status).toBe(200);
        const body = (await response.json()) as CostCenterRow[];
        expect(body.map((row) => row.id)).toEqual([sales.id, engineering.id]);
      }
    });
  });

  describe("admin endpoints", () => {
    it("refuses every admin endpoint to a non-admin with 403", async () => {
      const { sales } = await seedCostCenters();
      const owner = await createWorkspaceMember({ role: "owner" });
      mockAuthenticatedSession(owner.user);
      const { app } = createApp();

      const attempts: Array<[string, RequestInit]> = [
        ["/api/cost-centers/all", { method: "GET" }],
        [
          "/api/cost-centers",
          { method: "POST", ...json({ code: "CC-2", name: "X" }) },
        ],
        [
          `/api/cost-centers/${sales.id}`,
          { method: "PUT", ...json({ isActive: false }) },
        ],
        [
          "/api/cost-centers/reorder",
          { method: "PUT", ...json({ ids: [sales.id] }) },
        ],
        [`/api/cost-centers/${sales.id}`, { method: "DELETE" }],
      ];

      for (const [path, init] of attempts) {
        const response = await app.request(path, init);
        expect(response.status, `${init.method} ${path}`).toBe(403);
      }

      const unchanged = await db.query.costCenterTable.findFirst({
        where: eq(schema.costCenterTable.id, sales.id),
      });
      expect(unchanged?.isActive).toBe(true);
    });

    it("lets an instance admin create, edit, reorder, and deactivate", async () => {
      const { sales, engineering } = await seedCostCenters();
      const member = await createWorkspaceMember();
      const admin = await makeInstanceAdmin(member.user.id);
      mockAuthenticatedSession(admin);
      const { app } = createApp();

      const created = await app.request("/api/cost-centers", {
        method: "POST",
        ...json({ code: " CC-3000 ", name: " Marketing " }),
      });
      expect(created.status).toBe(200);
      const marketing = (await created.json()) as CostCenterRow;
      expect(marketing).toMatchObject({
        code: "CC-3000",
        name: "Marketing",
        isActive: true,
      });

      const duplicate = await app.request("/api/cost-centers", {
        method: "POST",
        ...json({ code: "CC-3000", name: "Again" }),
      });
      expect(duplicate.status).toBe(409);

      const renamed = await app.request(`/api/cost-centers/${marketing.id}`, {
        method: "PUT",
        ...json({ name: "Brand & Marketing" }),
      });
      expect(renamed.status).toBe(200);

      const reordered = await app.request("/api/cost-centers/reorder", {
        method: "PUT",
        ...json({ ids: [marketing.id, engineering.id, sales.id] }),
      });
      expect(reordered.status).toBe(200);

      const deactivated = await app.request(`/api/cost-centers/${sales.id}`, {
        method: "PUT",
        ...json({ isActive: false }),
      });
      expect(deactivated.status).toBe(200);

      const active = (await (
        await app.request("/api/cost-centers")
      ).json()) as CostCenterRow[];
      expect(active.map((row) => [row.code, row.name])).toEqual([
        ["CC-3000", "Brand & Marketing"],
        ["CC-1001", "Engineering"],
      ]);
    });

    it("never hard-deletes a cost center that a task uses", async () => {
      const { sales, engineering } = await seedCostCenters();
      const member = await createWorkspaceMember();
      const { project } = await createProjectFixture({
        workspaceId: member.workspace.id,
      });
      await insertTask(project.id, { costCenterId: sales.id });
      const admin = await makeInstanceAdmin(member.user.id);
      mockAuthenticatedSession(admin);
      const { app } = createApp();

      const inUse = await app.request(`/api/cost-centers/${sales.id}`, {
        method: "DELETE",
      });
      expect(inUse.status).toBe(409);
      expect(
        await db.query.costCenterTable.findFirst({
          where: eq(schema.costCenterTable.id, sales.id),
        }),
      ).toBeDefined();

      const unused = await app.request(`/api/cost-centers/${engineering.id}`, {
        method: "DELETE",
      });
      expect(unused.status).toBe(200);
    });
  });

  describe("creating tasks", () => {
    it("works in two workspaces and a brand-new project with no setup", async () => {
      const { engineering } = await seedCostCenters();
      const first = await createWorkspaceMember({ workspaceName: "One" });
      const second = await createWorkspaceMember({ workspaceName: "Two" });

      for (const member of [first, second]) {
        const { project } = await createProjectFixture({
          workspaceId: member.workspace.id,
          name: "Created just now",
        });
        mockAuthenticatedSession(member.user);
        const { app } = createApp();

        const response = await createTaskRequest(app, project.id, {
          costCenterId: engineering.id,
        });
        expect(response.status).toBe(200);
        const created = (await response.json()) as TaskPayload;
        expect(created.costCenter).toMatchObject({
          id: engineering.id,
          code: "CC-1001",
          name: "Engineering",
        });

        const single = (await (
          await app.request(`/api/task/${created.id}`)
        ).json()) as TaskPayload;
        expect(single.costCenter?.code).toBe("CC-1001");

        const board = (await (
          await app.request(`/api/task/tasks/${project.id}`)
        ).json()) as {
          data: { columns: Array<{ tasks: TaskPayload[] }> };
        };
        const listed = board.data.columns
          .flatMap((column) => column.tasks)
          .find((task) => task.id === created.id);
        expect(listed?.costCenter?.code).toBe("CC-1001");
      }
    });

    it.each([
      ["missing", {}, /required/i],
      ["null", { costCenterId: null }, /required/i],
      ["empty", { costCenterId: "  " }, /required/i],
      ["an array", { costCenterId: ["a", "b"] }, /exactly one/i],
      ["a number", { costCenterId: 7 }, /exactly one/i],
      ["unknown", { costCenterId: "does-not-exist" }, /does not exist/i],
    ])(
      "rejects a cost center that is %s with 400",
      async (_label, extra, message) => {
        await seedCostCenters();
        const member = await createWorkspaceMember();
        const { project } = await createProjectFixture({
          workspaceId: member.workspace.id,
        });
        mockAuthenticatedSession(member.user);
        const { app } = createApp();

        const response = await createTaskRequest(app, project.id, extra);

        expect(response.status).toBe(400);
        await expect(response.text()).resolves.toMatch(message);
        expect(
          await db.query.taskTable.findFirst({
            where: eq(schema.taskTable.projectId, project.id),
          }),
        ).toBeUndefined();
      },
    );

    it("rejects an inactive cost center with 400", async () => {
      const { retired } = await seedCostCenters();
      const member = await createWorkspaceMember();
      const { project } = await createProjectFixture({
        workspaceId: member.workspace.id,
      });
      mockAuthenticatedSession(member.user);
      const { app } = createApp();

      const response = await createTaskRequest(app, project.id, {
        costCenterId: retired.id,
      });

      expect(response.status).toBe(400);
      await expect(response.text()).resolves.toMatch(/inactive/i);
    });
  });

  describe("updating tasks", () => {
    it("changes the cost center through the full update and logs the activity", async () => {
      const { engineering, sales } = await seedCostCenters();
      const member = await createWorkspaceMember();
      const { project } = await createProjectFixture({
        workspaceId: member.workspace.id,
      });
      const task = await insertTask(project.id, {
        costCenterId: engineering.id,
      });
      mockAuthenticatedSession(member.user);
      const { app } = createApp();

      const response = await app.request(`/api/task/${task.id}`, {
        method: "PUT",
        ...json(fullUpdateBody(task, { costCenterId: sales.id })),
      });
      expect(response.status).toBe(200);
      const updated = (await response.json()) as TaskPayload;
      expect(updated.costCenter?.code).toBe("CC-1002");

      await vi.waitFor(async () => {
        const activity = await db.query.activityTable.findFirst({
          where: and(
            eq(schema.activityTable.taskId, task.id),
            eq(schema.activityTable.type, "cost_center_changed"),
          ),
        });
        expect(activity?.eventData).toMatchObject({
          oldCostCenterCode: "CC-1001",
          newCostCenterCode: "CC-1002",
        });
      });
    });

    it("refuses to clear, or set an inactive, unknown, or list value", async () => {
      const { engineering, retired } = await seedCostCenters();
      const member = await createWorkspaceMember();
      const { project } = await createProjectFixture({
        workspaceId: member.workspace.id,
      });
      const task = await insertTask(project.id, {
        costCenterId: engineering.id,
      });
      mockAuthenticatedSession(member.user);
      const { app } = createApp();

      for (const costCenterId of [
        undefined,
        null,
        retired.id,
        "nope",
        [engineering.id],
      ]) {
        const response = await app.request(`/api/task/${task.id}`, {
          method: "PUT",
          ...json(fullUpdateBody(task, { costCenterId })),
        });
        expect(response.status, JSON.stringify(costCenterId)).toBe(400);
      }

      const viaFieldEndpoint = await app.request(
        `/api/task/cost-center/${task.id}`,
        { method: "PUT", ...json({ costCenterId: retired.id }) },
      );
      expect(viaFieldEndpoint.status).toBe(400);

      const stored = await db.query.taskTable.findFirst({
        where: eq(schema.taskTable.id, task.id),
      });
      expect(stored?.costCenterId).toBe(engineering.id);
    });

    it("keeps a deactivated cost center on its tasks and hides it from the list", async () => {
      const { engineering } = await seedCostCenters();
      const member = await createWorkspaceMember();
      const { project } = await createProjectFixture({
        workspaceId: member.workspace.id,
      });
      const task = await insertTask(project.id, {
        costCenterId: engineering.id,
      });
      await db
        .update(schema.costCenterTable)
        .set({ isActive: false })
        .where(eq(schema.costCenterTable.id, engineering.id));
      mockAuthenticatedSession(member.user);
      const { app } = createApp();

      const list = (await (
        await app.request("/api/cost-centers")
      ).json()) as CostCenterRow[];
      expect(list.some((row) => row.id === engineering.id)).toBe(false);

      const read = (await (
        await app.request(`/api/task/${task.id}`)
      ).json()) as TaskPayload & { costCenter: { isActive: boolean } };
      expect(read.costCenter).toMatchObject({
        code: "CC-1001",
        isActive: false,
      });

      // Saving the task unchanged (for example a board move) still works.
      const save = await app.request(`/api/task/${task.id}`, {
        method: "PUT",
        ...json(
          fullUpdateBody(task, {
            costCenterId: engineering.id,
            position: 5,
          }),
        ),
      });
      expect(save.status).toBe(200);
    });

    it("lets a legacy task without a cost center move, then requires one to set it", async () => {
      const { sales } = await seedCostCenters();
      const member = await createWorkspaceMember();
      const { project } = await createProjectFixture({
        workspaceId: member.workspace.id,
      });
      const legacy = await insertTask(project.id);
      mockAuthenticatedSession(member.user);
      const { app } = createApp();

      const move = await app.request(`/api/task/${legacy.id}`, {
        method: "PUT",
        ...json(
          fullUpdateBody(legacy, { costCenterId: null, status: "in-progress" }),
        ),
      });
      expect(move.status).toBe(200);

      const emptySet = await app.request(`/api/task/cost-center/${legacy.id}`, {
        method: "PUT",
        ...json({ costCenterId: null }),
      });
      expect(emptySet.status).toBe(400);

      const set = await app.request(`/api/task/cost-center/${legacy.id}`, {
        method: "PUT",
        ...json({ costCenterId: sales.id }),
      });
      expect(set.status).toBe(200);
      expect(((await set.json()) as TaskPayload).costCenter?.code).toBe(
        "CC-1002",
      );
    });
  });

  it("includes the cost center in search results", async () => {
    const { sales } = await seedCostCenters();
    const member = await createWorkspaceMember();
    const { project } = await createProjectFixture({
      workspaceId: member.workspace.id,
    });
    await insertTask(project.id, {
      title: "Quarterly forecast",
      costCenterId: sales.id,
    });
    mockAuthenticatedSession(member.user);
    const { app } = createApp();

    const response = await app.request(
      `/api/search?q=forecast&type=tasks&workspaceId=${member.workspace.id}`,
    );
    expect(response.status).toBe(200);
    const body = (await response.json()) as {
      results: Array<{ type: string; costCenter?: { code: string } | null }>;
    };
    const task = body.results.find((result) => result.type === "task");
    expect(task?.costCenter?.code).toBe("CC-1002");
  });
});
