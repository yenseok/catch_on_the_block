module.exports = {
  networks: {
    development: {
      host: "127.0.0.1",
      port: 8545,
      network_id: 5777,
      gas: 6721975,
      gasPrice: 20000000000
    }
  },
  
  // 여기로 이동
  contracts_build_directory: "./build/contracts",
  
  compilers: {
    solc: {
      version: "0.8.21",
      settings: {
        optimizer: {
          enabled: true,
          runs: 200
        }
      }
    }
  }
};