# CrowdChain - Simple Crowdfunding dApp

A decentralized crowdfunding application built on Ethereum Sepolia using Solidity, Hardhat, ethers.js v6, and Next.js (App Router + Tailwind CSS).

---

## 📁 Project Structure

```
crowdchain/
├── contracts-frontend/       # Hardhat Smart Contract Project
│   ├── contracts/
│   │   └── Crowdfunding.sol # Smart Contract
│   ├── test/
│   │   └── Crowdfunding.ts  # Contract Unit Tests
│   ├── scripts/
│   │   └── deploy.ts        # Deployment Script
│   ├── hardhat.config.ts    # Hardhat Configuration
│   ├── .env.example         # Example Environment Variables
│   └── tsconfig.json
│
└── frontend/                # Next.js App
    ├── app/
    │   └── page.tsx         # Main Crowdfunding UI & Web3 Integration
    ├── lib/
    │   └── contract.ts      # Contract Address & ABI definition
    ├── types/
    │   └── ethereum.d.ts    # Window.ethereum Typings
    └── .env.local.example   # Example Frontend Environment Variables
```

---

## 🚀 Quickstart

### 1. Smart Contracts

#### Run Tests
```bash
cd contracts-frontend
npx hardhat test
```

#### Run Local Node and Deploy Locally
```bash
# Terminal 1: Start local node
npx hardhat node

# Terminal 2: Deploy to local node
npx hardhat run scripts/deploy.ts --network localhost
```

#### Deploy to Sepolia
1. Copy `.env.example` to `.env` in `contracts-frontend/`:
   ```bash
   cp .env.example .env
   ```
2. Fill in:
   - `SEPOLIA_RPC_URL` (from Alchemy or Infura)
   - `PRIVATE_KEY` (dev-only MetaMask account private key)
   - `ETHERSCAN_API_KEY` (for contract verification)
3. Deploy:
   ```bash
   npx hardhat run scripts/deploy.ts --network sepolia
   ```
4. Copy the deployed contract address.

---

### 2. Frontend

1. Copy `.env.local.example` to `.env.local` in `frontend/`:
   ```bash
   cp .env.local.example .env.local
   ```
2. Set `NEXT_PUBLIC_CONTRACT_ADDRESS` to your deployed contract address.
3. Start the dev server:
   ```bash
   npm run dev
   ```
4. Open [http://localhost:3000](http://localhost:3000) and connect MetaMask on Sepolia!
