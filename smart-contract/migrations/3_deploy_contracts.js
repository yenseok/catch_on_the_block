const Token = artifacts.require("Token");
const ItemInventory = artifacts.require("ItemInventory");
const Escrow = artifacts.require("Escrow");

module.exports = async function (deployer) {
  // Token 주소 가져오기
  const token = await Token.deployed();
  console.log(`Token address: ${token.address}`);

  // ItemInventory 배포
  await deployer.deploy(ItemInventory, token.address);
  const inventory = await ItemInventory.deployed();
  console.log(`ItemInventory deployed at: ${inventory.address}`);

  // Escrow 배포
  await deployer.deploy(Escrow, token.address, inventory.address);
  const escrow = await Escrow.deployed();
  console.log(`Escrow deployed at: ${escrow.address}`);

  // ItemInventory에 Escrow 주소 설정
  await inventory.setEscrowAddress(escrow.address);
  console.log(`Escrow address set in ItemInventory`);

  console.log('\n=== Deployment Complete ===');
  console.log(`Token: ${token.address}`);
  console.log(`ItemInventory: ${inventory.address}`);
  console.log(`Escrow: ${escrow.address}`);
};