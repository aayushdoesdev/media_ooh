CREATE TABLE "admin_owner" (
	"id" integer PRIMARY KEY NOT NULL,
	"user_id" text NOT NULL,
	"created_at" text NOT NULL,
	CONSTRAINT "admin_owner_user_id_unique" UNIQUE("user_id"),
	CONSTRAINT "admin_singleton" CHECK ("admin_owner"."id" = 1)
);
--> statement-breakpoint
CREATE TABLE "app_settings" (
	"key" text PRIMARY KEY NOT NULL,
	"value" jsonb NOT NULL,
	"updated_by" text NOT NULL,
	"updated_at" text NOT NULL
);
--> statement-breakpoint
CREATE TABLE "availability_blocks" (
	"id" text PRIMARY KEY NOT NULL,
	"site_id" text NOT NULL,
	"start_date" text NOT NULL,
	"end_date" text NOT NULL,
	"kind" text NOT NULL,
	"note" text,
	"created_by" text NOT NULL,
	"created_at" text NOT NULL,
	CONSTRAINT "availability_range" CHECK ("availability_blocks"."end_date" >= "availability_blocks"."start_date"),
	CONSTRAINT "availability_kind" CHECK ("availability_blocks"."kind" IN ('booked', 'hold', 'maintenance'))
);
--> statement-breakpoint
CREATE TABLE "booking_requests" (
	"id" text PRIMARY KEY NOT NULL,
	"reference" text NOT NULL,
	"name" text NOT NULL,
	"company" text,
	"email" text NOT NULL,
	"phone" text,
	"start_date" text NOT NULL,
	"end_date" text NOT NULL,
	"site_ids" jsonb NOT NULL,
	"site_codes" jsonb NOT NULL,
	"message" text DEFAULT '' NOT NULL,
	"status" text DEFAULT 'new' NOT NULL,
	"admin_note" text,
	"user_id" text,
	"privacy_consent" boolean NOT NULL,
	"privacy_version" text NOT NULL,
	"created_at" text NOT NULL,
	"updated_at" text NOT NULL,
	CONSTRAINT "booking_requests_reference_unique" UNIQUE("reference"),
	CONSTRAINT "booking_consent_required" CHECK ("booking_requests"."privacy_consent" = true),
	CONSTRAINT "booking_range" CHECK ("booking_requests"."end_date" >= "booking_requests"."start_date")
);
--> statement-breakpoint
CREATE TABLE "cameras" (
	"id" text PRIMARY KEY NOT NULL,
	"site_id" text NOT NULL,
	"name" text NOT NULL,
	"external_id" text NOT NULL,
	"created_at" text NOT NULL,
	"last_seen_at" text,
	"last_captured_at" text,
	CONSTRAINT "cameras_external_id_unique" UNIQUE("external_id")
);
--> statement-breakpoint
CREATE TABLE "enquiries" (
	"id" text PRIMARY KEY NOT NULL,
	"name" text NOT NULL,
	"email" text NOT NULL,
	"phone" text,
	"service" text NOT NULL,
	"message" text NOT NULL,
	"brief" jsonb,
	"privacy_consent" boolean NOT NULL,
	"privacy_version" text NOT NULL,
	"created_at" text NOT NULL,
	CONSTRAINT "enquiries_consent_required" CHECK ("enquiries"."privacy_consent" = true)
);
--> statement-breakpoint
CREATE TABLE "files" (
	"id" text PRIMARY KEY NOT NULL,
	"object_key" text NOT NULL,
	"name" text NOT NULL,
	"mime_type" text NOT NULL,
	"size" integer NOT NULL,
	"uploaded_by" text NOT NULL,
	"created_at" text NOT NULL,
	CONSTRAINT "files_object_key_unique" UNIQUE("object_key")
);
--> statement-breakpoint
CREATE TABLE "inventory_imports" (
	"id" text PRIMARY KEY NOT NULL,
	"dataset_id" text NOT NULL,
	"digest" text NOT NULL,
	"imported_by" text NOT NULL,
	"inserted" integer NOT NULL,
	"skipped" integer NOT NULL,
	"created_at" text NOT NULL
);
--> statement-breakpoint
CREATE TABLE "proposals" (
	"id" text PRIMARY KEY NOT NULL,
	"user_id" text NOT NULL,
	"title" text NOT NULL,
	"company" text NOT NULL,
	"start_date" text NOT NULL,
	"end_date" text NOT NULL,
	"budget" double precision,
	"message" text NOT NULL,
	"site_ids" jsonb NOT NULL,
	"status" text DEFAULT 'submitted' NOT NULL,
	"created_at" text NOT NULL
);
--> statement-breakpoint
CREATE TABLE "shortlist" (
	"user_id" text NOT NULL,
	"site_id" text NOT NULL,
	"created_at" text NOT NULL,
	CONSTRAINT "shortlist_user_id_site_id_pk" PRIMARY KEY("user_id","site_id")
);
--> statement-breakpoint
CREATE TABLE "site_contexts" (
	"key" text PRIMARY KEY NOT NULL,
	"lat" double precision NOT NULL,
	"lng" double precision NOT NULL,
	"radius" integer NOT NULL,
	"payload" text NOT NULL,
	"bytes" integer NOT NULL,
	"source" text NOT NULL,
	"fetched_at" text NOT NULL,
	"saved_by" text NOT NULL,
	"saved_at" text NOT NULL
);
--> statement-breakpoint
CREATE TABLE "sites" (
	"id" text PRIMARY KEY NOT NULL,
	"name" text NOT NULL,
	"city" text NOT NULL,
	"address" text NOT NULL,
	"lat" double precision,
	"lng" double precision,
	"width" double precision,
	"height" double precision,
	"elevation" double precision,
	"facing" text,
	"format" text NOT NULL,
	"status" text NOT NULL,
	"image_url" text,
	"model_url" text,
	"rate" double precision,
	"media_code" text,
	"source_dataset" text,
	"source_digest" text,
	"source_imported_at" text,
	"source_metadata" jsonb,
	"heading_deg" double precision,
	"rate_verified_at" text,
	"availability_verified_at" text,
	"coordinates_verified_at" text,
	"created_at" text NOT NULL,
	"updated_at" text NOT NULL,
	CONSTRAINT "sites_media_code_unique" UNIQUE("media_code")
);
--> statement-breakpoint
CREATE TABLE "traffic_events" (
	"id" text PRIMARY KEY NOT NULL,
	"event_id" text NOT NULL,
	"camera_id" text NOT NULL,
	"direction" text NOT NULL,
	"interval_start" text NOT NULL,
	"interval_end" text NOT NULL,
	"minute" text NOT NULL,
	"received_at" text NOT NULL,
	"payload_hash" text NOT NULL,
	"car" integer NOT NULL,
	"motorcycle" integer NOT NULL,
	"bus" integer NOT NULL,
	"truck" integer NOT NULL,
	"auto_rickshaw" integer NOT NULL,
	"bicycle" integer NOT NULL,
	"other" integer NOT NULL,
	CONSTRAINT "traffic_nonnegative_counts" CHECK ("traffic_events"."car" >= 0 AND "traffic_events"."motorcycle" >= 0 AND "traffic_events"."bus" >= 0 AND "traffic_events"."truck" >= 0 AND "traffic_events"."auto_rickshaw" >= 0 AND "traffic_events"."bicycle" >= 0 AND "traffic_events"."other" >= 0)
);
--> statement-breakpoint
ALTER TABLE "availability_blocks" ADD CONSTRAINT "availability_blocks_site_id_sites_id_fk" FOREIGN KEY ("site_id") REFERENCES "public"."sites"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "cameras" ADD CONSTRAINT "cameras_site_id_sites_id_fk" FOREIGN KEY ("site_id") REFERENCES "public"."sites"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "traffic_events" ADD CONSTRAINT "traffic_events_camera_id_cameras_id_fk" FOREIGN KEY ("camera_id") REFERENCES "public"."cameras"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "availability_site_idx" ON "availability_blocks" USING btree ("site_id","start_date");--> statement-breakpoint
CREATE INDEX "booking_created_idx" ON "booking_requests" USING btree ("created_at","id");--> statement-breakpoint
CREATE INDEX "booking_email_created_idx" ON "booking_requests" USING btree ("email","created_at");--> statement-breakpoint
CREATE INDEX "cameras_site_idx" ON "cameras" USING btree ("site_id");--> statement-breakpoint
CREATE INDEX "enquiries_created_idx" ON "enquiries" USING btree ("created_at","id");--> statement-breakpoint
CREATE INDEX "enquiries_email_created_idx" ON "enquiries" USING btree ("email","created_at");--> statement-breakpoint
CREATE INDEX "inventory_imports_dataset_idx" ON "inventory_imports" USING btree ("dataset_id","created_at");--> statement-breakpoint
CREATE INDEX "proposals_user_idx" ON "proposals" USING btree ("user_id");--> statement-breakpoint
CREATE INDEX "sites_status_idx" ON "sites" USING btree ("status");--> statement-breakpoint
CREATE UNIQUE INDEX "traffic_event_dedupe" ON "traffic_events" USING btree ("camera_id","event_id");--> statement-breakpoint
CREATE UNIQUE INDEX "traffic_interval_dedupe" ON "traffic_events" USING btree ("camera_id","direction","interval_start","interval_end");--> statement-breakpoint
CREATE INDEX "traffic_interval_idx" ON "traffic_events" USING btree ("interval_start");