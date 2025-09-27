const Token = artifacts.require("Token");

module.exports = function (deployer) {
  // 토큰 파라미터 설정
  const tokenName = "CatchBlock";
  const tokenSymbol = "CTB";
  const initialSupply = 1000000; // 100만 토큰

  deployer.deploy(Token, tokenName, tokenSymbol, initialSupply)
    .then(() => {
      console.log(`Token deployed:`);
      console.log(`Name: ${tokenName}`);
      console.log(`Symbol: ${tokenSymbol}`);
      console.log(`Initial Supply: ${initialSupply} CTB`);
      console.log(`Contract Address: ${Token.address}`);
    });
};