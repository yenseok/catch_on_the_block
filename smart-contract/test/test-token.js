require('dotenv').config();
const { Web3 } = require('web3');
const tokenArtifact = require('../build/contracts/Token.json');

async function testToken() {
  const web3 = new Web3('http://127.0.0.1:8545');
  const accounts = await web3.eth.getAccounts();

  const tokenAddress = '0x714FdC43E2810b7e010721dD2EC9612A859C96CA';
  const token = new web3.eth.Contract(tokenArtifact.abi, tokenAddress);

  console.log('=== Token Contract Test ===');

  // 기본 정보 확인
  const name = await token.methods.name().call();
  const symbol = await token.methods.symbol().call();
  const decimals = await token.methods.decimals().call();
  const totalSupply = await token.methods.totalSupply().call();
  const ownerBalance = await token.methods.balanceOf(accounts[0]).call();

  console.log(`Name: ${name}`);
  console.log(`Symbol: ${symbol}`);
  console.log(`Decimals: ${decimals}`);
  console.log(`Total Supply: ${web3.utils.fromWei(totalSupply, 'ether')} CTB`);
  console.log(`Owner Balance: ${web3.utils.fromWei(ownerBalance, 'ether')} CTB`);

  // Mint 테스트
  console.log('\n=== Mint Test ===');
  const mintAmount = web3.utils.toWei('1000', 'ether'); // 1000 CTB
  const recipient = accounts[1];

  console.log(`Minting ${web3.utils.fromWei(mintAmount, 'ether')} CTB to ${recipient}`);

  const mintTx = await token.methods.mint(recipient, mintAmount).send({
    from: accounts[0],
    gas: 300000
  });

  console.log(`Mint transaction: ${mintTx.transactionHash}`);

  // 결과 확인
  const newTotalSupply = await token.methods.totalSupply().call();
  const recipientBalance = await token.methods.balanceOf(recipient).call();

  console.log(`New Total Supply: ${web3.utils.fromWei(newTotalSupply, 'ether')} CTB`);
  console.log(`Recipient Balance: ${web3.utils.fromWei(recipientBalance, 'ether')} CTB`);
}

testToken().catch(console.error);