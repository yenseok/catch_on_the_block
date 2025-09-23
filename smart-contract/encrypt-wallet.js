require('dotenv').config();
const { Web3 } = require('web3');
const fs = require('fs');

const privateKey = process.env.ADMIN_PRIVATE_KEY;
const password = process.env.KEYSTORE_PASSWORD;

if (!privateKey || !password) {
  console.error('Please set ADMIN_PRIVATE_KEY and KEYSTORE_PASSWORD in .env file');
  process.exit(1);
}

const web3 = new Web3();

async function encryptWallet() {
  console.log('Starting encryption...');
  console.log('Private Key:', privateKey);
  console.log('Password:', password);

  try {
    const keystore = await web3.eth.accounts.encrypt(privateKey, password);

    console.log('Keystore result:', keystore);

    if (keystore && keystore.address) {
      fs.writeFileSync('admin.wallet', JSON.stringify(keystore, null, 2));
      console.log('Success! Encrypted keystore saved to admin.wallet');
      console.log('Address:', keystore.address);
    } else {
      console.error('Failed to generate keystore');
    }
  } catch (error) {
    console.error('Encryption error:', error.message);
  }
}

encryptWallet();