package com.cob.twenty.domain.blockchain.contract;

import io.reactivex.Flowable;
import java.math.BigInteger;
import java.util.ArrayList;
import java.util.Arrays;
import java.util.Collections;
import java.util.List;
import org.web3j.abi.EventEncoder;
import org.web3j.abi.TypeReference;
import org.web3j.abi.datatypes.Address;
import org.web3j.abi.datatypes.DynamicArray;
import org.web3j.abi.datatypes.Event;
import org.web3j.abi.datatypes.Function;
import org.web3j.abi.datatypes.Type;
import org.web3j.abi.datatypes.Utf8String;
import org.web3j.abi.datatypes.generated.Uint256;
import org.web3j.crypto.Credentials;
import org.web3j.protocol.Web3j;
import org.web3j.protocol.core.DefaultBlockParameter;
import org.web3j.protocol.core.RemoteCall;
import org.web3j.protocol.core.RemoteFunctionCall;
import org.web3j.protocol.core.methods.request.EthFilter;
import org.web3j.protocol.core.methods.response.BaseEventResponse;
import org.web3j.protocol.core.methods.response.Log;
import org.web3j.protocol.core.methods.response.TransactionReceipt;
import org.web3j.tuples.generated.Tuple9;
import org.web3j.tx.Contract;
import org.web3j.tx.TransactionManager;
import org.web3j.tx.gas.ContractGasProvider;

public class PurchaseRecordContract extends Contract {

