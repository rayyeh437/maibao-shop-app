ALTER TABLE `orders` ADD `transferAmount` int;--> statement-breakpoint
ALTER TABLE `orders` ADD `paymentStatus` enum('awaiting_payment','payment_submitted','payment_verified','payment_rejected') DEFAULT 'awaiting_payment';--> statement-breakpoint
ALTER TABLE `orders` ADD `bankLastFiveDigits` varchar(5);--> statement-breakpoint
ALTER TABLE `orders` ADD `paymentTime` varchar(100);--> statement-breakpoint
ALTER TABLE `orders` ADD `paymentSubmittedAt` timestamp;--> statement-breakpoint
ALTER TABLE `orders` ADD `paymentVerifiedAt` timestamp;