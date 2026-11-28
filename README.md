# CrowdChain — Decentralized Crowdfunding Protocol

<div align="center">

![CrowdChain Banner](https://img.shields.io/badge/Ethereum-Sepolia_Testnet-3c3c3d?style=for-the-badge&logo=ethereum&logoColor=white)
![Solidity](https://img.shields.io/badge/Solidity-0.8.24-363636?style=for-the-badge&logo=solidity&logoColor=white)
![Hardhat](https://img.shields.io/badge/Hardhat-2.22-yellow?style=for-the-badge&logo=nodedotjs&logoColor=black)
![Next.js](https://img.shields.io/badge/Next.js-14_App_Router-black?style=for-the-badge&logo=next.js&logoColor=white)
![HeroUI](https://img.shields.io/badge/HeroUI-v2-0072F5?style=for-the-badge&logo=react&logoColor=white)
![Ethers.js](https://img.shields.io/badge/Ethers.js-v6-2535a0?style=for-the-badge&logo=javascript&logoColor=white)
![License](https://img.shields.io/badge/License-MIT-green?style=for-the-badge)

<p align="center">
  A trustless, non-custodial, and verifiable crowdfunding dApp on Ethereum Sepolia featuring reentrancy-hardened smart contracts, real-time blockchain telemetry, and a responsive HeroUI interface with dual light/dark mode support.
</p>

[Live Contract on Sepolia Etherscan](https://sepolia.etherscan.io/address/0x1e88890FF933F3193087C54E2d536111768bE865#code) • [Audit Report](./AUDIT_REPORT.md) • [Getting Started](#-quick-start)

</div>

---

## 📖 Table of Contents

- [Overview & Purpose](#-overview--purpose)
- [Web3 Architecture & Core Principles](#-web3-architecture--core-principles)
- [Key Features](#-key-features)
- [System Architecture](#-system-architecture)
- [Tech Stack](#-tech-stack)
- [Repository Structure](#-repository-structure)
- [Smart Contract Deep Dive](#-smart-contract-deep-dive)
- [Security & Quality Audits](#-security--quality-audits)
- [Quick Start & Local Development](#-quick-start)
- [Sepolia Deployment & Verification](#-sepolia-deployment--verification)
- [Testing Suite](#-testing-suite)
- [License](#-license)

---

## 🎯 Overview & Purpose

Traditional crowdfunding platforms (Kickstarter, GoFundMe) rely on centralized intermediaries, custodial banking rails, high processing fees (5%–8%), and arbitrary withdrawal freezing.

**CrowdChain** is an open-source Web3 crowdfunding protocol built to demonstrate trustless public capital formation:
- **No intermediary custody:** Funds are locked in smart contract bytecode on the Ethereum blockchain.
- **Deterministic release conditions:** The creator cannot withdraw funds unless the public funding target is satisfied or the campaign deadline has passed.
- **Public & transparent accounting:** Anyone can audit contributions, individual backer balances, and vault reserves in real-time on Sepolia block explorers.

---

## 🌐 Web3 Architecture & Core Principles

CrowdChain was architected to adhere strictly to foundational decentralization standards:

```mermaid
flowchart LR
    subgraph Client ["Client Layer"]
        Visitor["Unauthenticated Visitor"]
        Backer["MetaMask Backer"]
        Owner["Contract Owner"]
    end

    subgraph RPC ["Public & Private RPC"]
        Alchemy["Alchemy Sepolia RPC"]
        Fallback["Public Fallback RPCs"]
    end

    subgraph Blockchain ["Ethereum Sepolia (Chain ID: 11155111)"]
        Vault["Crowdfunding.sol\n(Vault & State Machine)"]
        Storage["Storage Slots\n• goal: 0.03 ETH\n• totalRaised\n• contributions[address]\n• deadline\n• withdrawn"]
    end

    Visitor -->|Read-Only Query (No Wallet Required)| RPC
    RPC --> Vault
    Backer -->|eth_sendTransaction: contribute()| Vault
    Owner -->|eth_sendTransaction: withdraw()| Vault
    Vault --- Storage
```

1. **Unauthenticated Read-First Access:** Visitors do not need to install MetaMask or connect a wallet just to inspect campaign progress, raised amounts, deadlines, and live metrics.
2. **Checks-Effects-Interactions (CEI):** In the withdrawal lifecycle, the contract sets `withdrawn = true` in state *before* invoking the external call to transfer ETH, protecting against reentrancy vectors.
3. **OpenZeppelin ReentrancyGuard:** Both `contribute()` and `withdraw()` functions are gated by OpenZeppelin's battle-tested `nonReentrant` modifier.
4. **Safe Transfer Mechanics:** Uses `owner.call{value: amount}("")` instead of obsolete `.transfer()` or `.send()`, ensuring compatibility with smart contract wallets (Safe, ERC-4337).
5. **Decentralized Event Audit Trail:** Emits `ContributionReceived`, `FundsWithdrawn`, and `CampaignCreated` indexed events into the Ethereum receipt trie for trustless indexing.

---

## ✨ Key Features

### 🖥️ Frontend (Next.js & HeroUI)
- **🌓 Dual Dark & Light Themes:** Instant toggle powered by `next-themes` and `@heroui/react` with theme-aware cards, progress bars, and typography.
- **⚡ Resilient Multi-RPC Pipeline:** Automatically cycles through Alchemy and redundant public Sepolia endpoints if an RPC key hits rate limits.
- **🦊 Full MetaMask Integration:** Account switching listener (`accountsChanged`), network switching listener (`chainChanged`), and automatic detection of wrong networks with one-click Sepolia chain switching (`wallet_switchEthereumChain`).
- **📊 Real-Time Progress Bar:** Smooth HeroUI visual indicators showing current raised ETH against target percentage.
- **⚡ Quick Contribution Presets:** 1-click selection chips (`0.005 ETH`, `0.01 ETH`, `0.015 ETH`, `0.03 ETH`).
- **👑 Owner Dashboard:** Automatically identifies if the connected wallet is the campaign creator, surfacing withdrawal controls once conditions are met.

### ⛓️ Smart Contract (Solidity & Hardhat)
- **Target Goal & Deadline Enforcement:** Strict time and amount constraints.
- **Accurate View Functions:** `getProgress()`, `getTimeLeft()`, and `getContribution(address)`.
- **Fall-back Contribution Support:** Accepts direct transfers via `receive()` fallback.

---

## 🛠️ Tech Stack

| Layer | Technologies | Purpose |
|---|---|---|
| **Smart Contracts** | Solidity `^0.8.24`, OpenZeppelin Contracts | Immutable protocol logic & reentrancy safety |
| **Development Toolchain** | Hardhat, TypeScript, TypeChain | Compilation, local blockchain node, and deployment scripts |
| **Web3 Client Interface** | Ethers.js `v6` | Contract instantiation, ABI encoding, and MetaMask RPC coordination |
| **Frontend Framework** | Next.js 14 (App Router), React 18, TypeScript | High-performance reactive UI rendering |
| **UI Components** | HeroUI (`@heroui/react`), Framer Motion, Tailwind CSS | Polished design system, animated progress bars & modals |
| **Icons** | `reicon-react` | Cryptographic and interface iconography |
| **Theme System** | `next-themes` | Dark and light mode switching |
| **Network** | Ethereum Sepolia Testnet (`Chain ID: 11155111`) | Public blockchain execution and testing |

---

## 📁 Repository Structure

```
crowdchain/
├── contracts-frontend/                 # Hardhat Smart Contract Environment
│   ├── contracts/
│   │   └── Crowdfunding.sol           # Core Solidity Smart Contract (ReentrancyGuard)
│   ├── scripts/
│   │   └── deploy.ts                  # Sepolia / Local Deployment Script
│   ├── test/
│   │   └── Crowdfunding.ts            # 16-Test Suite (Unit, Regression & Edge-Cases)
│   ├── hardhat.config.ts              # Hardhat & Etherscan Verification Config
│   ├── .env.example                   # Contract Environment Template
│   └── tsconfig.json                  # TypeScript Configuration
│
├── frontend/                          # Next.js Web3 Frontend Application
│   ├── app/
│   │   ├── globals.css                # Tailwind Directives & CSS Rules
│   │   ├── layout.tsx                 # Root Layout & Metadata
│   │   ├── page.tsx                   # Main Protocol Dashboard & Web3 Interactions
│   │   └── providers.tsx              # HeroUIProvider & NextThemesProvider Wrapper
│   ├── components/ui/                 # Reusable UI Primitives
│   ├── lib/
│   │   ├── contract.ts                # Contract Address & Full Compiled ABI
│   │   └── utils.ts                   # Class Merging Helpers (cn)
│   ├── types/
│   │   └── ethereum.d.ts              # Window.ethereum TypeScript Definitions
│   ├── tailwind.config.ts             # Tailwind CSS & HeroUI Theme Plugin
│   └── .env.local.example             # Frontend Environment Template
│
├── .agents/skills/                    # Installed Agent Skills & Methodologies
│   ├── code-review-and-quality/       # Multi-axis quality audit guidelines
│   ├── security-audit/                # Cloudflare security audit standard
│   ├── security-review/               # Security review checklists
│   ├── hallmark/                      # Nutlope Hallmark UI/UX craft standard
│   ├── ponytail/                      # Senior dev simplicity guidelines
│   └── shadcn/                        # Design system & component guides
│
├── AUDIT_REPORT.md                    # Formal Multi-Axis Security & Code Audit Report
└── README.md                          # Project Documentation
```

---

## 🔍 Smart Contract Deep Dive

### Contract State Machine & Methods

```solidity
// Core Lifecycle Methods
function contribute() public payable nonReentrant;
function withdraw() external onlyOwner nonReentrant;

// Public View Helpers
function getProgress() external view returns (
    uint256 raised,
    uint256 goal_,
    uint256 percentage,
    bool isActive,
    bool goalReached
);
function getTimeLeft() external view returns (uint256);
function getContribution(address _contributor) external view returns (uint256);
```

### Live Deployed Instance (Sepolia)
- **Contract Address:** [`0x1e88890FF933F3193087C54E2d536111768bE865`](https://sepolia.etherscan.io/address/0x1e88890FF933F3193087C54E2d536111768bE865#code)
- **Target Goal:** `0.03 ETH`
- **Duration:** 30 Days
- **Owner Address:** `0x5893ddA3bEdB7fC7Eb0F0d65BFd488c60CA4F718`
- **Compiler Version:** `v0.8.24+commit.e11b9ed9` (EVM target: `paris`)
- **Verification Status:** Fully Verified on Sepolia Etherscan.

---

## 🛡️ Security & Quality Audits

The codebase underwent formal security and quality audits against installed industry-standard skills:
- **`code-review-and-quality`**: Evaluated across correctness, readability, architecture, and performance.
- **`security-audit` & `security-review`**: Validated zero secrets in git, strict input sanitization, non-reentrant logic, and zero-value check enforcement.
- **`web-design-guidelines` & `hallmark`**: Verified accessible semantic markup (`role="progressbar"`, `aria-label`), keyboard navigation, contrast compliance, and single-signature focus.

Read the complete [AUDIT_REPORT.md](./AUDIT_REPORT.md) for detailed analysis and findings.

---

## 🚀 Quick Start

### Prerequisites
- Node.js `v18.x` or `v20.x`
- MetaMask browser extension installed
- A throwaway/dev-only MetaMask account funded with Sepolia ETH (obtain free tokens from [Alchemy Sepolia Faucet](https://www.alchemy.com/faucets/ethereum-sepolia))

### 1. Clone & Install Dependencies
```bash
git clone https://github.com/<your-username>/crowdchain.git
cd crowdchain

# Install contract dependencies
cd contracts-frontend
npm install

# Install frontend dependencies
cd ../frontend
npm install
```

### 2. Configure Environment Variables

**Contracts (`contracts-frontend/.env`):**
```env
SEPOLIA_RPC_URL=https://eth-sepolia.g.alchemy.com/v2/YOUR_ALCHEMY_KEY
PRIVATE_KEY=your_dev_metamask_private_key_without_0x
ETHERSCAN_API_KEY=your_etherscan_api_key
```

**Frontend (`frontend/.env.local`):**
```env
NEXT_PUBLIC_SEPOLIA_RPC_URL=https://eth-sepolia.g.alchemy.com/v2/YOUR_ALCHEMY_KEY
NEXT_PUBLIC_CONTRACT_ADDRESS=0x1e88890FF933F3193087C54E2d536111768bE865
```

### 3. Run the Frontend Locally
```bash
cd frontend
npm run dev
```
Open **[http://localhost:3000](http://localhost:3000)** in your browser!

---

## 🧪 Testing Suite

CrowdChain features 16 automated tests covering contract deployment, contribution aggregation, direct ETH transfers, deadline expiration, reentrancy guards, and access control:

```bash
cd contracts-frontend
npx hardhat test
```

### Test Coverage Summary:
```text
  Crowdfunding - Comprehensive Test Suite
    1. Deployment & Constructor Validation
      ✔ Should correctly initialize owner, goal, totalRaised and deadline
      ✔ Should revert if goal is 0
      ✔ Should revert if duration is 0
    2. Contributions & Events
      ✔ Should accept single contribution and record balances
      ✔ Should aggregate multiple contributions from the same user
      ✔ Should allow direct ETH transfers via receive()
      ✔ Should reject 0 ETH contributions
      ✔ Should reject contributions after deadline has passed
      ✔ Should reject contributions after funds have already been withdrawn
    3. Progress, Time & State Machine
      ✔ Should calculate accurate progress percentages
      ✔ Should return accurate getTimeLeft and report 0 after deadline
    4. Withdrawals & Access Control
      ✔ Should reject withdrawal before goal is reached and before deadline
      ✔ Should prevent non-owners from withdrawing even if goal is met
      ✔ Should allow owner withdrawal if goal is reached before deadline
      ✔ Should allow owner withdrawal after deadline even if goal is NOT met
      ✔ Should revert withdrawal if totalRaised is 0 after deadline

  16 passing (324ms)
```

---

## 📄 License

This project is licensed under the [MIT License](LICENSE).