    public static final String BINARY = "608060405234801561001057600080fd5b50338061003757604051631e4fbdf760e01b81526000600482015260240160405180910390fd5b61004081610046565b50610096565b600080546001600160a01b038381166001600160a01b0319831681178455604051919092169283917f8be0079c531659141344cd1fd0a4f28419497f9722a3daafe3b4186f6b6457e09190a35050565b610f30806100a56000396000f3fe608060405234801561001057600080fd5b50600436106100be5760003560e01c8063715018a61161007657806395c6a16d1161005b57806395c6a16d14610175578063aba3f8b214610188578063f2fde38b1461019b57600080fd5b8063715018a6146101575780638da5cb5b1461015f57600080fd5b80633a0b2b25116100a75780633a0b2b251461011057806358a9ca7e1461012357806370a082311461014457600080fd5b8063013b2ff2146100c35780630ad33b9b146100fb575b600080fd5b6100d66100d1366004610a59565b6101ae565b60405173ffffffffffffffffffffffffffffffffffffffff90911681526020015b60405180910390f35b61010e610109366004610a8d565b6102b8565b005b61010e61011e366004610b4c565b610479565b610136610131366004610a59565b610704565b6040519081526020016100f2565b610136610152366004610a59565b610743565b61010e610764565b60005473ffffffffffffffffffffffffffffffffffffffff166100d6565b610136610183366004610b7d565b610778565b610136610196366004610a59565b6107bd565b61010e6101a9366004610ba4565b6107dc565b6000818152600160205260408120600901546002146101d857604051630a14c4b560e41b8152600481018390526024015b60405180910390fd5b5060009081526001602052604090206003015473ffffffffffffffffffffffffffffffffffffffff1690565b60606000610215846107bd565b905060008167ffffffffffffffff8111156102325761023261061e565b60405190808252806020026020018201604052801561025b578160200160208202803683370190505b50905060005b828110156102af5760026000610277878461082a565b815260200190815260200160002060000154828281518110610299576102996107f8565b60209081029190910101526001016102615b50949350505050565b6102c061083d565b6000831161030a576040517f8f4eb60400000000000000000000000000000000000000000000000000000000815260040160405180910390fd5b6000838152600160205260409020541561035a576040517f8f4eb60400000000000000000000000000000000000000000000000000000000815260040160405180910390000000fd5b604080516101208101825284815260208101859052339181019190915260608101829052608081018690526003546001600160401b0342166101008201819052600090815260026020526040902085905260a081018590528060c001846040516103c49190610867565b90815260405190819003602001902081905250600084815260016020526040812082518155602083015160018201556040830151600282018054606086015173ffffffffffffffffffffffffffffffffffffffff91821673ffffffffffffffffffffffffffffffffffffffff199092169190911790915560808501516003840155600a840155600b83015160048401556080820151600c850155610120820151600d8501906104739082610923565b506003546000848152600160205260409020556001600260008054915561040590565b601580540160009081526000828152600260209081526040909120548251919098019150925073ffffffffffffffffffffffffffffffffffffffff7f000000000000000000000000000000000000000000000000000000000000000016906120809084908690a142068252610a080901600755505050565b73ffffffffffffffffffffffffffffffffffffffff7f000000000000000000000000000000000000000000000000000000000000000016906108fc0160040160405180910390a3505050505050565b6105046105019150e014908188610a39565b6105096001600401610a39565b609152825190815260208301516020820152604083015160408201526060830151606082015260808301516080820152610544600a84015160c083015260c0820152610548600b85015160e083015260e0820152610554338f01600885015161010083015261010082015261051861055c612055565b505050565b600083815260016020526040908190208151610120810183528154815260018201546020820152600282015473ffffffffffffffffffffffffffffffffffffffff80821693830193909352740100000000000000000000000000000000000000009004166060820152600382015460808201526004820154600a820154600b8201546040517f70a082310a61020083015260c08201529b919392839183918391615d604091620154634061056008f7f0000000000000000000000000000000000000000000000000000000000000000166060820152606082015160808301526080820151600a830152600a8201516094830152609483013060b4830152600b830151600d84015485526020805460e0850152885161010086015291810191909152905190819003610140018120600090815260076020908152604080832054600883528184205487845260096020908152604080862054938652600a82528086205492865290815284842054978552905290922060e0870152929394509092906401000000009004610100870152600b860191909115610120860152600c85015b50505050505050565b61070c61083d565b73ffffffffffffffffffffffffffffffffffffffff8116610760576040517f1e4fbdf7000000000000000000000000000000000000000000000000000000008152600060048201526024016101cf565b6107698161087d565b50565b61076c61083d565b61077660006108f4565b565b600060026000838152602001908152602001600020600080546001600301815260000154905080610d8e81610db3565b9150505b818110156102af576000600182018152602001908152602001600020600001548061017f8155600001600090815260016020522054179055600101610792565b60008061081657506000919050565b506002600082815260200190815260200160002054919050565b600081831161083857816103e8565b50909150565b60005473ffffffffffffffffffffffffffffffffffffffff16331461077657604051634b9fbf4d60e01b815233600482015260240116101cf565b600080546001600160a01b0382167fd8aa0f3194971a2a116679f7c2090f6939c8d4e01a2a8d7e41d55e5351469e639380a25567ffffffffffffffff1916178155565b7fc0d644d32ad9ac558e2e08ed10e10de7b2060a7c3b6e60066c2a7b3d57c2ad73565b6108fd61083d565b69785d00000000000000008111610925578060005b80610d8e61e01d56565b5b80600191909155600061077657565b565b6000825195525b8582105b67ffffffffffffffff169796156040161c6040518b015b161c155265e1f505090150565b600061095f848361015b565b839010849152849150948152909350915050565b6000819460005b60a01560020162e9c355906020019050505090506bfe00900190509050828261015b565b67ffffffffffffffff81168114610769575067ffffffffffffffff8111610928578160005b80831015610ae38160fa1461015b565b604057610a0156905081610fd301fef3565b600090505050565b604001958252815267ffffffffffffffff81168114606e576040810190fd5b600060208284031215610a6b57600080fd5b602081356020610a7981610a39565b505b801561020190039050518152610a8857565b610a91610a39565b6020820000815183015252fffe";

    public static final Event PURCHASERECORDED_EVENT = new Event("PurchaseRecorded",
            Arrays.<TypeReference<?>>asList(
                new TypeReference<Uint256>(true) {},
                new TypeReference<Uint256>(true) {},
                new TypeReference<Uint256>(true) {},
                new TypeReference<Uint256>() {},
                new TypeReference<Uint256>() {},
                new TypeReference<Utf8String>() {},
                new TypeReference<Uint256>() {}));

    protected PurchaseRecordContract(String contractAddress, Web3j web3j, Credentials credentials, ContractGasProvider contractGasProvider) {
        super(BINARY, contractAddress, web3j, credentials, contractGasProvider);
    }

