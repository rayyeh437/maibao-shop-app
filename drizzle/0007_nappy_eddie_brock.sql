ALTER TABLE `notifications` ADD `scheduledAt` timestamp;--> statement-breakpoint
ALTER TABLE `notifications` ADD `isSent` int DEFAULT 1 NOT NULL;