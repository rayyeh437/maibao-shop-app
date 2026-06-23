CREATE TABLE `referral_reward_configs` (
	`id` int AUTO_INCREMENT NOT NULL,
	`name` varchar(100) NOT NULL,
	`description` text,
	`rewardType` enum('points','coupon') NOT NULL,
	`rewardValue` int NOT NULL,
	`rewardFor` enum('referrer','referee') NOT NULL,
	`couponCode` varchar(100),
	`couponType` enum('app','myship'),
	`validityDays` int DEFAULT 30,
	`isActive` int DEFAULT 1,
	`createdAt` timestamp NOT NULL DEFAULT (now()),
	`updatedAt` timestamp NOT NULL DEFAULT (now()) ON UPDATE CURRENT_TIMESTAMP,
	CONSTRAINT `referral_reward_configs_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE TABLE `referrals` (
	`id` int AUTO_INCREMENT NOT NULL,
	`referrerId` int NOT NULL,
	`refereeId` int NOT NULL,
	`referralCode` varchar(20) NOT NULL,
	`referralLink` varchar(500),
	`status` enum('pending','completed','expired') DEFAULT 'pending',
	`referrerRewardId` int,
	`refereeRewardId` int,
	`completedAt` timestamp,
	`expiryDate` timestamp,
	`createdAt` timestamp NOT NULL DEFAULT (now()),
	`updatedAt` timestamp NOT NULL DEFAULT (now()) ON UPDATE CURRENT_TIMESTAMP,
	CONSTRAINT `referrals_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE TABLE `user_referral_stats` (
	`id` int AUTO_INCREMENT NOT NULL,
	`userId` int NOT NULL,
	`totalReferrals` int DEFAULT 0,
	`successfulReferrals` int DEFAULT 0,
	`totalReferralRewards` int DEFAULT 0,
	`createdAt` timestamp NOT NULL DEFAULT (now()),
	`updatedAt` timestamp NOT NULL DEFAULT (now()) ON UPDATE CURRENT_TIMESTAMP,
	CONSTRAINT `user_referral_stats_id` PRIMARY KEY(`id`),
	CONSTRAINT `user_referral_stats_userId_unique` UNIQUE(`userId`)
);
