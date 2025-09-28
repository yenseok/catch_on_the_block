// SPDX-License-Identifier: MIT
pragma solidity ^0.8.21;

import "@openzeppelin/contracts/access/Ownable.sol";

contract PurchaseRecord is Ownable {

    struct Purchase {
        uint256 purchaseId;      // DB의 purchase ID
        uint256 itemId;          // 아이템 ID
        address buyer;           // 구매자 주소 (실제로는 admin 주소)
        address seller;          // 판매자 주소 (실제로는 admin 주소)
        uint256 buyerId;         // DB의 구매자 ID
        uint256 sellerId;        // DB의 판매자 ID
        uint256 price;           // 구매 가격 (CTB 단위)
        uint256 timestamp;       // 구매 시간
        string itemName;         // 아이템 이름
    }

    // 구매 기록 저장
    mapping(uint256 => Purchase) public purchases;

    // 사용자별 구매 내역 (DB ID 기준)
    mapping(uint256 => uint256[]) public userPurchases;

    // 총 구매 건수
    uint256 public totalPurchases = 0;

    // 구매 기록 이벤트
    event PurchaseRecorded(
        uint256 indexed purchaseId,
        uint256 indexed itemId,
        uint256 indexed buyerId,
        uint256 sellerId,
        uint256 price,
        string itemName,
        uint256 timestamp
    );

    constructor() Ownable(msg.sender) {}

    /**
     * @dev 구매 기록을 블록체인에 저장
     * @param _purchaseId DB의 purchase ID
     * @param _itemId 아이템 ID
     * @param _buyerId DB의 구매자 ID
     * @param _sellerId DB의 판매자 ID
     * @param _price 구매 가격
     * @param _itemName 아이템 이름
     */
    function recordPurchase(
        uint256 _purchaseId,
        uint256 _itemId,
        uint256 _buyerId,
        uint256 _sellerId,
        uint256 _price,
        string memory _itemName
    ) public onlyOwner {
        require(_purchaseId > 0, "Invalid purchase ID");
        require(purchases[_purchaseId].purchaseId == 0, "Purchase already recorded");

        Purchase memory newPurchase = Purchase({
            purchaseId: _purchaseId,
            itemId: _itemId,
            buyer: msg.sender,  // admin 주소
            seller: msg.sender, // admin 주소 (실제 구매는 DB에서 관리)
            buyerId: _buyerId,
            sellerId: _sellerId,
            price: _price,
            timestamp: block.timestamp,
            itemName: _itemName
        });

        purchases[_purchaseId] = newPurchase;
        userPurchases[_buyerId].push(_purchaseId);
        totalPurchases++;

        emit PurchaseRecorded(
            _purchaseId,
            _itemId,
            _buyerId,
            _sellerId,
            _price,
            _itemName,
            block.timestamp
        );
    }

    /**
     * @dev 특정 구매 기록 조회
     * @param _purchaseId 구매 ID
     */
    function getPurchase(uint256 _purchaseId) public view returns (
        uint256 purchaseId,
        uint256 itemId,
        address buyer,
        address seller,
        uint256 buyerId,
        uint256 sellerId,
        uint256 price,
        uint256 timestamp,
        string memory itemName
    ) {
        require(purchases[_purchaseId].purchaseId != 0, "Purchase not found");
        Purchase memory purchase = purchases[_purchaseId];
        return (
            purchase.purchaseId,
            purchase.itemId,
            purchase.buyer,
            purchase.seller,
            purchase.buyerId,
            purchase.sellerId,
            purchase.price,
            purchase.timestamp,
            purchase.itemName
        );
    }

    /**
     * @dev 사용자의 구매 내역 조회
     * @param _buyerId 구매자 ID
     */
    function getUserPurchases(uint256 _buyerId) public view returns (uint256[] memory) {
        return userPurchases[_buyerId];
    }

    /**
     * @dev 사용자의 구매 건수 조회
     * @param _buyerId 구매자 ID
     */
    function getUserPurchaseCount(uint256 _buyerId) public view returns (uint256) {
        return userPurchases[_buyerId].length;
    }

    /**
     * @dev 최근 구매 내역 조회 (페이징)
     * @param _offset 시작 위치
     * @param _limit 조회 개수
     */
    function getRecentPurchases(uint256 _offset, uint256 _limit)
        public view returns (Purchase[] memory) {
        require(_offset < totalPurchases, "Offset out of range");

        uint256 end = _offset + _limit;
        if (end > totalPurchases) {
            end = totalPurchases;
        }

        uint256 length = end - _offset;
        Purchase[] memory result = new Purchase[](length);

        for (uint256 i = 0; i < length; i++) {
            uint256 purchaseId = totalPurchases - _offset - i;
            if (purchases[purchaseId].purchaseId != 0) {
                result[i] = purchases[purchaseId];
            }
        }

        return result;
    }
}