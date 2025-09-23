# 스마트 컨트랙트 API 레퍼런스 (Spring Boot)

## 📋 목차
1. [Token Contract API](#token-contract-api)
2. [ItemInventory Contract API](#iteminventory-contract-api)
3. [Escrow Contract API](#escrow-contract-api)
4. [이벤트 스키마](#이벤트-스키마)

---

## Token Contract API

### 1. 토큰 정보 조회

#### `name()`
**설명:** 토큰 이름 조회
**타입:** View (읽기 전용)
**요청:**
```java
Function function = new Function(
    "name",
    Collections.emptyList(),
    Arrays.asList(new TypeReference<Utf8String>() {})
);

String encodedFunction = FunctionEncoder.encode(function);

EthCall response = web3j.ethCall(
    Transaction.createEthCallTransaction(null, tokenAddress, encodedFunction),
    DefaultBlockParameterName.LATEST
).send();

List<Type> result = FunctionReturnDecoder.decode(
    response.getValue(),
    function.getOutputParameters()
);

String name = (String) result.get(0).getValue();
```

**파라미터:** 없음
**응답:**
```java
"CatchBlock"  // String
```

---

#### `symbol()`
**설명:** 토큰 심볼 조회
**타입:** View
**요청:**
```java
Function function = new Function(
    "symbol",
    Collections.emptyList(),
    Arrays.asList(new TypeReference<Utf8String>() {})
);
// ... (동일한 ethCall 패턴)
```

**파라미터:** 없음
**응답:**
```java
"CTB"  // String
```

---

#### `decimals()`
**설명:** 토큰 소수점 자리수
**타입:** View
**요청:**
```java
Function function = new Function(
    "decimals",
    Collections.emptyList(),
    Arrays.asList(new TypeReference<Uint8>() {})
);
// ... (동일한 ethCall 패턴)
```

**파라미터:** 없음
**응답:**
```java
BigInteger.valueOf(18)  // uint8
```

---

#### `totalSupply()`
**설명:** 총 발행량 조회
**타입:** View
**요청:**
```java
Function function = new Function(
    "totalSupply",
    Collections.emptyList(),
    Arrays.asList(new TypeReference<Uint256>() {})
);
// ... (동일한 ethCall 패턴)
BigInteger totalSupply = (BigInteger) result.get(0).getValue();
```

**파라미터:** 없음
**응답:**
```java
new BigInteger("1000000000000000000000000")  // uint256 (wei 단위)
// 1,000,000 CTB = 1000000 * 10^18 wei
```

---

#### `balanceOf(address)`
**설명:** 특정 주소의 토큰 잔액 조회
**타입:** View
**요청:**
```java
Function function = new Function(
    "balanceOf",
    Arrays.asList(new Address(accountAddress)),
    Arrays.asList(new TypeReference<Uint256>() {})
);

String encodedFunction = FunctionEncoder.encode(function);

EthCall response = web3j.ethCall(
    Transaction.createEthCallTransaction(null, tokenAddress, encodedFunction),
    DefaultBlockParameterName.LATEST
).send();

List<Type> result = FunctionReturnDecoder.decode(
    response.getValue(),
    function.getOutputParameters()
);

BigInteger balance = (BigInteger) result.get(0).getValue();
```

**파라미터:**
| 이름 | 타입 | 설명 |
|------|------|------|
| account | String | 조회할 지갑 주소 (0x...) |

**응답:**
```java
new BigInteger("100000000000000000000")  // uint256 (wei 단위)
// 100 CTB = 100 * 10^18 wei
```

---

### 2. 토큰 전송

#### `transfer(to, amount)`
**설명:** 토큰 전송
**타입:** Transaction
**권한:** 누구나
**요청:**
```java
Function function = new Function(
    "transfer",
    Arrays.asList(
        new Address(toAddress),
        new Uint256(amount)
    ),
    Collections.emptyList()
);

String encodedFunction = FunctionEncoder.encode(function);

EthGetTransactionCount txCount = web3j.ethGetTransactionCount(
    fromAddress,
    DefaultBlockParameterName.LATEST
).send();

RawTransaction rawTransaction = RawTransaction.createTransaction(
    txCount.getTransactionCount(),
    gasPrice,
    gasLimit,
    tokenAddress,
    encodedFunction
);

byte[] signedMessage = TransactionEncoder.signMessage(rawTransaction, credentials);
String hexValue = Numeric.toHexString(signedMessage);

EthSendTransaction txResponse = web3j.ethSendRawTransaction(hexValue).send();
String txHash = txResponse.getTransactionHash();
```

**파라미터:**
| 이름 | 타입 | 설명 |
|------|------|------|
| to | String | 받는 사람 주소 |
| amount | BigInteger | 전송할 토큰 양 (wei) |

**응답:**
```java
TransactionReceipt {
    transactionHash: "0x123...",
    blockNumber: BigInteger.valueOf(42),
    gasUsed: BigInteger.valueOf(51542),
    logs: [...]
}
```

**이벤트 추출:**
```java
Event event = new Event("Transfer",
    Arrays.asList(
        new TypeReference<Address>(true) {},
        new TypeReference<Address>(true) {}
    ),
    Arrays.asList(new TypeReference<Uint256>() {})
);

List<EventValues> eventList = Contract.staticExtractEventParameters(event, receipt);
// from: eventList.get(0).getIndexedValues().get(0).getValue()
// to: eventList.get(0).getIndexedValues().get(1).getValue()
// value: eventList.get(0).getNonIndexedValues().get(0).getValue()
```

---

#### `approve(spender, amount)`
**설명:** 다른 주소가 내 토큰을 사용하도록 승인
**타입:** Transaction
**요청:**
```java
Function function = new Function(
    "approve",
    Arrays.asList(
        new Address(spenderAddress),  // Escrow 주소
        new Uint256(amount)
    ),
    Collections.emptyList()
);

// ... (transfer와 동일한 트랜잭션 전송 패턴)
```

**파라미터:**
| 이름 | 타입 | 설명 |
|------|------|------|
| spender | String | 승인할 주소 (Escrow 주소) |
| amount | BigInteger | 승인할 토큰 양 (wei) |

**응답:**
```java
TransactionReceipt {
    transactionHash: "0x456...",
    logs: [Approval event]
}
```

---

#### `allowance(owner, spender)`
**설명:** 승인된 토큰 양 조회
**타입:** View
**요청:**
```java
Function function = new Function(
    "allowance",
    Arrays.asList(
        new Address(ownerAddress),
        new Address(spenderAddress)
    ),
    Arrays.asList(new TypeReference<Uint256>() {})
);

// ... (ethCall 패턴)
BigInteger allowance = (BigInteger) result.get(0).getValue();
```

**파라미터:**
| 이름 | 타입 | 설명 |
|------|------|------|
| owner | String | 토큰 소유자 |
| spender | String | 승인받은 주소 |

**응답:**
```java
new BigInteger("100000000000000000000")  // uint256
```

---

### 3. 관리자 전용

#### `mint(to, amount)`
**설명:** 새 토큰 발행
**타입:** Transaction
**권한:** Owner만
**요청:**
```java
Function function = new Function(
    "mint",
    Arrays.asList(
        new Address(toAddress),
        new Uint256(amount)
    ),
    Collections.emptyList()
);

// ... (adminCredentials로 서명)
```

**파라미터:**
| 이름 | 타입 | 설명 |
|------|------|------|
| to | String | 토큰을 받을 주소 |
| amount | BigInteger | 발행할 토큰 양 (wei) |

**응답:**
```java
TransactionReceipt {
    transactionHash: "0x789...",
    logs: [Transfer event from 0x0000...0000 to recipient]
}
```

**에러:**
```java
// 권한 없음
throw new RuntimeException("Only owner can mint");

// 최대 발행량 초과
throw new RuntimeException("Max supply exceeded");
```

---

#### `burn(amount)`
**설명:** 토큰 소각
**타입:** Transaction
**권한:** Owner만
**요청:**
```java
Function function = new Function(
    "burn",
    Arrays.asList(new Uint256(amount)),
    Collections.emptyList()
);

// ... (adminCredentials로 서명)
```

**파라미터:**
| 이름 | 타입 | 설명 |
|------|------|------|
| amount | BigInteger | 소각할 토큰 양 (wei) |

**응답:**
```java
TransactionReceipt {
    transactionHash: "0xABC...",
    logs: [Transfer event from sender to 0x0000...0000]
}
```

---

## ItemInventory Contract API

### 1. 아이템 등록

#### `registerItem(name, explanation, price, glbFileHash, imageUrl)`
**설명:** 새 아이템 등록
**타입:** Transaction
**권한:** 누구나 (판매자)
**요청:**
```java
Function function = new Function(
    "registerItem",
    Arrays.asList(
        new Utf8String(name),
        new Utf8String(explanation),
        new Uint256(price),
        new Utf8String(glbFileHash),
        new Utf8String(imageUrl)
    ),
    Collections.emptyList()
);

// ... (트랜잭션 전송)
```

**파라미터:**
| 이름 | 타입 | 설명 |
|------|------|------|
| name | String | 아이템 이름 |
| explanation | String | 아이템 설명 |
| price | BigInteger | 가격 (wei 단위) |
| glbFileHash | String | GLB 파일 해시 (IPFS 등) |
| imageUrl | String | 이미지 URL |

**응답:**
```java
TransactionReceipt {
    transactionHash: "0xDEF...",
    logs: [ItemRegistered event]
}
```

**이벤트 추출:**
```java
Event event = new Event("ItemRegistered",
    Arrays.asList(
        new TypeReference<Uint256>(true) {},  // itemId (indexed)
        new TypeReference<Address>(true) {}   // seller (indexed)
    ),
    Arrays.asList(
        new TypeReference<Utf8String>() {},   // name
        new TypeReference<Utf8String>() {},   // explanation
        new TypeReference<Uint256>() {},      // price
        new TypeReference<Utf8String>() {},   // glbFileHash
        new TypeReference<Utf8String>() {},   // imageUrl
        new TypeReference<Uint256>() {}       // registeredAt
    )
);

List<EventValues> eventList = Contract.staticExtractEventParameters(event, receipt);

BigInteger itemId = (BigInteger) eventList.get(0).getIndexedValues().get(0).getValue();
String seller = (String) eventList.get(0).getIndexedValues().get(1).getValue();
String name = (String) eventList.get(0).getNonIndexedValues().get(0).getValue();
// ...
```

**에러:**
```java
throw new RuntimeException("Name cannot be empty");
throw new RuntimeException("Price must be greater than 0");
throw new RuntimeException("GLB file hash cannot be empty");
```

---

### 2. 아이템 조회

#### `items(itemId)`
**설명:** 아이템 정보 조회
**타입:** View
**요청:**
```java
Function function = new Function(
    "items",
    Arrays.asList(new Uint256(itemId)),
    Arrays.asList(
        new TypeReference<Utf8String>() {},  // name
        new TypeReference<Utf8String>() {},  // explanation
        new TypeReference<Uint256>() {},     // price
        new TypeReference<Bool>() {},        // available
        new TypeReference<Address>() {},     // seller
        new TypeReference<Uint256>() {},     // registeredAt
        new TypeReference<Uint256>() {},     // updatedAt
        new TypeReference<Uint256>() {},     // salesCount
        new TypeReference<Utf8String>() {},  // glbFileHash
        new TypeReference<Utf8String>() {}   // imageUrl
    )
);

// ... (ethCall)
List<Type> result = FunctionReturnDecoder.decode(
    response.getValue(),
    function.getOutputParameters()
);

String name = (String) result.get(0).getValue();
String explanation = (String) result.get(1).getValue();
BigInteger price = (BigInteger) result.get(2).getValue();
Boolean available = (Boolean) result.get(3).getValue();
String seller = (String) result.get(4).getValue();
BigInteger registeredAt = (BigInteger) result.get(5).getValue();
BigInteger updatedAt = (BigInteger) result.get(6).getValue();
BigInteger salesCount = (BigInteger) result.get(7).getValue();
String glbFileHash = (String) result.get(8).getValue();
String imageUrl = (String) result.get(9).getValue();
```

**파라미터:**
| 이름 | 타입 | 설명 |
|------|------|------|
| itemId | BigInteger | 아이템 ID |

**응답:**
```java
Item {
    name: "Test Sword",
    explanation: "A powerful sword",
    price: new BigInteger("100000000000000000000"),
    available: true,
    seller: "0xSeller...",
    registeredAt: BigInteger.valueOf(1758549388),
    updatedAt: BigInteger.valueOf(1758549388),
    salesCount: BigInteger.ZERO,
    glbFileHash: "QmHash123...",
    imageUrl: "https://..."
}
```

---

### 3. 아이템 수정

#### `updateItem(itemId, name, explanation, price, available)`
**설명:** 아이템 정보 수정
**타입:** Transaction
**권한:** 판매자만
**요청:**
```java
Function function = new Function(
    "updateItem",
    Arrays.asList(
        new Uint256(itemId),
        new Utf8String(name),
        new Utf8String(explanation),
        new Uint256(price),
        new Bool(available)
    ),
    Collections.emptyList()
);

// ... (판매자 credentials로 서명)
```

**파라미터:**
| 이름 | 타입 | 설명 |
|------|------|------|
| itemId | BigInteger | 아이템 ID |
| name | String | 새 이름 |
| explanation | String | 새 설명 |
| price | BigInteger | 새 가격 (wei) |
| available | Boolean | 판매 가능 여부 |

**응답:**
```java
TransactionReceipt {
    transactionHash: "0xGHI...",
    logs: [ItemUpdated event]
}
```

**에러:**
```java
throw new RuntimeException("Item does not exist");
throw new RuntimeException("Only seller can update");
throw new RuntimeException("Name cannot be empty");
throw new RuntimeException("Price must be greater than 0");
```

---

### 4. 아이템 구매

#### `purchaseItem(itemId)`
**설명:** 아이템 구매 (approve 먼저 필요)
**타입:** Transaction
**권한:** 누구나 (구매자)
**요청:**
```java
// 1단계: approve
Function approveFunction = new Function(
    "approve",
    Arrays.asList(
        new Address(escrowAddress),
        new Uint256(price)
    ),
    Collections.emptyList()
);
// ... (approve 트랜잭션 전송)

// 2단계: purchase
Function purchaseFunction = new Function(
    "purchaseItem",
    Arrays.asList(new Uint256(itemId)),
    Collections.emptyList()
);
// ... (purchase 트랜잭션 전송)
```

**파라미터:**
| 이름 | 타입 | 설명 |
|------|------|------|
| itemId | BigInteger | 구매할 아이템 ID |

**응답:**
```java
TransactionReceipt {
    transactionHash: "0xJKL...",
    logs: [ItemPurchased event]
}
```

**이벤트 추출:**
```java
Event event = new Event("ItemPurchased",
    Arrays.asList(
        new TypeReference<Uint256>(true) {},  // itemId
        new TypeReference<Address>(true) {},  // buyer
        new TypeReference<Address>(true) {}   // seller
    ),
    Arrays.asList(
        new TypeReference<Uint256>() {},      // transactionId
        new TypeReference<Uint256>() {}       // price
    )
);

List<EventValues> eventList = Contract.staticExtractEventParameters(event, receipt);

BigInteger itemId = (BigInteger) eventList.get(0).getIndexedValues().get(0).getValue();
String buyer = (String) eventList.get(0).getIndexedValues().get(1).getValue();
String seller = (String) eventList.get(0).getIndexedValues().get(2).getValue();
BigInteger transactionId = (BigInteger) eventList.get(0).getNonIndexedValues().get(0).getValue();
BigInteger price = (BigInteger) eventList.get(0).getNonIndexedValues().get(1).getValue();
```

**에러:**
```java
throw new RuntimeException("Item does not exist");
throw new RuntimeException("Item not available");
throw new RuntimeException("Cannot buy your own item");
throw new RuntimeException("Escrow not set");
throw new RuntimeException("Insufficient token allowance");
throw new RuntimeException("Token transfer failed");
```

---

### 5. 거래 관리 (관리자 전용)

#### `completeTransaction(transactionId)`
**설명:** 거래 완료 처리
**타입:** Transaction
**권한:** Owner만
**요청:**
```java
Function function = new Function(
    "completeTransaction",
    Arrays.asList(new Uint256(transactionId)),
    Collections.emptyList()
);

// ... (adminCredentials로 서명)
```

**파라미터:**
| 이름 | 타입 | 설명 |
|------|------|------|
| transactionId | BigInteger | 거래 ID |

**응답:**
```java
TransactionReceipt {
    transactionHash: "0xMNO...",
    logs: [TransactionCompleted event from Escrow contract]
}
```

---

#### `refundTransaction(transactionId, itemId)`
**설명:** 환불 처리
**타입:** Transaction
**권한:** Owner만
**요청:**
```java
Function function = new Function(
    "refundTransaction",
    Arrays.asList(
        new Uint256(transactionId),
        new Uint256(itemId)
    ),
    Collections.emptyList()
);

// ... (adminCredentials로 서명)
```

**파라미터:**
| 이름 | 타입 | 설명 |
|------|------|------|
| transactionId | BigInteger | 거래 ID |
| itemId | BigInteger | 아이템 ID |

**응답:**
```java
TransactionReceipt {
    transactionHash: "0xPQR...",
    logs: [TransactionCancelled event from Escrow contract]
}
```

---

## Escrow Contract API

### `getTransaction(transactionId)`
**설명:** 거래 정보 조회
**타입:** View
**요청:**
```java
Function function = new Function(
    "getTransaction",
    Arrays.asList(new Uint256(transactionId)),
    Arrays.asList(
        new TypeReference<Uint256>() {},  // itemId
        new TypeReference<Address>() {},  // buyer
        new TypeReference<Address>() {},  // seller
        new TypeReference<Uint256>() {},  // amount
        new TypeReference<Uint8>() {},    // status
        new TypeReference<Uint256>() {},  // createdAt
        new TypeReference<Uint256>() {}   // completedAt
    )
);

// ... (ethCall)
List<Type> result = FunctionReturnDecoder.decode(
    response.getValue(),
    function.getOutputParameters()
);

BigInteger itemId = (BigInteger) result.get(0).getValue();
String buyer = (String) result.get(1).getValue();
String seller = (String) result.get(2).getValue();
BigInteger amount = (BigInteger) result.get(3).getValue();
BigInteger status = (BigInteger) result.get(4).getValue();  // 0-4
BigInteger createdAt = (BigInteger) result.get(5).getValue();
BigInteger completedAt = (BigInteger) result.get(6).getValue();
```

**파라미터:**
| 이름 | 타입 | 설명 |
|------|------|------|
| transactionId | BigInteger | 거래 ID |

**응답:**
```java
Transaction {
    itemId: BigInteger.ONE,
    buyer: "0xBuyer...",
    seller: "0xSeller...",
    amount: new BigInteger("100000000000000000000"),
    status: 0,  // 0: Purchased, 1: Paid, 2: Sent, 3: Completed, 4: Cancelled
    createdAt: BigInteger.valueOf(1758549400),
    completedAt: BigInteger.ZERO  // 0이면 미완료
}
```

**상태 코드:**
```java
enum TransactionStatus {
    PURCHASED(0),
    PAID(1),
    SENT(2),
    COMPLETED(3),
    CANCELLED(4);
}
```

---

## 이벤트 스키마

### Token Events

#### Transfer
```java
Event event = new Event("Transfer",
    Arrays.asList(
        new TypeReference<Address>(true) {},  // from (indexed)
        new TypeReference<Address>(true) {}   // to (indexed)
    ),
    Arrays.asList(new TypeReference<Uint256>() {})  // value
);

// 이벤트 데이터 추출
String from = (String) eventValues.getIndexedValues().get(0).getValue();
String to = (String) eventValues.getIndexedValues().get(1).getValue();
BigInteger value = (BigInteger) eventValues.getNonIndexedValues().get(0).getValue();
```

#### Approval
```java
Event event = new Event("Approval",
    Arrays.asList(
        new TypeReference<Address>(true) {},  // owner (indexed)
        new TypeReference<Address>(true) {}   // spender (indexed)
    ),
    Arrays.asList(new TypeReference<Uint256>() {})  // value
);

String owner = (String) eventValues.getIndexedValues().get(0).getValue();
String spender = (String) eventValues.getIndexedValues().get(1).getValue();
BigInteger value = (BigInteger) eventValues.getNonIndexedValues().get(0).getValue();
```

---

### ItemInventory Events

#### ItemRegistered
```java
Event event = new Event("ItemRegistered",
    Arrays.asList(
        new TypeReference<Uint256>(true) {},  // itemId (indexed)
        new TypeReference<Address>(true) {}   // seller (indexed)
    ),
    Arrays.asList(
        new TypeReference<Utf8String>() {},   // name
        new TypeReference<Utf8String>() {},   // explanation
        new TypeReference<Uint256>() {},      // price
        new TypeReference<Utf8String>() {},   // glbFileHash
        new TypeReference<Utf8String>() {},   // imageUrl
        new TypeReference<Uint256>() {}       // registeredAt
    )
);

BigInteger itemId = (BigInteger) eventValues.getIndexedValues().get(0).getValue();
String seller = (String) eventValues.getIndexedValues().get(1).getValue();
String name = (String) eventValues.getNonIndexedValues().get(0).getValue();
String explanation = (String) eventValues.getNonIndexedValues().get(1).getValue();
BigInteger price = (BigInteger) eventValues.getNonIndexedValues().get(2).getValue();
String glbFileHash = (String) eventValues.getNonIndexedValues().get(3).getValue();
String imageUrl = (String) eventValues.getNonIndexedValues().get(4).getValue();
BigInteger registeredAt = (BigInteger) eventValues.getNonIndexedValues().get(5).getValue();
```

#### ItemUpdated
```java
Event event = new Event("ItemUpdated",
    Arrays.asList(new TypeReference<Uint256>(true) {}),  // itemId (indexed)
    Arrays.asList(
        new TypeReference<Utf8String>() {},   // name
        new TypeReference<Utf8String>() {},   // explanation
        new TypeReference<Uint256>() {},      // price
        new TypeReference<Bool>() {},         // available
        new TypeReference<Uint256>() {}       // updatedAt
    )
);

BigInteger itemId = (BigInteger) eventValues.getIndexedValues().get(0).getValue();
String name = (String) eventValues.getNonIndexedValues().get(0).getValue();
String explanation = (String) eventValues.getNonIndexedValues().get(1).getValue();
BigInteger price = (BigInteger) eventValues.getNonIndexedValues().get(2).getValue();
Boolean available = (Boolean) eventValues.getNonIndexedValues().get(3).getValue();
BigInteger updatedAt = (BigInteger) eventValues.getNonIndexedValues().get(4).getValue();
```

#### ItemPurchased
```java
Event event = new Event("ItemPurchased",
    Arrays.asList(
        new TypeReference<Uint256>(true) {},  // itemId (indexed)
        new TypeReference<Address>(true) {},  // buyer (indexed)
        new TypeReference<Address>(true) {}   // seller (indexed)
    ),
    Arrays.asList(
        new TypeReference<Uint256>() {},      // transactionId
        new TypeReference<Uint256>() {}       // price
    )
);

BigInteger itemId = (BigInteger) eventValues.getIndexedValues().get(0).getValue();
String buyer = (String) eventValues.getIndexedValues().get(1).getValue();
String seller = (String) eventValues.getIndexedValues().get(2).getValue();
BigInteger transactionId = (BigInteger) eventValues.getNonIndexedValues().get(0).getValue();
BigInteger price = (BigInteger) eventValues.getNonIndexedValues().get(1).getValue();
```

---

### Escrow Events

#### TransactionCreated
```java
Event event = new Event("TransactionCreated",
    Arrays.asList(
        new TypeReference<Uint256>(true) {},  // transactionId (indexed)
        new TypeReference<Uint256>(true) {},  // itemId (indexed)
        new TypeReference<Address>(true) {}   // buyer (indexed)
    ),
    Arrays.asList(
        new TypeReference<Address>() {},      // seller
        new TypeReference<Uint256>() {}       // amount
    )
);

BigInteger transactionId = (BigInteger) eventValues.getIndexedValues().get(0).getValue();
BigInteger itemId = (BigInteger) eventValues.getIndexedValues().get(1).getValue();
String buyer = (String) eventValues.getIndexedValues().get(2).getValue();
String seller = (String) eventValues.getNonIndexedValues().get(0).getValue();
BigInteger amount = (BigInteger) eventValues.getNonIndexedValues().get(1).getValue();
```

#### TransactionCompleted
```java
Event event = new Event("TransactionCompleted",
    Arrays.asList(
        new TypeReference<Uint256>(true) {},  // transactionId (indexed)
        new TypeReference<Uint256>(true) {}   // itemId (indexed)
    ),
    Arrays.asList(
        new TypeReference<Address>() {},      // buyer
        new TypeReference<Address>() {},      // seller
        new TypeReference<Uint256>() {}       // amount
    )
);

BigInteger transactionId = (BigInteger) eventValues.getIndexedValues().get(0).getValue();
BigInteger itemId = (BigInteger) eventValues.getIndexedValues().get(1).getValue();
String buyer = (String) eventValues.getNonIndexedValues().get(0).getValue();
String seller = (String) eventValues.getNonIndexedValues().get(1).getValue();
BigInteger amount = (BigInteger) eventValues.getNonIndexedValues().get(2).getValue();
```

#### TransactionCancelled
```java
Event event = new Event("TransactionCancelled",
    Arrays.asList(
        new TypeReference<Uint256>(true) {},  // transactionId (indexed)
        new TypeReference<Uint256>(true) {}   // itemId (indexed)
    ),
    Arrays.asList(
        new TypeReference<Address>() {},      // buyer
        new TypeReference<Uint256>() {}       // amount
    )
);

BigInteger transactionId = (BigInteger) eventValues.getIndexedValues().get(0).getValue();
BigInteger itemId = (BigInteger) eventValues.getIndexedValues().get(1).getValue();
String buyer = (String) eventValues.getNonIndexedValues().get(0).getValue();
BigInteger amount = (BigInteger) eventValues.getNonIndexedValues().get(1).getValue();
```

---

## 가격 변환 유틸리티

### Wei ↔ CTB 변환
```java
import org.web3j.utils.Convert;
import org.web3j.utils.Convert.Unit;

// CTB → Wei
BigInteger priceInWei = Convert.toWei("100", Unit.ETHER).toBigInteger();
// new BigInteger("100000000000000000000")

// Wei → CTB
String priceInCTB = Convert.fromWei("100000000000000000000", Unit.ETHER).toString();
// "100"

// BigDecimal로 변환
BigDecimal ctbDecimal = Convert.fromWei(new BigDecimal(weiValue), Unit.ETHER);
```

### 단위 테이블
| 단위 | Wei |
|------|-----|
| 1 CTB | 10^18 wei |
| 0.1 CTB | 10^17 wei |
| 0.01 CTB | 10^16 wei |
| 0.001 CTB | 10^15 wei |

---

## HTTP 에러 코드 매핑

백엔드 API에서 블록체인 에러를 HTTP 에러로 변환:

```java
@RestControllerAdvice
public class BlockchainExceptionHandler {

    private static final Map<String, ErrorResponse> ERROR_MAPPING = Map.ofEntries(
        Map.entry("Item does not exist",
            new ErrorResponse(HttpStatus.NOT_FOUND, "아이템을 찾을 수 없습니다")),
        Map.entry("Item not available",
            new ErrorResponse(HttpStatus.BAD_REQUEST, "판매 불가능한 아이템입니다")),
        Map.entry("Only seller can update",
            new ErrorResponse(HttpStatus.FORBIDDEN, "판매자만 수정할 수 있습니다")),
        Map.entry("Insufficient token allowance",
            new ErrorResponse(HttpStatus.BAD_REQUEST, "토큰 승인이 필요합니다")),
        Map.entry("Only owner can mint",
            new ErrorResponse(HttpStatus.FORBIDDEN, "관리자 권한이 필요합니다")),
        Map.entry("Max supply exceeded",
            new ErrorResponse(HttpStatus.BAD_REQUEST, "최대 발행량을 초과했습니다"))
    );

    @ExceptionHandler(RuntimeException.class)
    public ResponseEntity<ErrorResponse> handleBlockchainError(RuntimeException e) {
        ErrorResponse error = ERROR_MAPPING.getOrDefault(
            e.getMessage(),
            new ErrorResponse(HttpStatus.INTERNAL_SERVER_ERROR, "블록체인 오류가 발생했습니다")
        );

        return ResponseEntity
            .status(error.getStatus())
            .body(error);
    }
}

@Data
@AllArgsConstructor
class ErrorResponse {
    private HttpStatus status;
    private String message;
}
```

---

## 주의사항

### 1. Gas 설정
```java
BigInteger gasPrice = BigInteger.valueOf(20_000_000_000L);  // 20 gwei

// 일반 트랜잭션
BigInteger gasLimit = BigInteger.valueOf(100_000L);

// 아이템 등록/구매
BigInteger gasLimit = BigInteger.valueOf(500_000L);

// 복잡한 트랜잭션
BigInteger gasLimit = BigInteger.valueOf(1_000_000L);
```

### 2. 가격 단위
- 모든 가격은 **wei 단위**로 전송
- 변환: `Convert.toWei("100", Unit.ETHER)` → 100 CTB
- 역변환: `Convert.fromWei(priceInWei, Unit.ETHER)` → CTB 단위

### 3. ID 동기화
- 블록체인 ID = DB ID (동일하게 사용)
- 아이템 ID는 블록체인에서 생성됨
- DB는 auto_increment 사용 금지

### 4. 트랜잭션 영수증 대기
```java
// 영수증이 올 때까지 대기 (최대 30초)
private TransactionReceipt waitForReceipt(String txHash) throws Exception {
    for (int i = 0; i < 30; i++) {
        Optional<TransactionReceipt> receipt = web3j
            .ethGetTransactionReceipt(txHash)
            .send()
            .getTransactionReceipt();

        if (receipt.isPresent()) {
            return receipt.get();
        }
        Thread.sleep(1000);
    }
    throw new RuntimeException("Transaction receipt not received");
}
```