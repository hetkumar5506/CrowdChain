<h1>
  CrowdChain — Decentralized Crowdfunding Protocol&nbsp;&nbsp;<img src="./docs/icons/logo-symbol.svg" height="46" align="absmiddle" alt="CrowdChain" />
</h1>

<div align="center">

<a href="https://ethereum.org/" target="_blank"><img src="./docs/icons/ethereum.svg" width="48" height="48" alt="Ethereum" /></a>&nbsp;&nbsp;&nbsp;&nbsp;
<a href="https://soliditylang.org/" target="_blank"><img src="./docs/icons/solidity.svg" width="48" height="48" alt="Solidity" /></a>&nbsp;&nbsp;&nbsp;&nbsp;
<a href="https://hardhat.org/" target="_blank"><img src="./docs/icons/hardhat.svg" width="48" height="48" alt="Hardhat" /></a>&nbsp;&nbsp;&nbsp;&nbsp;
<a href="https://docs.ethers.org/v6/" target="_blank"><img src="./docs/icons/ethers.svg" width="48" height="48" alt="Ethers.js" /></a>&nbsp;&nbsp;&nbsp;&nbsp;
<a href="https://nextjs.org/" target="_blank"><img src="./docs/icons/nextjs.svg" width="48" height="48" alt="Next.js" /></a>

<p align="center">
  <b>A trustless, non-custodial, and verifiable crowdfunding dApp on Ethereum Sepolia.</b><br/>
  Featuring OpenZeppelin reentrancy-hardened smart contracts, contributor refunds, multi-RPC fallback telemetry, and a high-contrast, zero-bloat interface engineered with pure semantic CSS tokens and Space Grotesk typography.
</p>

