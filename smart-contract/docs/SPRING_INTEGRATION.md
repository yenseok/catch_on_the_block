# 스프링부트 백엔드 연동 가이드

## 📋 목차
2. [의존성 추가](#의존성-추가)
3. [Web3j 초기화](#web3j-초기화)
4. [컨트랙트 연동](#컨트랙트-연동)
5. [이벤트 리스닝](#이벤트-리스닝)
6. [거래 플로우](#거래-플로우)

---

---

## 의존성 추가

### build.gradle
```gradle
dependencies {
    implementation 'org.springframework.boot:spring-boot-starter-web'
    implementation 'org.springframework.boot:spring-boot-starter-data-jpa'

    // Web3j
    implementation 'org.web3j:core:4.10.3'

    // RxJava (이벤트 리스닝용)
    implementation 'io.reactivex.rxjava2:rxjava:2.2.21'

    // Lombok
    compileOnly 'org.projectlombok:lombok'
    annotationProcessor 'org.projectlombok:lombok'
}
```

---

## Web3j 초기화

### BlockchainConfig.java
```java
@Configuration
@ConfigurationProperties(prefix = "blockchain")
@Data
public class BlockchainConfig {
    private String rpcUrl;
    private Long networkId;
}

@Configuration
@ConfigurationProperties(prefix = "contracts")
@Data
class ContractAddresses {
    private Contract token;
    private Contract inventory;
    private Contract escrow;

    @Data
    static class Contract {
        private String address;
    }
}

@Configuration
@ConfigurationProperties(prefix = "admin")
@Data
class AdminConfig {
    private String address;
    private String privateKey;
}
```

### Web3jConfig.java
```java
@Configuration
public class Web3jConfig {

    @Bean
    public Web3j web3j(BlockchainConfig config) {
        return Web3j.build(new HttpService(config.getRpcUrl()));
    }

    @Bean
    public Credentials adminCredentials(AdminConfig config) {
        return Credentials.create(config.getPrivateKey());
    }

    @Bean
    public ContractGasProvider gasProvider() {
        return new StaticGasProvider(
            BigInteger.valueOf(20000000000L),  // gasPrice: 20 gwei
            BigInteger.valueOf(6721975L)       // gasLimit
        );
    }
}
```

---

## 컨트랙트 연동

### 1. ABI 로드 유틸리티

```java
@Component
public class ContractLoader {

    public String loadAbi(String contractName) throws IOException {
        ClassPathResource resource = new ClassPathResource(
            String.format("contracts/%s.json", contractName)
        );

        try (InputStream is = resource.getInputStream()) {
            String json = new String(is.readAllBytes());
            JsonNode root = new ObjectMapper().readTree(json);
            return root.get("abi").toString();
        }
    }
}
```

`src/main/resources/contracts/` 경로에 ABI JSON 파일 복사:
- Token.json
- ItemInventory.json
- Escrow.json

---

### 2. Token 컨트랙트 서비스

```java
@Service
@RequiredArgsConstructor
public class TokenService {

    private final Web3j web3j;
    private final ContractAddresses contractAddresses;
    private final ContractLoader contractLoader;
    private final Credentials adminCredentials;
    private final ContractGasProvider gasProvider;

    public BigInteger getBalance(String address) throws Exception {
        String abi = contractLoader.loadAbi("Token");

        Function function = new Function(
            "balanceOf",
            Arrays.asList(new Address(address)),
            Arrays.asList(new TypeReference<Uint256>() {})
        );

        String encodedFunction = FunctionEncoder.encode(function);

        EthCall response = web3j.ethCall(
            Transaction.createEthCallTransaction(
                null,
                contractAddresses.getToken().getAddress(),
                encodedFunction
            ),
            DefaultBlockParameterName.LATEST
        ).send();

        List<Type> result = FunctionReturnDecoder.decode(
            response.getValue(),
            function.getOutputParameters()
        );

        return (BigInteger) result.get(0).getValue();
    }

    public TransactionReceipt transfer(String to, BigInteger amount) throws Exception {
        String abi = contractLoader.loadAbi("Token");

        Function function = new Function(
            "transfer",
            Arrays.asList(
                new Address(to),
                new Uint256(amount)
            ),
            Collections.emptyList()
        );

        return executeTransaction(
            contractAddresses.getToken().getAddress(),
            function
        );
    }

    public TransactionReceipt approve(String spender, BigInteger amount) throws Exception {
        Function function = new Function(
            "approve",
            Arrays.asList(
                new Address(spender),
                new Uint256(amount)
            ),
            Collections.emptyList()
        );

        return executeTransaction(
            contractAddresses.getToken().getAddress(),
            function
        );
    }

    public TransactionReceipt mint(String to, BigInteger amount) throws Exception {
        Function function = new Function(
            "mint",
            Arrays.asList(
                new Address(to),
                new Uint256(amount)
            ),
            Collections.emptyList()
        );

        return executeTransaction(
            contractAddresses.getToken().getAddress(),
            function
        );
    }

    private TransactionReceipt executeTransaction(String contractAddress, Function function)
            throws Exception {
        String encodedFunction = FunctionEncoder.encode(function);

        EthGetTransactionCount txCount = web3j.ethGetTransactionCount(
            adminCredentials.getAddress(),
            DefaultBlockParameterName.LATEST
        ).send();

        RawTransaction rawTransaction = RawTransaction.createTransaction(
            txCount.getTransactionCount(),
            gasProvider.getGasPrice(),
            gasProvider.getGasLimit(),
            contractAddress,
            encodedFunction
        );

        byte[] signedMessage = TransactionEncoder.signMessage(rawTransaction, adminCredentials);
        String hexValue = Numeric.toHexString(signedMessage);

        EthSendTransaction txResponse = web3j.ethSendRawTransaction(hexValue).send();
        String txHash = txResponse.getTransactionHash();

        return waitForReceipt(txHash);
    }

    private TransactionReceipt waitForReceipt(String txHash) throws Exception {
        Optional<TransactionReceipt> receipt = Optional.empty();

        for (int i = 0; i < 30; i++) {
            receipt = web3j.ethGetTransactionReceipt(txHash).send().getTransactionReceipt();
            if (receipt.isPresent()) {
                return receipt.get();
            }
            Thread.sleep(1000);
        }

        throw new RuntimeException("Transaction receipt not received");
    }
}
```

---

### 3. ItemInventory 컨트랙트 서비스

```java
@Service
@RequiredArgsConstructor
public class ItemInventoryService {

    private final Web3j web3j;
    private final ContractAddresses contractAddresses;
    private final Credentials adminCredentials;
    private final ContractGasProvider gasProvider;

    public Item getItem(BigInteger itemId) throws Exception {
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

        String encodedFunction = FunctionEncoder.encode(function);

        EthCall response = web3j.ethCall(
            Transaction.createEthCallTransaction(
                null,
                contractAddresses.getInventory().getAddress(),
                encodedFunction
            ),
            DefaultBlockParameterName.LATEST
        ).send();

        List<Type> result = FunctionReturnDecoder.decode(
            response.getValue(),
            function.getOutputParameters()
        );

        return Item.builder()
            .name((String) result.get(0).getValue())
            .explanation((String) result.get(1).getValue())
            .price((BigInteger) result.get(2).getValue())
            .available((Boolean) result.get(3).getValue())
            .seller((String) result.get(4).getValue())
            .registeredAt((BigInteger) result.get(5).getValue())
            .updatedAt((BigInteger) result.get(6).getValue())
            .salesCount((BigInteger) result.get(7).getValue())
            .glbFileHash((String) result.get(8).getValue())
            .imageUrl((String) result.get(9).getValue())
            .build();
    }

    public TransactionReceipt registerItem(
            String name,
            String explanation,
            BigInteger price,
            String glbFileHash,
            String imageUrl
    ) throws Exception {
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

        return executeTransaction(function);
    }

    public TransactionReceipt purchaseItem(BigInteger itemId, Credentials buyerCredentials)
            throws Exception {
        Function function = new Function(
            "purchaseItem",
            Arrays.asList(new Uint256(itemId)),
            Collections.emptyList()
        );

        return executeTransaction(function, buyerCredentials);
    }

    public TransactionReceipt completeTransaction(BigInteger transactionId) throws Exception {
        Function function = new Function(
            "completeTransaction",
            Arrays.asList(new Uint256(transactionId)),
            Collections.emptyList()
        );

        return executeTransaction(function);
    }

    public TransactionReceipt refundTransaction(BigInteger transactionId, BigInteger itemId)
            throws Exception {
        Function function = new Function(
            "refundTransaction",
            Arrays.asList(
                new Uint256(transactionId),
                new Uint256(itemId)
            ),
            Collections.emptyList()
        );

        return executeTransaction(function);
    }

    private TransactionReceipt executeTransaction(Function function) throws Exception {
        return executeTransaction(function, adminCredentials);
    }

    private TransactionReceipt executeTransaction(Function function, Credentials credentials)
            throws Exception {
        // TokenService와 동일한 로직
        String encodedFunction = FunctionEncoder.encode(function);

        EthGetTransactionCount txCount = web3j.ethGetTransactionCount(
            credentials.getAddress(),
            DefaultBlockParameterName.LATEST
        ).send();

        RawTransaction rawTransaction = RawTransaction.createTransaction(
            txCount.getTransactionCount(),
            gasProvider.getGasPrice(),
            gasProvider.getGasLimit(),
            contractAddresses.getInventory().getAddress(),
            encodedFunction
        );

        byte[] signedMessage = TransactionEncoder.signMessage(rawTransaction, credentials);
        String hexValue = Numeric.toHexString(signedMessage);

        EthSendTransaction txResponse = web3j.ethSendRawTransaction(hexValue).send();
        String txHash = txResponse.getTransactionHash();

        return waitForReceipt(txHash);
    }

    private TransactionReceipt waitForReceipt(String txHash) throws Exception {
        Optional<TransactionReceipt> receipt = Optional.empty();

        for (int i = 0; i < 30; i++) {
            receipt = web3j.ethGetTransactionReceipt(txHash).send().getTransactionReceipt();
            if (receipt.isPresent()) {
                return receipt.get();
            }
            Thread.sleep(1000);
        }

        throw new RuntimeException("Transaction receipt not received");
    }
}

@Data
@Builder
class Item {
    private String name;
    private String explanation;
    private BigInteger price;
    private Boolean available;
    private String seller;
    private BigInteger registeredAt;
    private BigInteger updatedAt;
    private BigInteger salesCount;
    private String glbFileHash;
    private String imageUrl;
}
```

---

### 4. Escrow 컨트랙트 서비스

```java
@Service
@RequiredArgsConstructor
public class EscrowService {

    private final Web3j web3j;
    private final ContractAddresses contractAddresses;

    public TransactionInfo getTransaction(BigInteger transactionId) throws Exception {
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

        String encodedFunction = FunctionEncoder.encode(function);

        EthCall response = web3j.ethCall(
            Transaction.createEthCallTransaction(
                null,
                contractAddresses.getEscrow().getAddress(),
                encodedFunction
            ),
            DefaultBlockParameterName.LATEST
        ).send();

        List<Type> result = FunctionReturnDecoder.decode(
            response.getValue(),
            function.getOutputParameters()
        );

        return TransactionInfo.builder()
            .itemId((BigInteger) result.get(0).getValue())
            .buyer((String) result.get(1).getValue())
            .seller((String) result.get(2).getValue())
            .amount((BigInteger) result.get(3).getValue())
            .status(TransactionStatus.fromValue((BigInteger) result.get(4).getValue()))
            .createdAt((BigInteger) result.get(5).getValue())
            .completedAt((BigInteger) result.get(6).getValue())
            .build();
    }
}

@Data
@Builder
class TransactionInfo {
    private BigInteger itemId;
    private String buyer;
    private String seller;
    private BigInteger amount;
    private TransactionStatus status;
    private BigInteger createdAt;
    private BigInteger completedAt;
}

enum TransactionStatus {
    PURCHASED(0),
    PAID(1),
    SENT(2),
    COMPLETED(3),
    CANCELLED(4);

    private final int value;

    TransactionStatus(int value) {
        this.value = value;
    }

    public static TransactionStatus fromValue(BigInteger value) {
        return fromValue(value.intValue());
    }

    public static TransactionStatus fromValue(int value) {
        for (TransactionStatus status : values()) {
            if (status.value == value) {
                return status;
            }
        }
        throw new IllegalArgumentException("Invalid status: " + value);
    }
}
```

---

## 이벤트 리스닝

### EventListenerService.java
```java
@Service
@RequiredArgsConstructor
@Slf4j
public class EventListenerService implements ApplicationRunner {

    private final Web3j web3j;
    private final ContractAddresses contractAddresses;
    private final ItemRepository itemRepository;
    private final TransactionRepository transactionRepository;

    @Override
    public void run(ApplicationArguments args) {
        listenItemRegistered();
        listenItemPurchased();
        listenTransactionCompleted();
        listenTransactionCancelled();
    }

    private void listenItemRegistered() {
        Event event = new Event(
            "ItemRegistered",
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

        EthFilter filter = new EthFilter(
            DefaultBlockParameterName.LATEST,
            DefaultBlockParameterName.LATEST,
            contractAddresses.getInventory().getAddress()
        );
        filter.addSingleTopic(EventEncoder.encode(event));

        web3j.ethLogFlowable(filter).subscribe(log -> {
            EventValues eventValues = Contract.staticExtractEventParameters(event, log);

            BigInteger itemId = (BigInteger) eventValues.getIndexedValues().get(0).getValue();
            String seller = (String) eventValues.getIndexedValues().get(1).getValue();
            String name = (String) eventValues.getNonIndexedValues().get(0).getValue();
            String explanation = (String) eventValues.getNonIndexedValues().get(1).getValue();
            BigInteger price = (BigInteger) eventValues.getNonIndexedValues().get(2).getValue();
            String glbFileHash = (String) eventValues.getNonIndexedValues().get(3).getValue();
            String imageUrl = (String) eventValues.getNonIndexedValues().get(4).getValue();
            BigInteger registeredAt = (BigInteger) eventValues.getNonIndexedValues().get(5).getValue();

            log.info("Item registered: itemId={}, seller={}, name={}", itemId, seller, name);

            ItemEntity item = ItemEntity.builder()
                .id(itemId.longValue())
                .sellerAddress(seller)
                .name(name)
                .explanation(explanation)
                .price(price)
                .glbFileHash(glbFileHash)
                .imageUrl(imageUrl)
                .registeredAt(new Date(registeredAt.longValue() * 1000))
                .available(true)
                .build();

            itemRepository.save(item);
        }, error -> {
            log.error("Error listening to ItemRegistered event", error);
        });
    }

    private void listenItemPurchased() {
        Event event = new Event(
            "ItemPurchased",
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

        EthFilter filter = new EthFilter(
            DefaultBlockParameterName.LATEST,
            DefaultBlockParameterName.LATEST,
            contractAddresses.getInventory().getAddress()
        );
        filter.addSingleTopic(EventEncoder.encode(event));

        web3j.ethLogFlowable(filter).subscribe(log -> {
            EventValues eventValues = Contract.staticExtractEventParameters(event, log);

            BigInteger itemId = (BigInteger) eventValues.getIndexedValues().get(0).getValue();
            String buyer = (String) eventValues.getIndexedValues().get(1).getValue();
            String seller = (String) eventValues.getIndexedValues().get(2).getValue();
            BigInteger transactionId = (BigInteger) eventValues.getNonIndexedValues().get(0).getValue();
            BigInteger price = (BigInteger) eventValues.getNonIndexedValues().get(1).getValue();

            log.info("Item purchased: transactionId={}, itemId={}", transactionId, itemId);

            TransactionEntity transaction = TransactionEntity.builder()
                .id(transactionId.longValue())
                .itemId(itemId.longValue())
                .buyerAddress(buyer)
                .sellerAddress(seller)
                .amount(price)
                .status("PURCHASED")
                .build();

            transactionRepository.save(transaction);

            itemRepository.updateAvailable(itemId.longValue(), false);
        });
    }

    private void listenTransactionCompleted() {
        Event event = new Event(
            "TransactionCompleted",
            Arrays.asList(
                new TypeReference<Uint256>(true) {},  // transactionId
                new TypeReference<Uint256>(true) {}   // itemId
            ),
            Arrays.asList(
                new TypeReference<Address>() {},      // buyer
                new TypeReference<Address>() {},      // seller
                new TypeReference<Uint256>() {}       // amount
            )
        );

        EthFilter filter = new EthFilter(
            DefaultBlockParameterName.LATEST,
            DefaultBlockParameterName.LATEST,
            contractAddresses.getEscrow().getAddress()
        );
        filter.addSingleTopic(EventEncoder.encode(event));

        web3j.ethLogFlowable(filter).subscribe(log -> {
            EventValues eventValues = Contract.staticExtractEventParameters(event, log);

            BigInteger transactionId = (BigInteger) eventValues.getIndexedValues().get(0).getValue();

            log.info("Transaction completed: transactionId={}", transactionId);

            transactionRepository.updateStatus(transactionId.longValue(), "COMPLETED");
        });
    }

    private void listenTransactionCancelled() {
        Event event = new Event(
            "TransactionCancelled",
            Arrays.asList(
                new TypeReference<Uint256>(true) {},  // transactionId
                new TypeReference<Uint256>(true) {}   // itemId
            ),
            Arrays.asList(
                new TypeReference<Address>() {},      // buyer
                new TypeReference<Uint256>() {}       // amount
            )
        );

        EthFilter filter = new EthFilter(
            DefaultBlockParameterName.LATEST,
            DefaultBlockParameterName.LATEST,
            contractAddresses.getEscrow().getAddress()
        );
        filter.addSingleTopic(EventEncoder.encode(event));

        web3j.ethLogFlowable(filter).subscribe(log -> {
            EventValues eventValues = Contract.staticExtractEventParameters(event, log);

            BigInteger transactionId = (BigInteger) eventValues.getIndexedValues().get(0).getValue();
            BigInteger itemId = (BigInteger) eventValues.getIndexedValues().get(1).getValue();

            log.info("Transaction cancelled: transactionId={}, itemId={}", transactionId, itemId);

            transactionRepository.updateStatus(transactionId.longValue(), "CANCELLED");
            itemRepository.updateAvailable(itemId.longValue(), true);
        });
    }
}
```

---

## 거래 플로우

### 구매 플로우 예제

```java
@Service
@RequiredArgsConstructor
@Transactional
public class PurchaseService {

    private final TokenService tokenService;
    private final ItemInventoryService itemInventoryService;
    private final EscrowService escrowService;
    private final ContractAddresses contractAddresses;

    public PurchaseResponse purchaseItem(Long itemId, String buyerPrivateKey) throws Exception {
        Credentials buyerCredentials = Credentials.create(buyerPrivateKey);

        // 1. 아이템 정보 조회
        Item item = itemInventoryService.getItem(BigInteger.valueOf(itemId));
        if (!item.getAvailable()) {
            throw new IllegalStateException("Item not available");
        }

        // 2. 구매자 잔액 확인
        BigInteger balance = tokenService.getBalance(buyerCredentials.getAddress());
        if (balance.compareTo(item.getPrice()) < 0) {
            throw new IllegalStateException("Insufficient balance");
        }

        // 3. Approve 트랜잭션
        tokenService.approve(
            contractAddresses.getEscrow().getAddress(),
            item.getPrice()
        );

        // 4. 구매 트랜잭션
        TransactionReceipt receipt = itemInventoryService.purchaseItem(
            BigInteger.valueOf(itemId),
            buyerCredentials
        );

        // 5. 이벤트에서 transactionId 추출
        Event event = new Event(
            "ItemPurchased",
            Arrays.asList(
                new TypeReference<Uint256>(true) {},
                new TypeReference<Address>(true) {},
                new TypeReference<Address>(true) {}
            ),
            Arrays.asList(
                new TypeReference<Uint256>() {},
                new TypeReference<Uint256>() {}
            )
        );

        List<EventValues> eventValuesList = Contract.staticExtractEventParameters(
            event,
            receipt
        );

        BigInteger transactionId = (BigInteger) eventValuesList.get(0)
            .getNonIndexedValues().get(0).getValue();

        return PurchaseResponse.builder()
            .transactionId(transactionId.longValue())
            .itemId(itemId)
            .txHash(receipt.getTransactionHash())
            .build();
    }

    public void completeTransaction(Long transactionId) throws Exception {
        itemInventoryService.completeTransaction(BigInteger.valueOf(transactionId));
    }

    public void refundTransaction(Long transactionId, Long itemId) throws Exception {
        itemInventoryService.refundTransaction(
            BigInteger.valueOf(transactionId),
            BigInteger.valueOf(itemId)
        );
    }
}

@Data
@Builder
class PurchaseResponse {
    private Long transactionId;
    private Long itemId;
    private String txHash;
}
```

---

## Wei 변환 유틸리티

```java
@Component
public class Web3jUtils {

    private static final BigDecimal WEI_PER_CTB = new BigDecimal("1000000000000000000"); // 10^18

    public BigInteger ctbToWei(String ctb) {
        return Convert.toWei(ctb, Convert.Unit.ETHER).toBigInteger();
    }

    public BigInteger ctbToWei(BigDecimal ctb) {
        return ctb.multiply(WEI_PER_CTB).toBigInteger();
    }

    public String weiToCTB(BigInteger wei) {
        return Convert.fromWei(new BigDecimal(wei), Convert.Unit.ETHER).toString();
    }

    public BigDecimal weiToCTBDecimal(BigInteger wei) {
        return new BigDecimal(wei).divide(WEI_PER_CTB);
    }
}
```

---

## 주의사항

1. **Gas 설정**
   - 일반 트랜잭션: gasLimit 100,000
   - 아이템 등록/구매: gasLimit 500,000

2. **단위 변환**
   - 모든 가격은 wei 단위로 전송
   - 1 CTB = 10^18 wei

3. **ID 동기화**
   - 블록체인에서 생성된 ID를 DB에 저장
   - DB는 auto_increment 사용 금지

4. **에러 처리**
   - 블록체인 에러를 적절한 HTTP 에러로 변환
   - 트랜잭션 실패 시 롤백 처리

5. **이벤트 리스닝**
   - ApplicationRunner로 앱 시작 시 자동 실행
   - DB 동기화는 이벤트 리스너에서 처리