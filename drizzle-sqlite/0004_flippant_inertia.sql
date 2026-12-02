CREATE TABLE `app_settings` (
	`key` text PRIMARY KEY NOT NULL,
	`value` text NOT NULL,
	`updated_by` text NOT NULL,
	`updated_at` text NOT NULL
);
--> statement-breakpoint
CREATE TABLE `availability_blocks` (
	`id` text PRIMARY KEY NOT NULL,
	`site_id` text NOT NULL,
	`start_date` text NOT NULL,
	`end_date` text NOT NULL,
	`kind` text NOT NULL,
	`note` text,
	`created_by` text NOT NULL,
	`created_at` text NOT NULL,
	FOREIGN KEY (`site_id`) REFERENCES `sites`(`id`) ON UPDATE no action ON DELETE no action,
	CONSTRAINT "availability_range" CHECK("availability_blocks"."end_date" >= "availability_blocks"."start_date"),
	CONSTRAINT "availability_kind" CHECK("availability_blocks"."kind" IN ('booked', 'hold', 'maintenance'))
);
--> statement-breakpoint
CREATE INDEX `availability_site_idx` ON `availability_blocks` (`site_id`,`start_date`);--> statement-breakpoint
CREATE TABLE `booking_requests` (
	`id` text PRIMARY KEY NOT NULL,
	`reference` text NOT NULL,
	`name` text NOT NULL,
	`company` text,
	`email` text NOT NULL,
	`phone` text,
	`start_date` text NOT NULL,
	`end_date` text NOT NULL,
	`site_ids` text NOT NULL,
	`site_codes` text NOT NULL,
	`message` text DEFAULT '' NOT NULL,
	`status` text DEFAULT 'new' NOT NULL,
	`admin_note` text,
	`user_id` text,
	`privacy_consent` integer NOT NULL,
	`privacy_version` text NOT NULL,
	`created_at` text NOT NULL,
	`updated_at` text NOT NULL,
	CONSTRAINT "booking_consent_required" CHECK("booking_requests"."privacy_consent" = 1),
	CONSTRAINT "booking_range" CHECK("booking_requests"."end_date" >= "booking_requests"."start_date")
);
--> statement-breakpoint
CREATE UNIQUE INDEX `booking_requests_reference_unique` ON `booking_requests` (`reference`);--> statement-breakpoint
CREATE INDEX `booking_created_idx` ON `booking_requests` (`created_at`,`id`);--> statement-breakpoint
CREATE INDEX `booking_email_created_idx` ON `booking_requests` (`email`,`created_at`);--> statement-breakpoint
CREATE TABLE `site_contexts` (
	`key` text PRIMARY KEY NOT NULL,
	`lat` real NOT NULL,
	`lng` real NOT NULL,
	`radius` integer NOT NULL,
	`payload` text NOT NULL,
	`bytes` integer NOT NULL,
	`source` text NOT NULL,
	`fetched_at` text NOT NULL,
	`saved_by` text NOT NULL,
	`saved_at` text NOT NULL
);
--> statement-breakpoint
ALTER TABLE `sites` ADD `heading_deg` real;--> statement-breakpoint
ALTER TABLE `sites` ADD `rate_verified_at` text;--> statement-breakpoint
ALTER TABLE `sites` ADD `availability_verified_at` text;--> statement-breakpoint
ALTER TABLE `sites` ADD `coordinates_verified_at` text;