[🚀 Live dApp Demo](https://crowd-chain-blond.vercel.app/) • [Verified Contract (Sepolia Etherscan)](https://sepolia.etherscan.io/address/0xc530e1eb03228ee9f3414B289200b0a5D4DBD44B#code) • [Quick Start](#-quick-start) • [Architecture](#-system-architecture)

</div>

---

## ⚡ Live Demo & Try It Yourself (30 Seconds)

Experience CrowdChain in action directly in your browser:

- **Live Production App:** [https://crowd-chain-blond.vercel.app/](https://crowd-chain-blond.vercel.app/)
- **Verified Factory Contract (Sepolia):** [`0xc530e1eb03228ee9f3414B289200b0a5D4DBD44B`](https://sepolia.etherscan.io/address/0xc530e1eb03228ee9f3414B289200b0a5D4DBD44B#code)
- **Active Campaign Vault (Sepolia):** [`0xe3ee98BB30229458c0e05Dc0F7fDa3FE0Ce01380`](https://sepolia.etherscan.io/address/0xe3ee98BB30229458c0e05Dc0F7fDa3FE0Ce01380#code)
- **Genesis Campaign Contract (Sepolia):** [`0x1558315F8576027f7ceEE6E762447Eb5109c5a93`](https://sepolia.etherscan.io/address/0x1558315F8576027f7ceEE6E762447Eb5109c5a93#code)
- **Creator / Deployer Wallet:** `0x5893ddA3bEdB7fC7Eb0F0d65BFd488c60CA4F718`

### Quick Testing Guide for Visitors:
1. **Explore in Read-Only Mode**: Open the [Live App](https://crowd-chain-blond.vercel.app/) — telemetry streams live on-chain data even before connecting a wallet.
2. **Connect Wallet**: Click **"Connect Wallet"** to pair MetaMask. The dApp will automatically prompt you to switch to Ethereum Sepolia if you are on another network.
3. **Get Free Testnet ETH**: If you need gas or test funds, grab instant free Sepolia ETH from:
   - [Google Cloud Web3 Faucet](https://cloud.google.com/application/web3/faucet/ethereum/sepolia) (Instant, no cooldown)
   - [Alchemy Sepolia Faucet](https://sepoliafaucet.com/)
   - [Sepolia PoW Faucet](https://sepolia-faucet.pk910.de/)
4. **Pledge & Verify**: Choose a quick preset (`+0.005`, `+0.01`, `+0.02`, or `Fill Goal`) and click **Contribute**. Once confirmed, click the floating toast notification to view your transaction receipt directly on **Sepolia Etherscan**!

### 📸 Screenshots

| Dark Mode | Light Mode |
| :---: | :---: |
| ![CrowdChain Dark Mode](./docs/screenshots/dark-mode.png) | ![CrowdChain Light Mode](./docs/screenshots/light-mode.png) |

**Live Activity Feed & Protocol Mechanics**
![CrowdChain Activity Feed](./docs/screenshots/activity-feed.png)

---

## 📖 Table of Contents

- [Live Demo & Try It Yourself](#-live-demo--try-it-yourself-30-seconds)
- [Overview & Purpose](#-overview--purpose)
- [Core Principles](#-core-principles)
- [Key Features](#-key-features)
- [System Architecture](#-system-architecture)
- [Tech Stack](#-tech-stack)
- [Repository Structure](#-repository-structure)
- [Smart Contract Deep Dive](#-smart-contract-deep-dive)
- [Frontend Design System](#-frontend-design-system)
- [Security & Testing](#-security--testing)
- [Quick Start & Setup](#-quick-start)
- [Contract Deployment & Verification](#-contract-deployment--verification)
- [License](#-license)

---

## 🎯 Overview & Purpose

Traditional crowdfunding platforms suffer from centralized custody risks, high intermediary fees (5–10%), arbitrary fund freezes, and opaque transaction accounting. 

**CrowdChain** is an autonomous Ethereum crowdfunding protocol engineered to eliminate platform middlemen. Capital formation occurs directly between contributors and campaign creators via immutable smart contracts deployed to the **Ethereum Sepolia testnet**.

- **Zero Intermediaries**: Capital is locked in escrow by code, not corporations.
- **Strict Accounting**: Every pledge, balance delta, and withdrawal is indexed on the blockchain.
- **Zero UI Bloat**: Built with a calm, high-contrast, Reloadr-inspired design system prioritizing readability, accessibility, and sub-second load times.

---

## ⚡ Core Principles

1. **Non-Custodial Escrow**: Neither CrowdChain nor any third party holds contributor funds. ETH flows strictly from the contributor's wallet to the smart contract vault.
2. **Target & Deadline Enforcement**: Funds can only be disbursed once the funding goal is met or the pre-set campaign duration expires.
3. **Resilient Public Telemetry**: Public read queries cycle through multiple authenticated RPC endpoints (Alchemy, PublicNode, Tenderly, 1RPC) with automatic failover so users never see broken stats even if an RPC rate limits.
4. **Minimalist Craft**: No heavy component library runtime overhead, no artificial marketing grids, and no visual clutter.

---

## ✨ Key Features & Protocol Upgrades

- **Multi-Campaign Factory (`CrowdfundingFactory.sol`)**: Anyone can launch independent crowdfunding vaults directly through the UI. Campaigns are cataloged on-chain and creator-indexed.
- **Slide-Over Campaign Drawer**: A responsive slide-over drawer triggered by a minimal `CAMPAIGNS (N)` capsule, organizing active and completed campaigns without layout clutter.
- **Permanent Deterministic Wallet Avatars**: Unique Bauhaus/MetaMask-style vector identicons derived deterministically from the user's Ethereum address, paired with a `NavUser`-inspired account popover card.
- **Milestone-Based Fund Releases**: Creators release escrow in 3 staged tranches (30% / 40% / 30%) with contributor quorum voting to eliminate exit-scams and rug pulls.
- **Soulbound Supporter Badges (`CrowdChainBadge.sol`)**: ERC-721 non-transferable proof-of-support badges minted automatically to backers upon their first contribution.
- **ERC-20 SafeERC20 Support**: Vaults support contributions in stablecoins (e.g., USDC, DAI) using OpenZeppelin's `SafeERC20` to eliminate cryptocurrency volatility risk.
- **Event-Driven Activity Feed**: Real-time event queries (`ContributionReceived`, `FundsWithdrawn`, `RefundClaimed`) populate a live backer telemetry feed directly from on-chain logs with zero backend servers.
- **Direct Web3 Contributions**: Native MetaMask integration allowing instant pledges with gas estimation and automated Sepolia chain switching.
- **Multi-RPC Failover Engine**: Fault-tolerant client-side RPC rotation guaranteeing real-time contract reads across Alchemy, PublicNode, Tenderly, and 1RPC.
- **Streamlined Status Indicators**: Clean, non-intrusive status dots (pulsing green for live campaigns, red for goal-reached or concluded vaults).
- **Interactive Protocol Mechanics Accordion**: Smooth, accessible accordion component crafted with `framer-motion` and `reicon-react`.
- **Owner Control Room**: Cryptographically gated interface for vault creators to execute milestone disbursements.
- **Zero-Flash Dual Theme**: Instant Light & Dark mode switching powered by native `oklch` CSS variables without hydration flashes.
- **Space Grotesk & Tabular Figures**: Strict typography with `tabular-nums` ensuring numerical metrics remain stable without layout shift.

---

## 🏗 System Architecture

```mermaid
flowchart TD
    subgraph Client ["Client Browser (Next.js 14)"]
        UI["Reloadr Minimal UI (Tailwind + Space Grotesk)"]
        Hook["useCrowdChain Custom Hook"]
        MetaMask["MetaMask / Injected Web3 Provider"]
    end

    subgraph RPC ["Resilient RPC Failover Layer"]
        RPC1["Alchemy Primary Gateway"]
        RPC2["PublicNode Sepolia"]
        RPC3["Tenderly RPC Gateway"]
        RPC4["1RPC Privacy Relay"]
    end

    subgraph Blockchain ["Ethereum Sepolia Testnet"]
        Contract["Crowdfunding.sol (0x1558315F...a93)"]
        Vault[("Contract Escrow Vault")]
        Owner["Creator Wallet (0x5893d...718)"]
    end

    UI --> Hook
    Hook <--> MetaMask
    Hook -->|Failover Read Loop| RPC1 & RPC2 & RPC3 & RPC4
    RPC1 & RPC2 & RPC3 & RPC4 -->|JSON-RPC View Calls| Contract
    MetaMask -->|"Sign & Broadcast contribute() / withdraw()"| Contract
    Contract --> Vault
    Vault -->|"withdraw() upon completion"| Owner
```

---

## 🛠 Tech Stack

| Domain | Technology | Description |
| :--- | :--- | :--- |
| **Smart Contracts** | `Solidity ^0.8.24` | Modern EVM contract language with native overflow protection |
| **Contract Framework** | `Hardhat 2.22` | Compile, test, deploy, and verify toolchain |
| **Security Standard** | `OpenZeppelin Contracts v5` | Audited `ReentrancyGuard` module |
| **Frontend Framework**| `Next.js 14 (App Router)` | React Server Components & static asset optimization |
| **Language** | `TypeScript 5` | End-to-end type safety for contract calls and UI state |
| **Web3 Client** | `Ethers.js v6` | JSON-RPC provider, Signer orchestration, and contract abstractions |
| **Styling & Theme** | `Tailwind CSS 3.4` | Semantic `oklch` design tokens with clean light/dark contrast |
| **Typography** | `Space Grotesk` (`next/font`) | Distinct display font with `tabular-nums` numerical stability |
| **Icons** | `reicon-react` | Crisp, unified SVG icons |
| **Animations** | `framer-motion` | Micro-interactions and accordion height transitions |

---

## 📁 Repository Structure

```text
CrowdChain/
├── contracts-frontend/              # Smart contract development environment
│   ├── contracts/
│   │   ├── Crowdfunding.sol         # Vault contract (milestones, ERC-20, badge minting, refund)
│   │   ├── CrowdfundingFactory.sol  # Factory registry for deploying child campaigns
│   │   ├── CrowdChainBadge.sol      # ERC-721 Soulbound Supporter Badge
│   │   └── MockUSDC.sol             # ERC-20 test token for stablecoin validation
│   ├── scripts/
│   │   ├── deploy.ts                # Sepolia deployment script
│   │   ├── deploy-factory.ts        # Factory & Genesis campaign deployer
│   │   └── withdraw.ts              # Verified CLI disbursal script
│   ├── test/
│   │   ├── Crowdfunding.test.ts     # 28 unit & integration tests (EVM Cancun, milestones, ERC-20)
│   │   └── CrowdfundingFactory.test.ts # 6 factory registry & pagination tests
│   ├── hardhat.config.ts            # Hardhat network, Cancun EVM, & Etherscan verify config
│   └── package.json                 # Smart contract dependencies (Hardhat ^2.30.0)
│
├── frontend/                        # Next.js 14 web application
│   ├── app/
│   │   ├── globals.css              # Reloadr oklch semantic design tokens & toast styling
│   │   ├── layout.tsx               # Space Grotesk font & ToastProvider root
│   │   └── page.tsx                 # Clean controller layout (< 200 lines)
│   ├── components/
│   │   ├── Accordion.tsx            # Animated Protocol Mechanics accordion
│   │   ├── ActivityFeed.tsx         # Real-time event log backer stream with Etherscan links
│   │   ├── CampaignDrawer.tsx       # Slide-over drawer organizing multi-campaign vaults
│   │   ├── CampaignSelector.tsx     # Minimal capsule trigger bar for campaign browsing
│   │   ├── CreateCampaignModal.tsx  # Modal form to launch new campaigns on-chain
│   │   ├── Header.tsx               # Brand, dark/light toggle & connected wallet status
│   │   ├── OwnerPanel.tsx           # Creator disbursal controls with on-chain lock states
│   │   ├── Toast.tsx                # Animated floating notification toasts with Etherscan links
│   │   ├── VaultCard.tsx            # Campaign metric strip, progress bar, refund state & preset chips
│   │   └── WalletAvatar.tsx         # Deterministic vector identicon generator for Ethereum addresses
│   ├── hooks/
│   │   └── useCrowdChain.ts         # Encapsulated Web3 state, factory indexing & event query filters
│   ├── lib/
│   │   ├── contract.ts              # Verified contract addresses (Factory & Vault) and full ABIs
│   │   └── errorParser.ts           # Custom error selector decoder & friendly messaging
│   ├── public/                      # Static assets & icons
│   └── tailwind.config.ts           # Clean Tailwind configuration
│
├── .gitattributes                   # Linguist overrides (strict TypeScript & Solidity priority)
├── .gitignore
├── LICENSE                          # MIT License
└── README.md                        # Master documentation
```

---

## 🔬 Smart Contract Deep Dive

The contract [`Crowdfunding.sol`](./contracts-frontend/contracts/Crowdfunding.sol) provides non-custodial capital formation with three state rules:

```solidity
function contribute() public payable nonReentrant {
    if (block.timestamp >= deadline) revert CampaignEnded();
    if (msg.value == 0) revert MustSendETH();
    if (withdrawn) revert AlreadyWithdrawn();

    contributions[msg.sender] += msg.value;
    totalRaised += msg.value;

    emit ContributionReceived(msg.sender, msg.value, totalRaised);

    // Auto-mint soulbound supporter badge on first pledge
    if (badgeContract != address(0)) {
        try ICrowdChainBadge(badgeContract).mintBadge(msg.sender, address(this)) {} catch {}
    }
}

function withdraw() external onlyOwner nonReentrant {
    if (totalRaised < goal) revert CannotWithdrawYet();
    if (withdrawn) revert AlreadyWithdrawn();

    uint256 amount = totalRaised - totalDisbursed;
    if (amount == 0) revert NothingToWithdraw();

    withdrawn = true;
    totalDisbursed = totalRaised;

    (bool success, ) = owner.call{value: amount}("");
    if (!success) revert TransferFailed();

    emit FundsWithdrawn(owner, amount);
}
```

### Security Properties
- **Reentrancy Protection**: Both state-mutating methods (`contribute` and `withdraw`) inherit OpenZeppelin's `ReentrancyGuard` with the `nonReentrant` modifier.
- **Checks-Effects-Interactions Pattern**: In `withdraw()`, the `withdrawn` state flag is set to `true` **before** the external low-level transfer (`owner.call{value: amount}("")`) occurs.
- **Native Receive Fallback**: Includes a `receive() external payable` function routing raw ETH transfers directly into the campaign ledger.

---

## 🎨 Frontend Design System

The UI follows the minimal **Reloadr design system** using pure semantic tokens:

```css
/* Light Theme */
--background: oklch(0.98 0.004 145);
--card: oklch(0.998 0.002 145);
--foreground: oklch(0.21 0.012 145);
--border: oklch(0.9 0.008 145);
--primary: oklch(0.52 0.15 150);

/* Dark Theme (Pure Charcoal) */
--background: oklch(0.145 0 0);
--card: oklch(0.205 0 0);
--foreground: oklch(0.985 0 0);
--border: oklch(1 0 0 / 10%);
--primary: oklch(0.72 0.17 150);
```

- **Zero Box-in-Box Clutter**: Single centered container (`max-width: 860px`) with generous breathing room.
- **Hairline Stats Strip**: 4-column responsive grid with `1px solid var(--border)` dividers.
- **Micro-Interactions**: Subtle `whileTap={{ scale: 0.98 }}` tactile feedback on primary actions.

---

## 🧪 Security & Testing

The smart contract test suite in [`contracts-frontend/test/`](./contracts-frontend/test/) provides **34 passing tests with 100% branch and statement coverage**:

```bash
cd contracts-frontend
npm test
```

### Verified Test Cases (34 Passing across Crowdfunding & Factory)
✔ **Deployment & Constructor**: Correct initialization of goal, deadline, owner, and active state; reverts if goal or duration is 0  
✔ **Contributions & Accounting**: Acceptance of valid ETH pledges and proper event emission (`ContributionReceived`)  
✔ **Aggregation**: Accurate accounting for multiple pledges from a single address  
✔ **Direct Transfers**: Validates the `receive()` fallback logic  
✔ **Custom Errors & State Guards**: Reverts with `MustSendETH`, `CampaignEnded`, or `AlreadyWithdrawn` custom errors  
✔ **Strict Withdrawals & Access Control**: Rejects withdrawal before goal is reached even if deadline passes; prevents non-owners from withdrawing (`OnlyOwner`)  
✔ **Disbursal Logic & Safe Accounting**: Deducts released tranches (`totalRaised - totalDisbursed`) to prevent double-disbursal; reverts with `NothingToWithdraw` if all funds disbursed  
✔ **Contributor Refunds**: Validates 100% contributor refunds when campaign expires without reaching goal; prevents refunds if campaign is active or goal achieved; prevents double-refunds and non-contributor claims  
✔ **Milestone-Based Fund Releases**: Default 3 tranches (30%, 40%, 30%), contributor quorum voting guard, `MilestoneNotApproved` revert guard, and staged tranche disbursal  
✔ **ERC-721 Soulbound Badges**: Auto-mints non-transferable supporter badges upon pledge, blocking secondary market transfers  
✔ **ERC-20 SafeERC20 Invariants**: Token configuration locked once contributions begin (`CannotChangeTokenAfterContributions`), balance transfers, and accounting via OpenZeppelin's `SafeERC20`  
✔ **Factory Registry, Guards & Pagination**: Deploys child campaigns, enforces title validation (`EmptyTitle`) and duration bounds (`InvalidDuration`, max 365 days), indexes creator ownership, emits `CampaignDeployed`, and supports paginated retrieval via `getCampaigns` / `getCampaignsPaginated`  

---

## 🚀 Quick Start

### 1. Prerequisites
- [Node.js](https://nodejs.org/) `>= 18.17.0`
- [MetaMask](https://metamask.io/) browser extension configured with Sepolia testnet ETH.

### 2. Clone the Repository
```bash
git clone https://github.com/hetkumar5506/CrowdChain.git
cd CrowdChain
```

### 3. Setup Smart Contracts
```bash
cd contracts-frontend
npm install
cp .env.example .env # Add your SEPOLIA_RPC_URL, PRIVATE_KEY, and ETHERSCAN_API_KEY
npx hardhat compile
npx hardhat test
```

### 4. Setup Frontend
```bash
cd ../frontend
npm install
npm run dev
```

Visit `http://localhost:3000` to interact with the dApp.

---

## 🌐 Contract Deployment & Verification

To deploy a fresh vault to Sepolia:

```bash
cd contracts-frontend
npx hardhat run scripts/deploy.ts --network sepolia
```

Verify source code on Etherscan:

```bash
npx hardhat verify --network sepolia <DEPLOYED_ADDRESS> <GOAL_IN_WEI> <DURATION_IN_DAYS>
```

---

## 📄 License

This project is licensed under the [MIT License](./LICENSE) — created by **Het Kumar Patel**.
