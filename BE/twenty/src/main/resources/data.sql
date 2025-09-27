
INSERT INTO users (username, email, password, wallet_address, private_key_encrypted, token_balance, is_active, created_at, updated_at) VALUES
('ssafy1', 'ssafy1@gmail.com', 'ssafy1', '0x1234567890123456789012345678901234567890', 'encrypted_key_1', 10000, true, NOW(), NOW()),
('ssafy2', 'ssafy2@gmail.com', 'ssafy2', '0x2345678901234567890123456789012345678901', 'encrypted_key_2', 50000, true, NOW(), NOW()),
('ssafy3', 'ssafy3@gmail.com', 'ssafy3', '0x3456789012345678901234567890123456789012', 'encrypted_key_3', 75000, true, NOW(), NOW()),
('ssafy4', 'ssafy4@gmail.com', 'ssafy4', '0x4567890123456789012345678901234567890123', 'encrypted_key_4', 20000, true, NOW(), NOW()),
('ssafy5', 'ssafy5@gmail.com', 'ssafy5', '0x5678901234567890123456789012345678901234', 'encrypted_key_5', 30000, true, NOW(), NOW());


INSERT INTO items (name, explanation, price, available, seller_id, registered_at, updated_at, sales_count, model_file_url) VALUES
('Baby Elephant Model', 'Adorable baby elephant 3D model with detailed textures. Perfect for children games and educational content.', 120, true, 1, NOW(), NOW(), 8, '/storage/models/BabyElephant.glb'),
('Vintage Bike', 'Classic vintage bicycle model with realistic details and weathered textures.', 85, true, 2, NOW(), NOW(), 3, '/storage/models/bike.glb'),
('Desert Camel', 'Realistic camel model with authentic desert animal features and animations.', 150, true, 3, NOW(), NOW(), 5, '/storage/models/camel.glb'),
('Cute Cat Model', 'Simple and charming cat model perfect for casual games and avatar systems.', 90, true, 1, NOW(), NOW(), 12, '/storage/models/cat.glb'),
('Forest Deer', 'Beautiful deer model with natural forest creature aesthetics and graceful poses.', 200, true, 4, NOW(), NOW(), 2, '/storage/models/deer_demo.glb'),
('Loyal Dog Companion', 'High-quality dog model with expressive features and companion-ready animations.', 110, true, 2, NOW(), NOW(), 7, '/storage/models/dog2.glb'),
('Mythical Dragon', 'Epic fantasy dragon with detailed scales and magical aura effects.', 300, true, 5, NOW(), NOW(), 1, '/storage/models/dragon.glb'),
('Noble Horse', 'Majestic horse model with realistic anatomy and galloping animations.', 180, true, 3, NOW(), NOW(), 4, '/storage/models/horse.glb'),
('Phoenix Fire Bird', 'Legendary phoenix with fire effects and mythical creature animations.', 250, false, 4, NOW(), NOW(), 0, '/storage/models/phoenix.glb'),
('Combat Rifle', 'Military-grade rifle model with detailed textures and tactical accessories.', 75, true, 1, NOW(), NOW(), 15, '/storage/models/rifle.glb'),
('Magic Staff', 'Enchanted wizard staff with mystical gems and magical particle effects.', 140, true, 5, NOW(), NOW(), 6, '/storage/models/staff.glb'),
('Knight Sword', 'Medieval knight sword with ornate handle and battle-worn blade details.', 95, true, 2, NOW(), NOW(), 9, '/storage/models/sword.glb');