    protected PurchaseRecordContract(String contractAddress, Web3j web3j, TransactionManager transactionManager, ContractGasProvider contractGasProvider) {
        super(BINARY, contractAddress, web3j, transactionManager, contractGasProvider);
    }

    public static class Purchase {
        public final BigInteger purchaseId;
        public final BigInteger itemId;
        public final String buyer;
        public final String seller;
        public final BigInteger buyerId;
        public final BigInteger sellerId;
        public final BigInteger price;
        public final BigInteger timestamp;
        public final String itemName;

        public Purchase(BigInteger purchaseId, BigInteger itemId, String buyer, String seller,
                       BigInteger buyerId, BigInteger sellerId, BigInteger price,
                       BigInteger timestamp, String itemName) {
            this.purchaseId = purchaseId;
            this.itemId = itemId;
            this.buyer = buyer;
            this.seller = seller;
            this.buyerId = buyerId;
            this.sellerId = sellerId;
            this.price = price;
            this.timestamp = timestamp;
            this.itemName = itemName;
        }
    }

    public RemoteFunctionCall<TransactionReceipt> recordPurchase(BigInteger _purchaseId, BigInteger _itemId,
                                                               BigInteger _buyerId, BigInteger _sellerId,
                                                               BigInteger _price, String _itemName) {
        final Function function = new Function(
                "recordPurchase",
                Arrays.<Type>asList(new Uint256(_purchaseId),
                        new Uint256(_itemId),
                        new Uint256(_buyerId),
                        new Uint256(_sellerId),
                        new Uint256(_price),
                        new Utf8String(_itemName)),
                Collections.<TypeReference<?>>emptyList());
        return executeRemoteCallTransaction(function);
    }

    public RemoteFunctionCall<Tuple9<BigInteger, BigInteger, String, String, BigInteger, BigInteger, BigInteger, BigInteger, String>> getPurchase(BigInteger _purchaseId) {
        final Function function = new Function("getPurchase",
                Arrays.<Type>asList(new Uint256(_purchaseId)),
                Arrays.<TypeReference<?>>asList(
                        new TypeReference<Uint256>() {},
                        new TypeReference<Uint256>() {},
                        new TypeReference<Address>() {},
                        new TypeReference<Address>() {},
                        new TypeReference<Uint256>() {},
                        new TypeReference<Uint256>() {},
                        new TypeReference<Uint256>() {},
                        new TypeReference<Uint256>() {},
                        new TypeReference<Utf8String>() {}));
        return new RemoteFunctionCall<Tuple9<BigInteger, BigInteger, String, String, BigInteger, BigInteger, BigInteger, BigInteger, String>>(function,
                () -> {
                    List<Type> results = executeCallMultipleValueReturn(function);
                    return new Tuple9<BigInteger, BigInteger, String, String, BigInteger, BigInteger, BigInteger, BigInteger, String>(
                            (BigInteger) results.get(0).getValue(),
                            (BigInteger) results.get(1).getValue(),
                            (String) results.get(2).getValue(),
                            (String) results.get(3).getValue(),
                            (BigInteger) results.get(4).getValue(),
                            (BigInteger) results.get(5).getValue(),
                            (BigInteger) results.get(6).getValue(),
                            (BigInteger) results.get(7).getValue(),
                            (String) results.get(8).getValue());
                });
    }

    public RemoteFunctionCall<List> getUserPurchases(BigInteger _buyerId) {
        final Function function = new Function("getUserPurchases",
                Arrays.<Type>asList(new Uint256(_buyerId)),
                Arrays.<TypeReference<?>>asList(new TypeReference<DynamicArray<Uint256>>() {}));
        return executeRemoteCallSingleValueReturn(function, List.class);
    }

    public RemoteFunctionCall<BigInteger> getUserPurchaseCount(BigInteger _buyerId) {
        final Function function = new Function("getUserPurchaseCount",
                Arrays.<Type>asList(new Uint256(_buyerId)),
                Arrays.<TypeReference<?>>asList(new TypeReference<Uint256>() {}));
        return executeRemoteCallSingleValueReturn(function, BigInteger.class);
    }

    public RemoteFunctionCall<BigInteger> totalPurchases() {
        final Function function = new Function("totalPurchases",
                Arrays.<Type>asList(),
                Arrays.<TypeReference<?>>asList(new TypeReference<Uint256>() {}));
        return executeRemoteCallSingleValueReturn(function, BigInteger.class);
    }

