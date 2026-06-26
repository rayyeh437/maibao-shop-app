CREATE TABLE `sms_logs` (
	`id` int AUTO_INCREMENT NOT NULL,
	`phoneNumber` varchar(20) NOT NULL,
	`content` text NOT NULL,
	`type` enum('otp','order','promo','notification') NOT NULL,
	`status` enum('pending','sent','failed','delivered') NOT NULL DEFAULT 'pending',
	`failureReason` text,
	`apiResponse` text,
	`smsId` varchar(100),
	`userId` int,
	`orderId` int,
	`sentAt` timestamp,
	`deliveredAt` timestamp,
	`createdAt` timestamp NOT NULL DEFAULT (now()),
	`updatedAt` timestamp NOT NULL DEFAULT (now()) ON UPDATE CURRENT_TIMESTAMP,
	CONSTRAINT `sms_logs_id` PRIMARY KEY(`id`)
);
