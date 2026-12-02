PRAGMA foreign_keys=OFF;--> statement-breakpoint
CREATE TABLE `__new_trusted_publisher` (
	`id` text PRIMARY KEY NOT NULL,
	`app_id` text NOT NULL,
	`owner_id` text,
	`repository_id` text,
	`repository` text NOT NULL,
	`workflow` text NOT NULL,
	`environment` text,
	`ref` text,
	`created_at` integer NOT NULL,
	FOREIGN KEY (`app_id`) REFERENCES `app`(`id`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
INSERT INTO `__new_trusted_publisher`("id", "app_id", "owner_id", "repository_id", "repository", "workflow", "environment", "ref", "created_at") SELECT "id", "app_id", "owner_id", "repository_id", "repository", "workflow", "environment", "ref", "created_at" FROM `trusted_publisher`;--> statement-breakpoint
DROP TABLE `trusted_publisher`;--> statement-breakpoint
ALTER TABLE `__new_trusted_publisher` RENAME TO `trusted_publisher`;--> statement-breakpoint
PRAGMA foreign_keys=ON;--> statement-breakpoint
CREATE INDEX `trusted_publisher_repository` ON `trusted_publisher` (`repository_id`);--> statement-breakpoint
CREATE INDEX `trusted_publisher_app` ON `trusted_publisher` (`app_id`);