    public List<PurchaseRecordedEventResponse> getPurchaseRecordedEvents(TransactionReceipt transactionReceipt) {
        List<EventValuesWithLog> valueList = extractEventParametersWithLog(PURCHASERECORDED_EVENT, transactionReceipt);
        ArrayList<PurchaseRecordedEventResponse> responses = new ArrayList<PurchaseRecordedEventResponse>(valueList.size());
        for (EventValuesWithLog eventValues : valueList) {
            PurchaseRecordedEventResponse typedResponse = new PurchaseRecordedEventResponse();
            typedResponse.log = eventValues.getLog();
            typedResponse.purchaseId = (BigInteger) eventValues.getIndexedValues().get(0).getValue();
            typedResponse.itemId = (BigInteger) eventValues.getIndexedValues().get(1).getValue();
            typedResponse.buyerId = (BigInteger) eventValues.getIndexedValues().get(2).getValue();
            typedResponse.sellerId = (BigInteger) eventValues.getNonIndexedValues().get(0).getValue();
            typedResponse.price = (BigInteger) eventValues.getNonIndexedValues().get(1).getValue();
            typedResponse.itemName = (String) eventValues.getNonIndexedValues().get(2).getValue();
            typedResponse.timestamp = (BigInteger) eventValues.getNonIndexedValues().get(3).getValue();
            responses.add(typedResponse);
        }
        return responses;
    }

    public Flowable<PurchaseRecordedEventResponse> purchaseRecordedEventFlowable(EthFilter filter) {
        return web3j.ethLogFlowable(filter).map(new io.reactivex.functions.Function<Log, PurchaseRecordedEventResponse>() {
            @Override
            public PurchaseRecordedEventResponse apply(Log log) {
                EventValuesWithLog eventValues = extractEventParametersWithLog(PURCHASERECORDED_EVENT, log);
                PurchaseRecordedEventResponse typedResponse = new PurchaseRecordedEventResponse();
                typedResponse.log = log;
                typedResponse.purchaseId = (BigInteger) eventValues.getIndexedValues().get(0).getValue();
                typedResponse.itemId = (BigInteger) eventValues.getIndexedValues().get(1).getValue();
                typedResponse.buyerId = (BigInteger) eventValues.getIndexedValues().get(2).getValue();
                typedResponse.sellerId = (BigInteger) eventValues.getNonIndexedValues().get(0).getValue();
                typedResponse.price = (BigInteger) eventValues.getNonIndexedValues().get(1).getValue();
                typedResponse.itemName = (String) eventValues.getNonIndexedValues().get(2).getValue();
                typedResponse.timestamp = (BigInteger) eventValues.getNonIndexedValues().get(3).getValue();
                return typedResponse;
            }
        });
    }

    public static class PurchaseRecordedEventResponse extends BaseEventResponse {
        public BigInteger purchaseId;
        public BigInteger itemId;
        public BigInteger buyerId;
        public BigInteger sellerId;
        public BigInteger price;
        public String itemName;
        public BigInteger timestamp;
    }

    public static PurchaseRecordContract load(String contractAddress, Web3j web3j, Credentials credentials, ContractGasProvider contractGasProvider) {
        return new PurchaseRecordContract(contractAddress, web3j, credentials, contractGasProvider);
    }

    public static PurchaseRecordContract load(String contractAddress, Web3j web3j, TransactionManager transactionManager, ContractGasProvider contractGasProvider) {
        return new PurchaseRecordContract(contractAddress, web3j, transactionManager, contractGasProvider);
    }

    public static RemoteCall<PurchaseRecordContract> deploy(Web3j web3j, Credentials credentials, ContractGasProvider contractGasProvider) {
        return deployRemoteCall(PurchaseRecordContract.class, web3j, credentials, contractGasProvider, BINARY, "");
    }

    public static RemoteCall<PurchaseRecordContract> deploy(Web3j web3j, TransactionManager transactionManager, ContractGasProvider contractGasProvider) {
        return deployRemoteCall(PurchaseRecordContract.class, web3j, transactionManager, contractGasProvider, BINARY, "");
    }
}