require('dotenv').config();
const { Web3 } = require('web3');
const tokenArtifact = require('../build/contracts/Token.json');
const inventoryArtifact = require('../build/contracts/ItemInventory.json');
const escrowArtifact = require('../build/contracts/Escrow.json');

async function testPurchase() {
  const web3 = new Web3('http://127.0.0.1:8545');
  const accounts = await web3.eth.getAccounts();

  // 배포된 컨트랙트 주소 (배포 로그에서 복사)
  const tokenAddress = '0x714FdC43E2810b7e010721dD2EC9612A859C96CA';
  const inventoryAddress = '0xBe633B3Ec7DEff64F52Ef2f5A8DE135Db4553381';
  const escrowAddress = '0xBB89805aa7Fc03fbC9920C1f3A3bE198dc9025A0';

  const token = new web3.eth.Contract(tokenArtifact.abi, tokenAddress);
  const inventory = new web3.eth.Contract(inventoryArtifact.abi, inventoryAddress);
  const escrow = new web3.eth.Contract(escrowArtifact.abi, escrowAddress);

  const seller = accounts[0];  // Admin
  const buyer = accounts[1];

  console.log('=== 1. 판매자에게 토큰 전송 (테스트용) ===');
  await token.methods.transfer(buyer, web3.utils.toWei('1000', 'ether')).send({from: seller, gas: 100000});
  const buyerBalance = await token.methods.balanceOf(buyer).call();
  console.log(`Buyer balance: ${web3.utils.fromWei(buyerBalance, 'ether')} CTB`);

  console.log('\n=== 2. 아이템 등록 ===');
  const itemTx = await inventory.methods.registerItem(
    'Test Sword',
    'A powerful sword',
    web3.utils.toWei('100', 'ether'),
    'QmTestHash123',
    'https://example.com/image.png'
  ).send({from: seller, gas: 500000});

  const itemId = itemTx.events.ItemRegistered.returnValues.itemId;
  console.log(`Item registered with ID: ${itemId}`);

  console.log('\n=== 3. 구매자가 토큰 approve ===');
  await token.methods.approve(escrowAddress, web3.utils.toWei('100', 'ether')).send({from: buyer, gas: 100000});
  console.log('Token approved');

  console.log('\n=== 4. 아이템 구매 ===');
  const purchaseTx = await inventory.methods.purchaseItem(itemId).send({from: buyer, gas: 500000});
  const transactionId = purchaseTx.events.ItemPurchased.returnValues.transactionId;
  console.log(`Purchase transaction ID: ${transactionId}`);

  console.log('\n=== 5. Escrow 상태 확인 ===');
  const txn = await escrow.methods.getTransaction(transactionId).call();
  console.log(`Buyer: ${txn.buyer}`);
  console.log(`Seller: ${txn.seller}`);
  console.log(`Amount: ${web3.utils.fromWei(txn.amount, 'ether')} CTB`);
  console.log(`Status: ${txn.status}`);

  console.log('\n=== 6. 거래 완료 ===');
  await inventory.methods.completeTransaction(transactionId).send({from: seller, gas: 300000});
  console.log('Transaction completed');

  console.log('\n=== 7. 최종 잔액 확인 ===');
  const sellerBalance = await token.methods.balanceOf(seller).call();
  const buyerBalanceAfter = await token.methods.balanceOf(buyer).call();
  console.log(`Seller balance: ${web3.utils.fromWei(sellerBalance, 'ether')} CTB`);
  console.log(`Buyer balance: ${web3.utils.fromWei(buyerBalanceAfter, 'ether')} CTB`);

  console.log('\n=== 8. Mint 함수 테스트 ===');
  await token.methods.mint(buyer, web3.utils.toWei('500', 'ether')).send({from: seller, gas: 100000});
  const buyerBalanceAfterMint = await token.methods.balanceOf(buyer).call();
  console.log(`Buyer balance after mint: ${web3.utils.fromWei(buyerBalanceAfterMint, 'ether')} CTB`);

  console.log('\n=== 9. Burn 함수 테스트 ===');
  const burnAmount = web3.utils.toWei('100', 'ether');
  await token.methods.burn(burnAmount).send({from: seller, gas: 100000});
  const sellerBalanceAfterBurn = await token.methods.balanceOf(seller).call();
  console.log(`Seller balance after burn: ${web3.utils.fromWei(sellerBalanceAfterBurn, 'ether')} CTB`);

  console.log('\n=== 10. 아이템 수정 테스트 ===');
  await inventory.methods.updateItem(
    itemId,
    'Updated Sword',
    'An even more powerful sword',
    web3.utils.toWei('150', 'ether'),
    true
  ).send({from: seller, gas: 300000});
  const updatedItem = await inventory.methods.items(itemId).call();
  console.log(`Updated item name: ${updatedItem.name}`);
  console.log(`Updated item price: ${web3.utils.fromWei(updatedItem.price, 'ether')} CTB`);

  console.log('\n=== 11. 환불 테스트 - 새 아이템 등록 ===');
  const item2Tx = await inventory.methods.registerItem(
    'Test Shield',
    'A defensive shield',
    web3.utils.toWei('50', 'ether'),
    'QmTestHash456',
    'https://example.com/shield.png'
  ).send({from: seller, gas: 500000});
  const itemId2 = item2Tx.events.ItemRegistered.returnValues.itemId;
  console.log(`Item 2 registered with ID: ${itemId2}`);

  console.log('\n=== 12. 구매 및 환불 ===');
  await token.methods.approve(escrowAddress, web3.utils.toWei('50', 'ether')).send({from: buyer, gas: 100000});
  const purchase2Tx = await inventory.methods.purchaseItem(itemId2).send({from: buyer, gas: 500000});
  const transactionId2 = purchase2Tx.events.ItemPurchased.returnValues.transactionId;
  console.log(`Purchase transaction ID 2: ${transactionId2}`);

  const buyerBalanceBeforeRefund = await token.methods.balanceOf(buyer).call();
  console.log(`Buyer balance before refund: ${web3.utils.fromWei(buyerBalanceBeforeRefund, 'ether')} CTB`);

  await inventory.methods.refundTransaction(transactionId2, itemId2).send({from: seller, gas: 300000});
  console.log('Transaction refunded');

  const buyerBalanceAfterRefund = await token.methods.balanceOf(buyer).call();
  console.log(`Buyer balance after refund: ${web3.utils.fromWei(buyerBalanceAfterRefund, 'ether')} CTB`);

  const item2AfterRefund = await inventory.methods.items(itemId2).call();
  console.log(`Item 2 available after refund: ${item2AfterRefund.available}`);

  console.log('\n=== 13. Total Supply 확인 ===');
  const totalSupply = await token.methods.totalSupply().call();
  console.log(`Total Supply: ${web3.utils.fromWei(totalSupply, 'ether')} CTB`);

  console.log('\n=== All Tests Complete ===');
}

testPurchase().catch(console.error);