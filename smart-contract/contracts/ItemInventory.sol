// SPDX-License-Identifier: SEE LICENSE IN LICENSE
pragma solidity ^0.8.21;

import "@openzeppelin/contracts/access/Ownable.sol";
import "@openzeppelin/contracts/token/ERC20/IERC20.sol";


/**  
 * @title ItemInventory
 * 판매 가능한 상품 정보를 저장, 업데이트 하고 
 * 구매 발생 시 에스크로를 생성하는 스마트 컨트랙트 
 * @notice 아래의 변수와 함수를 활용하거나 변경하여 구현한다. 
 */
contract ItemInventory is Ownable {

    struct Item {
        string name;
        string explanation;
        uint256 price;          // CTB 토큰 단위 (wei)
        bool available;      // 판매 가능 여부
        address seller;
        uint256 registeredAt;
        uint256 updatedAt;
        uint256 salesCount;
        string glbFileHash;     // GLB 파일의 해시값 (IPFS 해시 또는 파일 해시)
        string imageUrl;        // 미리보기 이미지 URL
    }

    // 아이템 ID 카운터
    uint256 private _itemIdCounter;

    // 아이템 저장소: itemId => Item
    mapping(uint256 => Item) public items;

    // 판매자별 아이템 목록: seller => itemId[]
    mapping(address => uint256[]) public sellerItems;

    // Escrow 컨트랙트 주소
    address public escrowAddress;

    // Token 컨트랙트 인터페이스
    IERC20 public tokenContract;

    constructor(address _tokenAddress) Ownable(msg.sender) {
        _itemIdCounter = 1; // 1부터 시작
        tokenContract = IERC20(_tokenAddress);
    }

    /**
     * @dev Escrow 컨트랙트 주소 설정 (관리자만)
     * @param _escrowAddress Escrow 컨트랙트 주소
     */
    function setEscrowAddress(address _escrowAddress) external onlyOwner {
        require(_escrowAddress != address(0), "Invalid escrow address");
        escrowAddress = _escrowAddress;
    }

    // 이벤트 정의
    event ItemRegistered(
        uint256 indexed itemId,
        address indexed seller,
        string name,
        string explanation,
        uint256 price,
        string glbFileHash,
        string imageUrl,
        uint256 registeredAt
    );

    event ItemUpdated(
        uint256 indexed itemId,
        string name,
        string explanation,
        uint256 price,
        bool available,
        uint256 updatedAt
    );

    /**
     * @dev 새 아이템 등록
     * @param name 상품명
     * @param explanation 상품 설명
     * @param price 가격 (CTB wei 단위)
     * @return itemId 생성된 아이템 ID
     */
    function registerItem(
        string memory name,
        string memory explanation,
        uint256 price,
        string memory glbFileHash,
        string memory imageUrl
    ) external returns (uint256 itemId) {
        require(bytes(name).length > 0, "Name cannot be empty");
        require(price > 0, "Price must be greater than 0");
        require(bytes(glbFileHash).length > 0, "GLB file hash cannot be empty");

        itemId = _itemIdCounter++; // ID 생성 및 증가

        items[itemId] = Item({
            name: name,
            explanation: explanation,
            price: price,
            available: true,
            seller: msg.sender,
            registeredAt: block.timestamp,
            updatedAt: block.timestamp,
            salesCount: 0,
            glbFileHash: glbFileHash,
            imageUrl: imageUrl
        });

        sellerItems[msg.sender].push(itemId);

        emit ItemRegistered(
            itemId,
            msg.sender,
            name,
            explanation,
            price,
            glbFileHash,
            imageUrl,
            block.timestamp
        );
    }

    /**
     * @dev 아이템 정보 수정
     * @param itemId 수정할 아이템 ID
     * @param name 상품명
     * @param explanation 상품 설명
     * @param price 가격 (CTB wei 단위)
     * @param available 판매 가능 여부
     */
    function updateItem(
        uint256 itemId,
        string memory name,
        string memory explanation,
        uint256 price,
        bool available
    ) external {
        require(items[itemId].seller != address(0), "Item does not exist");
        require(items[itemId].seller == msg.sender, "Only seller can update");
        require(bytes(name).length > 0, "Name cannot be empty");
        require(price > 0, "Price must be greater than 0");

        Item storage item = items[itemId];
        item.name = name;
        item.explanation = explanation;
        item.price = price;
        item.available = available;
        item.updatedAt = block.timestamp;

        emit ItemUpdated(
            itemId,
            name,
            explanation,
            price,
            available,
            block.timestamp
        );
    }

    // 구매 이벤트
    event ItemPurchased(
        uint256 indexed itemId,
        address indexed buyer,
        address indexed seller,
        uint256 transactionId,
        uint256 price
    );

    /**
     * @dev 아이템 구매
     * @param itemId 구매할 아이템 ID
     */
    function purchaseItem(uint256 itemId) external returns (uint256 transactionId) {
        Item storage item = items[itemId];

        require(item.seller != address(0), "Item does not exist");
        require(item.available, "Item not available");
        require(item.seller != msg.sender, "Cannot buy your own item");
        require(escrowAddress != address(0), "Escrow not set");

        // 구매자가 토큰을 approve 했는지 확인
        require(
            tokenContract.allowance(msg.sender, escrowAddress) >= item.price,
            "Insufficient token allowance"
        );

        // Escrow에 거래 생성
        Escrow escrow = Escrow(escrowAddress);
        transactionId = escrow.createTransaction(
            itemId,
            msg.sender,
            item.seller,
            item.price
        );

        // 아이템 상태 업데이트 (무제한 판매이므로 available은 변경하지 않음)
        // item.available = false;
        item.salesCount++;
        item.updatedAt = block.timestamp;

        emit ItemPurchased(itemId, msg.sender, item.seller, transactionId, item.price);
    }

    /**
     * @dev 거래 완료 처리
     * @param transactionId 거래 ID
     */
    function completeTransaction(uint256 transactionId) external onlyOwner {
        require(escrowAddress != address(0), "Escrow not set");
        Escrow escrow = Escrow(escrowAddress);
        escrow.completeTransaction(transactionId);
    }

    /**
     * @dev 거래 환불 처리
     * @param transactionId 거래 ID
     * @param itemId 아이템 ID
     */
    function refundTransaction(uint256 transactionId, uint256 itemId) external onlyOwner {
        require(escrowAddress != address(0), "Escrow not set");

        // 아이템 다시 판매 가능하도록
        Item storage item = items[itemId];
        item.available = true;
        item.salesCount--;
        item.updatedAt = block.timestamp;

        Escrow escrow = Escrow(escrowAddress);
        escrow.refundTransaction(transactionId);
    }
}


