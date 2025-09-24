-- 테스트용 사용자 데이터
INSERT INTO users (id, username, email, wallet_address, private_key_encrypted, token_balance, is_active, created_at, updated_at)
VALUES
(1, 'testuser1', 'test1@example.com', '0x1234567890123456789012345678901234567890', 'encrypted_key_1', 1000000000000000000000, true, NOW(), NOW()),
(2, 'testuser2', 'test2@example.com', '0x2345678901234567890123456789012345678901', 'encrypted_key_2', 500000000000000000000, true, NOW(), NOW())
ON DUPLICATE KEY UPDATE
username=VALUES(username),
email=VALUES(email),
wallet_address=VALUES(wallet_address);

-- 테스트용 아이템 데이터
INSERT INTO items (id, blockchain_item_id, name, explanation, price, available, seller_id, seller_address, sales_count, registered_at, updated_at)
VALUES
(1, 1, 'Test Item 1', 'This is a test item', 100000000000000000000, true, 1, '0x1234567890123456789012345678901234567890', 0, NOW(), NOW()),
(2, 2, 'Test Item 2', 'Another test item', 200000000000000000000, true, 2, '0x2345678901234567890123456789012345678901', 1, NOW(), NOW())
ON DUPLICATE KEY UPDATE
name=VALUES(name),
explanation=VALUES(explanation),
price=VALUES(price);

-- 테스트용 구매 데이터
INSERT INTO purchases (id, blockchain_transaction_id, item_id, buyer_id, buyer_address, seller_id, seller_address, price, state, purchase_tx_hash, created_at, updated_at)
VALUES
(1, 1, 2, 1, '0x1234567890123456789012345678901234567890', 2, '0x2345678901234567890123456789012345678901', 200000000000000000000, 'PURCHASED', '0xabcdef1234567890', NOW(), NOW()),
(2, 2, 1, 2, '0x2345678901234567890123456789012345678901', 1, '0x1234567890123456789012345678901234567890', 100000000000000000000, 'COMPLETED', '0xabcdef1234567891', NOW(), NOW())
ON DUPLICATE KEY UPDATE
state=VALUES(state),
price=VALUES(price);
