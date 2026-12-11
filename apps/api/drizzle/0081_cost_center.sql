CREATE TABLE "cost_center" (
	"id" text PRIMARY KEY NOT NULL,
	"code" text NOT NULL,
	"name" text NOT NULL,
	"is_active" boolean DEFAULT true NOT NULL,
	"sort_order" integer DEFAULT 0 NOT NULL,
	"created_at" timestamp DEFAULT (now() AT TIME ZONE 'utc') NOT NULL,
	"updated_at" timestamp DEFAULT (now() AT TIME ZONE 'utc') NOT NULL,
	CONSTRAINT "cost_center_code_unique" UNIQUE("code")
);
--> statement-breakpoint
ALTER TABLE "project" ADD COLUMN "default_cost_center_id" text;--> statement-breakpoint
ALTER TABLE "task" ADD COLUMN "cost_center_id" text;--> statement-breakpoint
CREATE INDEX "cost_center_active_sort_idx" ON "cost_center" USING btree ("is_active","sort_order");--> statement-breakpoint
ALTER TABLE "project" ADD CONSTRAINT "project_default_cost_center_id_cost_center_id_fk" FOREIGN KEY ("default_cost_center_id") REFERENCES "public"."cost_center"("id") ON DELETE set null ON UPDATE cascade;--> statement-breakpoint
ALTER TABLE "task" ADD CONSTRAINT "task_cost_center_id_cost_center_id_fk" FOREIGN KEY ("cost_center_id") REFERENCES "public"."cost_center"("id") ON DELETE restrict ON UPDATE cascade;--> statement-breakpoint
CREATE INDEX "task_costCenterId_idx" ON "task" USING btree ("cost_center_id");--> statement-breakpoint
-- Tasks created without a cost center (integrations, imports, API clients)
-- take their project's default, if that cost center is still active. Done in
-- the database so every insert path is covered, including future ones.
CREATE FUNCTION apply_project_default_cost_center() RETURNS trigger AS $$
BEGIN
  IF NEW.cost_center_id IS NULL THEN
    SELECT p.default_cost_center_id INTO NEW.cost_center_id
    FROM project p
    JOIN cost_center c ON c.id = p.default_cost_center_id AND c.is_active
    WHERE p.id = NEW.project_id;
  END IF;
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;
--> statement-breakpoint
CREATE TRIGGER task_default_cost_center BEFORE INSERT ON task
  FOR EACH ROW EXECUTE FUNCTION apply_project_default_cost_center();
