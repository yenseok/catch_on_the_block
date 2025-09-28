-- Users 더미 데이터 (이미 있으면 갱신하지 않음)
INSERT INTO users (username, email, password, wallet_address, private_key_encrypted, token_balance, is_active, created_at, updated_at) VALUES
                                                                                                                                           ('ssafy1', 'ssafy1@gmail.com', 'ssafy1', '0x1234567890123456789012345678901234567890', 'encrypted_key_1', 10000, true, NOW(), NOW()),
                                                                                                                                           ('ssafy2', 'ssafy2@gmail.com', 'ssafy2', '0x2345678901234567890123456789012345678901', 'encrypted_key_2', 50000, true, NOW(), NOW()),
                                                                                                                                           ('ssafy3', 'ssafy3@gmail.com', 'ssafy3', '0x3456789012345678901234567890123456789012', 'encrypted_key_3', 75000, true, NOW(), NOW()),
                                                                                                                                           ('ssafy4', 'ssafy4@gmail.com', 'ssafy4', '0x4567890123456789012345678901234567890123', 'encrypted_key_4', 20000, true, NOW(), NOW()),
                                                                                                                                           ('ssafy5', 'ssafy5@gmail.com', 'ssafy5', '0x5678901234567890123456789012345678901234', 'encrypted_key_5', 30000, true, NOW(), NOW())
    ON DUPLICATE KEY UPDATE email = VALUES(email);

-- Items 더미 데이터 (이름-설명 맞춤, 멱등 처리)
INSERT INTO items (name, explanation, price, available, seller_id, registered_at, updated_at, sales_count, model_file_url) VALUES
                                                                                                                               ('kangaroo', 'Adorable kangaroo 3D model with detailed textures. Perfect for children games and educational content.', 120, true, 2, NOW(), NOW(), 8, 'storage/models/item1.glb'),
                                                                                                                               ('bullDog', 'High-quality bulldog 3D model with realistic textures and animations.', 85, true, 2, NOW(), NOW(), 3, 'storage/models/item2.glb'),
                                                                                                                               ('dog', 'Expressive dog model with companion-ready animations.', 150, true, 2, NOW(), NOW(), 5, 'storage/models/item3.glb'),
                                                                                                                               ('lynx', 'Simple and charming lynx model perfect for casual games and avatar systems.', 90, true, 2, NOW(), NOW(), 12, 'storage/models/item4.glb'),
                                                                                                                               ('buffalo', 'Beautiful buffalo model with natural forest creature aesthetics and graceful poses.', 200, true, 2, NOW(), NOW(), 2, 'storage/models/item5.glb'),
                                                                                                                               ('rabbit', 'Cute rabbit model with expressive features and hopping animations.', 110, true, 2, NOW(), NOW(), 7, 'storage/models/item6.glb')
    ON DUPLICATE KEY UPDATE name = VALUES(name);
