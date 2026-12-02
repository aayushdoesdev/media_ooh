CREATE TABLE `admin_owner` (
	`id` integer PRIMARY KEY NOT NULL,
	`user_id` text NOT NULL,
	`created_at` text NOT NULL,
	CONSTRAINT "admin_singleton" CHECK("admin_owner"."id" = 1)
);
--> statement-breakpoint
CREATE UNIQUE INDEX `admin_owner_user_id_unique` ON `admin_owner` (`user_id`);--> statement-breakpoint
CREATE TABLE `cameras` (
	`id` text PRIMARY KEY NOT NULL,
	`site_id` text NOT NULL,
	`name` text NOT NULL,
	`external_id` text NOT NULL,
	`created_at` text NOT NULL,
	`last_seen_at` text,
	`last_captured_at` text,
	FOREIGN KEY (`site_id`) REFERENCES `sites`(`id`) ON UPDATE no action ON DELETE no action
);
--> statement-breakpoint
CREATE UNIQUE INDEX `cameras_external_id_unique` ON `cameras` (`external_id`);--> statement-breakpoint
CREATE INDEX `cameras_site_idx` ON `cameras` (`site_id`);--> statement-breakpoint
CREATE TABLE `proposals` (
	`id` text PRIMARY KEY NOT NULL,
	`user_id` text NOT NULL,
	`title` text NOT NULL,
	`company` text NOT NULL,
	`start_date` text NOT NULL,
	`end_date` text NOT NULL,
	`budget` real,
	`message` text NOT NULL,
	`site_ids` text NOT NULL,
	`status` text DEFAULT 'submitted' NOT NULL,
	`created_at` text NOT NULL
);
--> statement-breakpoint
CREATE INDEX `proposals_user_idx` ON `proposals` (`user_id`);--> statement-breakpoint
CREATE TABLE `shortlist` (
	`user_id` text NOT NULL,
	`site_id` text NOT NULL,
	`created_at` text NOT NULL,
	PRIMARY KEY(`user_id`, `site_id`)
);
--> statement-breakpoint
CREATE TABLE `sites` (
	`id` text PRIMARY KEY NOT NULL,
	`name` text NOT NULL,
	`city` text NOT NULL,
	`address` text NOT NULL,
	`lat` real NOT NULL,
	`lng` real NOT NULL,
	`width` real NOT NULL,
	`height` real NOT NULL,
	`elevation` real NOT NULL,
	`facing` text NOT NULL,
	`format` text NOT NULL,
	`status` text NOT NULL,
	`image_url` text,
	`model_url` text,
	`rate` real,
	`created_at` text NOT NULL,
	`updated_at` text NOT NULL
);
--> statement-breakpoint
CREATE INDEX `sites_status_idx` ON `sites` (`status`);--> statement-breakpoint
CREATE TABLE `traffic_events` (
	`id` text PRIMARY KEY NOT NULL,
	`event_id` text NOT NULL,
	`camera_id` text NOT NULL,
	`direction` text NOT NULL,
	`interval_start` text NOT NULL,
	`interval_end` text NOT NULL,
	`minute` text NOT NULL,
	`received_at` text NOT NULL,
	`payload_hash` text NOT NULL,
	`car` integer NOT NULL,
	`motorcycle` integer NOT NULL,
	`bus` integer NOT NULL,
	`truck` integer NOT NULL,
	`auto_rickshaw` integer NOT NULL,
	`bicycle` integer NOT NULL,
	`other` integer NOT NULL,
	FOREIGN KEY (`camera_id`) REFERENCES `cameras`(`id`) ON UPDATE no action ON DELETE no action,
	CONSTRAINT "traffic_nonnegative_counts" CHECK("traffic_events"."car" >= 0 AND "traffic_events"."motorcycle" >= 0 AND "traffic_events"."bus" >= 0 AND "traffic_events"."truck" >= 0 AND "traffic_events"."auto_rickshaw" >= 0 AND "traffic_events"."bicycle" >= 0 AND "traffic_events"."other" >= 0)
);
--> statement-breakpoint
CREATE UNIQUE INDEX `traffic_event_dedupe` ON `traffic_events` (`camera_id`,`event_id`);--> statement-breakpoint
CREATE UNIQUE INDEX `traffic_interval_dedupe` ON `traffic_events` (`camera_id`,`direction`,`interval_start`,`interval_end`);--> statement-breakpoint
CREATE INDEX `traffic_interval_idx` ON `traffic_events` (`interval_start`);