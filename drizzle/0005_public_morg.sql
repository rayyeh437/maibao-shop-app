ALTER TABLE `users` ADD `memberCode` varchar(10);--> statement-breakpoint
ALTER TABLE `users` ADD CONSTRAINT `users_memberCode_unique` UNIQUE(`memberCode`);