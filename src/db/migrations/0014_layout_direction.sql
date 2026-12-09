ALTER TABLE "diagrams" ADD COLUMN "layout_direction" text DEFAULT 'down' NOT NULL;--> statement-breakpoint
ALTER TABLE "turn_logs" ADD COLUMN "layout_request" text;