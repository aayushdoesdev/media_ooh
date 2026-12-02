CREATE TABLE `inventory_imports` (
	`id` text PRIMARY KEY NOT NULL,
	`dataset_id` text NOT NULL,
	`digest` text NOT NULL,
	`imported_by` text NOT NULL,
	`inserted` integer NOT NULL,
	`skipped` integer NOT NULL,
	`created_at` text NOT NULL
);
--> statement-breakpoint
CREATE INDEX `inventory_imports_dataset_idx` ON `inventory_imports` (`dataset_id`,`created_at`);--> statement-breakpoint
PRAGMA defer_foreign_keys=ON;--> statement-breakpoint
CREATE TABLE `__new_sites` (
	`id` text PRIMARY KEY NOT NULL,
	`name` text NOT NULL,
	`city` text NOT NULL,
	`address` text NOT NULL,
	`lat` real,
	`lng` real,
	`width` real,
	`height` real,
	`elevation` real,
	`facing` text,
	`format` text NOT NULL,
	`status` text NOT NULL,
	`image_url` text,
	`model_url` text,
	`rate` real,
	`media_code` text,
	`source_dataset` text,
	`source_digest` text,
	`source_imported_at` text,
	`source_metadata` text,
	`created_at` text NOT NULL,
	`updated_at` text NOT NULL
);
--> statement-breakpoint
INSERT INTO `__new_sites`("id", "name", "city", "address", "lat", "lng", "width", "height", "elevation", "facing", "format", "status", "image_url", "model_url", "rate", "media_code", "source_dataset", "source_digest", "source_imported_at", "source_metadata", "created_at", "updated_at") SELECT "id", "name", "city", "address", "lat", "lng", "width", "height", "elevation", "facing", "format", "status", "image_url", "model_url", "rate", NULL, NULL, NULL, NULL, NULL, "created_at", "updated_at" FROM `sites`;--> statement-breakpoint
DROP TABLE `sites`;--> statement-breakpoint
ALTER TABLE `__new_sites` RENAME TO `sites`;--> statement-breakpoint
PRAGMA defer_foreign_keys=OFF;--> statement-breakpoint
CREATE UNIQUE INDEX `sites_media_code_unique` ON `sites` (`media_code`);--> statement-breakpoint
CREATE INDEX `sites_status_idx` ON `sites` (`status`);