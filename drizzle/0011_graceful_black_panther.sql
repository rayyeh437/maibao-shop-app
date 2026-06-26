CREATE TABLE `sms_template_history` (
	`id` int AUTO_INCREMENT NOT NULL,
	`templateId` int NOT NULL,
	`version` int NOT NULL,
	`previousContent` text NOT NULL,
	`newContent` text NOT NULL,
	`modifiedBy` int NOT NULL,
	`reason` text,
	`createdAt` timestamp NOT NULL DEFAULT (now()),
	CONSTRAINT `sms_template_history_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE TABLE `sms_templates` (
	`id` int AUTO_INCREMENT NOT NULL,
	`type` varchar(50) NOT NULL,
	`name` varchar(100) NOT NULL,
	`content` text NOT NULL,
	`description` text,
	`variables` text,
	`isDefault` int DEFAULT 0,
	`isActive` int DEFAULT 1,
	`createdAt` timestamp NOT NULL DEFAULT (now()),
	`updatedAt` timestamp NOT NULL DEFAULT (now()) ON UPDATE CURRENT_TIMESTAMP,
	CONSTRAINT `sms_templates_id` PRIMARY KEY(`id`)
);
