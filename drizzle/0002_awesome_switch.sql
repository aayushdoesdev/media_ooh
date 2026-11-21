CREATE TABLE `enquiries` (
	`id` text PRIMARY KEY NOT NULL,
	`name` text NOT NULL,
	`email` text NOT NULL,
	`phone` text,
	`service` text NOT NULL,
	`message` text NOT NULL,
	`privacy_consent` integer NOT NULL,
	`privacy_version` text NOT NULL,
	`created_at` text NOT NULL,
	CONSTRAINT "enquiries_consent_required" CHECK("enquiries"."privacy_consent" = 1)
);
--> statement-breakpoint
CREATE INDEX `enquiries_created_idx` ON `enquiries` (`created_at`,`id`);--> statement-breakpoint
CREATE INDEX `enquiries_email_created_idx` ON `enquiries` (`email`,`created_at`);