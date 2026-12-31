ALTER TABLE `listing_meta` ADD `video_key` text;--> statement-breakpoint
ALTER TABLE `screenshot` ADD `scheme` text;--> statement-breakpoint
INSERT INTO `store_state` (`key`, `value`) VALUES ('resign.requested', '0') ON CONFLICT DO NOTHING;
