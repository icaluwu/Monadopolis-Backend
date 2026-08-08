import { createWalletClient, createPublicClient, http } from 'viem';
import { privateKeyToAccount } from 'viem/accounts';
import dotenv from 'dotenv';
import { compileContract } from './compile';
import fs from 'fs';
import path from 'path';

dotenv.config();

// Monad Testnet Chain Definition
const monadTestnet = {
  id: 10143,
  name: 'Monad Testnet',
  nativeCurrency: { name: 'MON', symbol: 'MON', decimals: 18 },
  rpcUrls: {
    default: { http: [process.env.MONAD_RPC_URL || 'https://testnet-rpc.monad.xyz'] }
  },
  blockExplorers: {
    default: { name: 'Monad Explorer', url: 'https://testnet.monadexplorer.com' }
  }
};

async function deploy() {
  console.log('=== Deploying Monadopolis Contract to Monad Testnet ===');

  const privateKey = process.env.MONAD_PRIVATE_KEY;
  if (!privateKey || privateKey.length < 64) {
    console.error('ERROR: Valid MONAD_PRIVATE_KEY environment variable is required to deploy.');
    process.exit(1);
  }

  const formattedKey = (privateKey.startsWith('0x') ? privateKey : `0x${privateKey}`) as `0x${string}`;
  const account = privateKeyToAccount(formattedKey);

  console.log(`Deployer Address: ${account.address}`);

  const publicClient = createPublicClient({
    chain: monadTestnet,
    transport: http(process.env.MONAD_RPC_URL)
  });

  const walletClient = createWalletClient({
    account,
    chain: monadTestnet,
    transport: http(process.env.MONAD_RPC_URL)
  });

  const { abi, bytecode } = compileContract();

  console.log('Sending deployment transaction...');
  const hash = await walletClient.deployContract({
    abi,
    bytecode: `0x${bytecode}`,
    args: []
  });

  console.log(`Deployment Transaction Hash: ${hash}`);
  console.log('Waiting for block confirmation...');

  const receipt = await publicClient.waitForTransactionReceipt({ hash });

  if (!receipt.contractAddress) {
    throw new Error('Contract deployment failed: No address returned in receipt');
  }

  console.log('\n✅ CONTRACT SUCCESSFULLY DEPLOYED!');
  console.log(`Contract Address: ${receipt.contractAddress}`);
  console.log(`Explorer Link: https://testnet.monadexplorer.com/address/${receipt.contractAddress}`);

  // Update .env file automatically
  const envPath = path.join(__dirname, '../.env');
  if (fs.existsSync(envPath)) {
    let envContent = fs.readFileSync(envPath, 'utf8');
    if (envContent.includes('MONADOPOLIS_CONTRACT_ADDRESS=')) {
      envContent = envContent.replace(
        /MONADOPOLIS_CONTRACT_ADDRESS=.*/,
        `MONADOPOLIS_CONTRACT_ADDRESS=${receipt.contractAddress}`
      );
    } else {
      envContent += `\nMONADOPOLIS_CONTRACT_ADDRESS=${receipt.contractAddress}`;
    }
    fs.writeFileSync(envPath, envContent);
    console.log('Updated .env file with new MONADOPOLIS_CONTRACT_ADDRESS');
  }
}

if (require.main === module) {
  deploy().catch((err) => {
    console.error('Deployment error:', err);
    process.exit(1);
  });
}
