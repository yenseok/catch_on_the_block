-- ============================================
-- Database Dump for Twenty Project
-- Generated from Entity Analysis
-- ============================================

SET FOREIGN_KEY_CHECKS = 0;

-- ============================================
-- Table: users
-- ============================================
DROP TABLE IF EXISTS `users`;
CREATE TABLE `users` (
  `id` BIGINT NOT NULL AUTO_INCREMENT,
  `username` VARCHAR(50) NOT NULL UNIQUE,
  `email` VARCHAR(100) NOT NULL UNIQUE,
  `password` VARCHAR(255) NOT NULL,
  `wallet_address` VARCHAR(42) UNIQUE,
  `private_key_encrypted` VARCHAR(200),
  `token_balance` DECIMAL(65,0) DEFAULT 0,
  `is_active` BOOLEAN NOT NULL DEFAULT TRUE,
  `created_at` DATETIME NOT NULL,
  `updated_at` DATETIME,
  PRIMARY KEY (`id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

-- Sample data for users
INSERT INTO `users` (`username`, `email`, `password`, `wallet_address`, `token_balance`, `is_active`, `created_at`, `updated_at`) VALUES
('user1', 'user1@example.com', '$2a$10$encrypted_password_hash_1', '0x1234567890123456789012345678901234567890', 1000, TRUE, NOW(), NOW()),
('user2', 'user2@example.com', '$2a$10$encrypted_password_hash_2', '0x0987654321098765432109876543210987654321', 2500, TRUE, NOW(), NOW()),
('user3', 'user3@example.com', '$2a$10$encrypted_password_hash_3', '0xabcdef1234567890abcdef1234567890abcdef12', 500, TRUE, NOW(), NOW());

-- ============================================
-- Table: user_animals
-- ============================================
DROP TABLE IF EXISTS `user_animals`;
CREATE TABLE `user_animals` (
  `id` BIGINT NOT NULL AUTO_INCREMENT,
  `user_id` BIGINT,
  `animal_image_id` BIGINT,
  `is_nft` BOOLEAN DEFAULT FALSE,
  PRIMARY KEY (`id`),
  KEY `idx_user_animals_user_id` (`user_id`),
  KEY `idx_user_animals_animal_image_id` (`animal_image_id`),
  CONSTRAINT `fk_user_animals_animal_image` FOREIGN KEY (`animal_image_id`) REFERENCES `animal_images` (`id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

-- ============================================
-- Table: items
-- ============================================
DROP TABLE IF EXISTS `items`;
CREATE TABLE `items` (
  `id` BIGINT NOT NULL AUTO_INCREMENT,
  `name` VARCHAR(100) NOT NULL,
  `explanation` TEXT,
  `price` DECIMAL(65,0) NOT NULL,
  `available` BOOLEAN NOT NULL DEFAULT TRUE,
  `seller_id` BIGINT NOT NULL,
  `registered_at` DATETIME NOT NULL,
  `updated_at` DATETIME,
  `sales_count` BIGINT NOT NULL DEFAULT 0,
  `model_file_url` VARCHAR(500) NOT NULL,
  PRIMARY KEY (`id`),
  KEY `idx_items_seller_id` (`seller_id`),
  KEY `idx_items_available` (`available`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

-- Sample data for items
INSERT INTO `items` (`name`, `explanation`, `price`, `available`, `seller_id`, `registered_at`, `updated_at`, `sales_count`, `model_file_url`) VALUES
('3D Cat Model', 'Realistic 3D cat model with animations', 100, TRUE, 1, NOW(), NOW(), 5, 'storage.example.com/models/item1.glb'),
('Fantasy Dragon', 'Majestic dragon model for games', 500, TRUE, 2, NOW(), NOW(), 12, 'storage.example.com/models/item2.glb'),
('Modern Chair', 'Contemporary furniture design', 75, TRUE, 1, NOW(), NOW(), 8, 'storage.example.com/models/item3.glb'),
('Spaceship Model', 'Futuristic spaceship with detailed textures', 300, FALSE, 3, NOW(), NOW(), 3, 'storage.example.com/models/item4.glb'),
('Tree Pack', 'Collection of realistic tree models', 150, TRUE, 2, NOW(), NOW(), 20, 'storage.example.com/models/item5.zip');

-- ============================================
-- Table: purchases
-- ============================================
DROP TABLE IF EXISTS `purchases`;
CREATE TABLE `purchases` (
  `id` BIGINT NOT NULL,
  `item_id` BIGINT NOT NULL,
  `buyer_id` BIGINT NOT NULL,
  `seller_id` BIGINT NOT NULL,
  `price` DECIMAL(65,0) NOT NULL,
  `created_at` DATETIME NOT NULL,
  `updated_at` DATETIME,
  `completed_at` DATETIME,
  PRIMARY KEY (`id`),
  KEY `idx_purchases_item_id` (`item_id`),
  KEY `idx_purchases_buyer_id` (`buyer_id`),
  KEY `idx_purchases_seller_id` (`seller_id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

-- Sample data for purchases
INSERT INTO `purchases` (`id`, `item_id`, `buyer_id`, `seller_id`, `price`, `created_at`, `updated_at`, `completed_at`) VALUES
(1001, 1, 2, 1, 100, NOW() - INTERVAL 5 DAY, NOW() - INTERVAL 5 DAY, NOW() - INTERVAL 5 DAY),
(1002, 2, 3, 2, 500, NOW() - INTERVAL 3 DAY, NOW() - INTERVAL 3 DAY, NOW() - INTERVAL 3 DAY),
(1003, 3, 2, 1, 75, NOW() - INTERVAL 2 DAY, NOW() - INTERVAL 2 DAY, NOW() - INTERVAL 2 DAY),
(1004, 5, 1, 2, 150, NOW() - INTERVAL 1 DAY, NOW() - INTERVAL 1 DAY, NOW() - INTERVAL 1 DAY),
(1005, 2, 1, 2, 500, NOW() - INTERVAL 1 HOUR, NOW() - INTERVAL 1 HOUR, NOW() - INTERVAL 1 HOUR);

-- ============================================
-- Table: market_inventory
-- ============================================
DROP TABLE IF EXISTS `market_inventory`;
CREATE TABLE `market_inventory` (
  `id` BIGINT NOT NULL AUTO_INCREMENT,
  `user_id` BIGINT NOT NULL,
  `item_id` BIGINT NOT NULL,
  `purchase_id` BIGINT NOT NULL,
  `purchased_at` DATETIME NOT NULL,
  PRIMARY KEY (`id`),
  KEY `idx_market_inventory_user_id` (`user_id`),
  KEY `idx_market_inventory_item_id` (`item_id`),
  KEY `idx_market_inventory_purchase_id` (`purchase_id`),
  CONSTRAINT `fk_market_inventory_item` FOREIGN KEY (`item_id`) REFERENCES `items` (`id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

-- Sample data for market_inventory
INSERT INTO `market_inventory` (`user_id`, `item_id`, `purchase_id`, `purchased_at`) VALUES
(2, 1, 1001, NOW() - INTERVAL 5 DAY),
(3, 2, 1002, NOW() - INTERVAL 3 DAY),
(2, 3, 1003, NOW() - INTERVAL 2 DAY),
(1, 5, 1004, NOW() - INTERVAL 1 DAY),
(1, 2, 1005, NOW() - INTERVAL 1 HOUR);

SET FOREIGN_KEY_CHECKS = 1;

-- ============================================
-- Useful Queries for Development
-- ============================================

-- Get user's token balance
-- SELECT username, token_balance FROM users WHERE id = 1;

-- Get user's purchased items
-- SELECT u.username, i.name, mi.purchased_at
-- FROM market_inventory mi
-- JOIN users u ON mi.user_id = u.id
-- JOIN items i ON mi.item_id = i.id
-- WHERE u.id = 1;

-- Get seller's sales summary
-- SELECT u.username as seller, i.name, COUNT(p.id) as total_sales, SUM(p.price) as total_revenue
-- FROM purchases p
-- JOIN users u ON p.seller_id = u.id
-- JOIN items i ON p.item_id = i.id
-- WHERE p.completed_at IS NOT NULL
-- GROUP BY u.id, i.id;

-- Get most popular items
-- SELECT i.name, i.sales_count, i.price
-- FROM items i
-- ORDER BY i.sales_count DESC
-- LIMIT 10;
