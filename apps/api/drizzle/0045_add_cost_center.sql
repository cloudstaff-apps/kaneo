CREATE TABLE "cost_center" (
	"id" text PRIMARY KEY NOT NULL,
	"code" text NOT NULL,
	"name" text NOT NULL,
	"is_active" boolean DEFAULT true NOT NULL,
	"sort_order" integer DEFAULT 0 NOT NULL,
	"created_at" timestamp DEFAULT now() NOT NULL,
	"updated_at" timestamp DEFAULT now() NOT NULL,
	CONSTRAINT "cost_center_code_unique" UNIQUE("code")
);
--> statement-breakpoint
ALTER TABLE "task" ADD COLUMN "cost_center_id" text;--> statement-breakpoint
CREATE INDEX "cost_center_active_sort_idx" ON "cost_center" USING btree ("is_active","sort_order");--> statement-breakpoint
ALTER TABLE "task" ADD CONSTRAINT "task_cost_center_id_cost_center_id_fk" FOREIGN KEY ("cost_center_id") REFERENCES "public"."cost_center"("id") ON DELETE restrict ON UPDATE cascade;--> statement-breakpoint
CREATE INDEX "task_costCenterId_idx" ON "task" USING btree ("cost_center_id");