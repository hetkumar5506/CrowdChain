# CrowdChain — Frontend Application

This directory contains the user interface for **CrowdChain**, a decentralized crowdfunding dApp on the Ethereum Sepolia network. The frontend is built with **Next.js 14 (App Router)**, **TypeScript**, **Tailwind CSS**, and **Ethers.js v6**, modeled after the clean, high-contrast **Reloadr design system**.

---

## 🎨 Design Philosophy & Principles

- **Zero Bloat**: No heavy UI frameworks (no HeroUI, no shadcn). Pure semantic CSS tokens with minimal runtime dependencies.
- **Pure Semantic Color Tokens (`oklch`)**: Clean light mode with crisp card surfaces, and pure zero-chroma charcoal dark mode (`oklch(0.145 0 0)`).
- **No Layout Shift**: All figures (ETH amounts, percentages, countdown timers) use `tabular-nums` and `animate-pulse` skeleton states to prevent layout shift during Web3 RPC calls.
- **Strict Monospace Usage**: Monospace is reserved strictly for Ethereum wallet and smart contract addresses; all UI copy uses **Space Grotesk** and standard system typography.
- **Zero Dummy Data**: Renders strictly live on-chain data fetched directly from the deployed Sepolia smart contract.

---

## 🛠 Tech Stack

- **Framework**: Next.js 14 (App Router)
- **Language**: TypeScript
- **Web3 Layer**: Ethers.js v6
- **Styling**: Tailwind CSS with custom `oklch` CSS variables
- **Typography**: Space Grotesk (`next/font/google`)
- **Icons**: `reicon-react`
- **Animations**: `framer-motion` (MotionConfig with reduced motion support)

---

## 📁 Architecture & File Layout

```text
frontend/
├── app/
│   ├── globals.css         # Reloadr oklch semantic token system & toast styles
│   ├── layout.tsx          # Space Grotesk font configuration & ToastProvider root
│   └── page.tsx            # Clean controller layout orchestrating modular components
├── components/
│   ├── Accordion.tsx           # Animated Protocol Mechanics accordion component
│   ├── ActivityFeed.tsx        # Event-driven live activity feed querying on-chain logs
│   ├── CampaignDrawer.tsx      # Slide-over drawer organizing multi-campaign vaults
│   ├── CampaignSelector.tsx    # Minimal capsule trigger bar for campaign browsing
│   ├── CreateCampaignModal.tsx # Modal for deploying new crowdfunding campaigns
│   ├── Header.tsx              # App header with brand tag, theme toggle, and NavUser wallet menu
│   ├── OwnerPanel.tsx          # Verified creator disbursal controls
│   ├── Toast.tsx               # Floating toast notification system with Etherscan links
│   ├── VaultCard.tsx           # Live vault metrics, progress bar, refund state, and preset chips
│   └── WalletAvatar.tsx        # Deterministic permanent vector identicon generator
├── hooks/
│   └── useCrowdChain.ts    # Web3 state machine, wallet lifecycle & multi-RPC failover
├── lib/
│   ├── contract.ts         # Contract address & updated ABI definition
│   └── errorParser.ts      # Custom error selector parser & human-friendly translations
├── public/                 # Static assets & favicon
├── package.json
└── tailwind.config.ts
```

---

## ⚡ Multi-RPC Failover Engine

To ensure uninterrupted uptime and eliminate rate-limiting errors (`429 Too Many Requests` or `401 Unauthorized`), the custom hook [`useCrowdChain.ts`](./hooks/useCrowdChain.ts) queries multiple public and authenticated RPC endpoints in fallback sequence:

1. `process.env.NEXT_PUBLIC_SEPOLIA_RPC_URL` (Authenticated Alchemy endpoint)
2. `https://ethereum-sepolia-rpc.publicnode.com`
3. `https://sepolia.gateway.tenderly.co`
4. `https://1rpc.io/sepolia`
5. Browser `window.ethereum` fallback

---

## 🚀 Getting Started

### 1. Install Dependencies
```bash
npm install
```

### 2. Environment Variables
Create a `.env.local` file in `frontend/`:

```env
NEXT_PUBLIC_CONTRACT_ADDRESS="0x1558315F8576027f7ceEE6E762447Eb5109c5a93"
NEXT_PUBLIC_FACTORY_ADDRESS="0xc530e1eb03228ee9f3414B289200b0a5D4DBD44B"
NEXT_PUBLIC_BADGE_ADDRESS="0x12a804364175B57494589d8928373C34F995C240"
NEXT_PUBLIC_SEPOLIA_RPC_URL="https://eth-sepolia.g.alchemy.com/v2/your_alchemy_key"
```

### 3. Run Development Server
```bash
npm run dev
```

Open [http://localhost:3000](http://localhost:3000) in your browser.

### 4. Production Build & Linting
```bash
npm run build
npm run lint
```

---

## 📄 License

This frontend is open-source software licensed under the [MIT License](../LICENSE).