-- Tasks that have no Cost Center yet (created before the field existed, or by
-- GitHub/Gitea sync, issue imports or CSV import). Read-only.
--   psql "$DATABASE_URL" -f apps/api/scripts/tasks-without-cost-center.sql
SELECT
  w.name                         AS workspace,
  p.name                         AS project,
  p.slug || '-' || t.number      AS ticket_number,
  t.title,
  t.status,
  t.created_at
FROM task t
JOIN project p   ON p.id = t.project_id
JOIN workspace w ON w.id = p.workspace_id
WHERE t.cost_center_id IS NULL
ORDER BY w.name, p.name, t.number;
