const PurchaseRecord = artifacts.require("PurchaseRecord");

module.exports = function (deployer) {
  deployer.deploy(PurchaseRecord)
    .then(() => {
      console.log(`PurchaseRecord deployed:`);
      console.log(`Contract Address: ${PurchaseRecord.address}`);
    });
};