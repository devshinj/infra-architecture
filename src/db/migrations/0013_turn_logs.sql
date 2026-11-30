CREATE TABLE "turn_logs" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"user_id" uuid NOT NULL,
	"diagram_id" uuid,
	"reject_reason" text,
	"kind" text NOT NULL,
	"route" text NOT NULL,
	"status" text NOT NULL,
	"intent" text,
	"clef_intent" text,
	"clef_confidence" real,
	"clef_why" text,
	"classify_ms" integer,
	"model_ms" integer,
	"check_ms" integer,
	"save_ms" integer,
	"total_ms" integer NOT NULL,
	"applied" integer,
	"changed" integer,
	"skipped" integer,
	"flows_saved" integer,
	"continuations" integer,
	"retried" boolean,
	"plain_lines" integer,
	"skip_counts" jsonb,
	"exposed_judged" integer,
	"exposed_failed" integer,
	"exposed_pending" integer,
	"version" integer,
	"nodes" integer,
	"edges" integer,
	"error" text
);
--> statement-breakpoint
ALTER TABLE "turn_logs" ADD CONSTRAINT "turn_logs_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "turn_logs" ADD CONSTRAINT "turn_logs_diagram_id_diagrams_id_fk" FOREIGN KEY ("diagram_id") REFERENCES "public"."diagrams"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "turn_logs_created_at_idx" ON "turn_logs" USING btree ("created_at");--> statement-breakpoint
CREATE INDEX "turn_logs_user_created_idx" ON "turn_logs" USING btree ("user_id","created_at");