/**
 * @title Escrow
 * 구매 발생 시 ItemInventory에 의해 생성되며 스마트 컨트랙트
 * 조건에 따라 상태를 변경하며 구매의 자동 지불, 이력 추가를 이행한다.
 * @notice 아래의 변수와 함수를 활용하거나 변경하여 구현한다.
 */
contract Escrow {
    enum State {
        Purchased,
        Paid,
        Sent,
        Completed,
        Cancelled
    }

    struct Transaction {
        uint256 itemId;
        address buyer;
        address seller;
        uint256 amount;        // CTB 토큰 금액
        State status;
        uint256 createdAt;
        uint256 completedAt;
    }

    // 거래 ID 카운터
    uint256 private _transactionIdCounter;

    // 거래 저장소: transactionId => Transaction
    mapping(uint256 => Transaction) public transactions;

    // ItemInventory 컨트랙트 주소
    address public itemInventoryAddress;

    // Token 컨트랙트 인터페이스
    IERC20 public tokenContract;

    // 이벤트
    event TransactionCreated(
        uint256 indexed transactionId,
        uint256 indexed itemId,
        address indexed buyer,
        address seller,
        uint256 amount
    );

    event TransactionCompleted(
        uint256 indexed transactionId,
        uint256 indexed itemId,
        address buyer,
        address seller,
        uint256 amount
    );

    event TransactionCancelled(
        uint256 indexed transactionId,
        uint256 indexed itemId,
        address buyer,
        uint256 amount
    );

    modifier onlyItemInventory() {
        require(msg.sender == itemInventoryAddress, "Only ItemInventory can call");
        _;
    }

    constructor(address _tokenAddress, address _itemInventoryAddress) {
        tokenContract = IERC20(_tokenAddress);
        itemInventoryAddress = _itemInventoryAddress;
        _transactionIdCounter = 1;
    }

    /**
     * @dev 새 거래 생성
     * @param itemId 아이템 ID
     * @param buyer 구매자 주소
     * @param seller 판매자 주소
     * @param amount 거래 금액
     * @return transactionId 생성된 거래 ID
     */
    function createTransaction(
        uint256 itemId,
        address buyer,
        address seller,
        uint256 amount
    ) external onlyItemInventory returns (uint256 transactionId) {
        require(buyer != address(0), "Invalid buyer address");
        require(seller != address(0), "Invalid seller address");
        require(amount > 0, "Amount must be greater than 0");

        // 구매자로부터 토큰 전송받기
        require(
            tokenContract.transferFrom(buyer, address(this), amount),
            "Token transfer failed"
        );

        transactionId = _transactionIdCounter++;

        transactions[transactionId] = Transaction({
            itemId: itemId,
            buyer: buyer,
            seller: seller,
            amount: amount,
            status: State.Purchased,
            createdAt: block.timestamp,
            completedAt: 0
        });

        emit TransactionCreated(transactionId, itemId, buyer, seller, amount);
    }

    /**
     * @dev 거래 완료 (판매자에게 지급)
     * @param transactionId 거래 ID
     */
    function completeTransaction(uint256 transactionId) external onlyItemInventory {
        Transaction storage txn = transactions[transactionId];
        require(txn.status == State.Purchased, "Transaction not pending");

        // 판매자에게 토큰 전송
        require(
            tokenContract.transfer(txn.seller, txn.amount),
            "Token transfer to seller failed"
        );

        txn.status = State.Completed;
        txn.completedAt = block.timestamp;

        emit TransactionCompleted(
            transactionId,
            txn.itemId,
            txn.buyer,
            txn.seller,
            txn.amount
        );
    }

    /**
     * @dev 거래 환불 (구매자에게 반환)
     * @param transactionId 거래 ID
     */
    function refundTransaction(uint256 transactionId) external onlyItemInventory {
        Transaction storage txn = transactions[transactionId];
        require(txn.status == State.Purchased, "Transaction not pending");

        // 구매자에게 토큰 반환
        require(
            tokenContract.transfer(txn.buyer, txn.amount),
            "Token refund failed"
        );

        txn.status = State.Cancelled;
        txn.completedAt = block.timestamp;

        emit TransactionCancelled(transactionId, txn.itemId, txn.buyer, txn.amount);
    }

    /**
     * @dev 거래 상태 조회
     * @param transactionId 거래 ID
     * @return Transaction 구조체
     */
    function getTransaction(uint256 transactionId)
        external
        view
        returns (Transaction memory)
    {
        return transactions[transactionId];
    }
}

