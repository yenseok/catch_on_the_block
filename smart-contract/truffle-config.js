module.exports = {
  networks: {
    development: {
      host: "twenty-ganache",
      port: 8545,
      network_id: 5777,      // Ganache network id 
      gas: 6721975,          // Gas limit
      gasPrice: 20000000000, // 20 gwei
    },
    // Docker 컨테이너 환경에서 사용
    docker: {
      host: "twenty-ganache",
      port: 8545,
      network_id: 5777,
      gas: 6721975,
      gasPrice: 20000000000,
    },

    // local test
    local: {
      host: "127.0.0.1",
      port: 8545,
      network_id: 5777,
    }
  },


  // Mocha test
  mocha: {
    timeout: 100000
  },

  // compilers config
  compilers: {
    solc: {
      version: "0.8.21",
      settings: {
        optimizer: {
          enabled: true,
          runs: 200
        },
      }
    }
  },

  plugins: [
    // 'truffle-plugin-verify' 
  ]
};
