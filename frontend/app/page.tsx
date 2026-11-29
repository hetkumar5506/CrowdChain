"use client";

import React, { useState, useEffect } from "react";
import { Link } from "reicon-react";
import { useCrowdChain } from "@/hooks/useCrowdChain";
import { Accordion } from "@/components/Accordion";
import { Header } from "@/components/Header";
import { VaultCard } from "@/components/VaultCard";
import { OwnerPanel } from "@/components/OwnerPanel";
import { CampaignSelector } from "@/components/CampaignSelector";
import { CreateCampaignModal } from "@/components/CreateCampaignModal";
import { ActivityFeed } from "@/components/ActivityFeed";

const PROTOCOL_MECHANICS = [
  {
    id: "01",
    num: "01",
    title: "Trustless Smart Escrow & Security",
    content:
      "All deposited ETH is held directly by the verified Ethereum Sepolia smart contract vault—never in any custodial or third-party wallet. Built with OpenZeppelin's ReentrancyGuard.",
  },
  {
    id: "02",
    num: "02",
    title: "100% Contributor Protection & Refunds",
    content:
      "If the funding deadline expires without reaching 100% of the target goal, contributor refunds unlock automatically. Backers can reclaim their full deposited ETH in a single trustless on-chain call.",
  },
  {
    id: "03",
    num: "03",
    title: "Strict Owner Disbursal Requirements",
    content:
      "The campaign creator can only disburse funds to their verified owner wallet if the funding target is strictly met or exceeded. The contract prevents premature drains or unauthorized withdrawals.",
  },
  {
    id: "04",
    num: "04",
    title: "Multi-RPC Privacy & Failover Network",
    content:
      "Client queries execute across four independent gateways: Alchemy, PublicNode, Tenderly, and 1RPC. If an endpoint drops or rate limits, the UI fails over without interrupting your session.",
  },
];

export default function Home() {
  const {
    account,
    isWrongNetwork,
    isConfigured,
    activeContractAddress,
    campaignTitle,
    campaignDescription,
    allCampaigns,
    contractRaised,
    contractGoal,
    contractPercentage,
    contractGoalReached,
    contractIsActive,
    contractTimeLeft,
    contractOwner,
    contractWithdrawn,
    isOwner,
    myContribution,
    isRefundAvailable,
    activityEvents,
    activityLoading,
    dataLoading,
    txLoading,
    txStatus,
    txType,
    txHash,
    connectWallet,
    disconnectWallet,
    switchNetwork,
    selectCampaign,
    handleCreateCampaign,
    handleContribute,
    handleWithdraw,
    handleRefund,
  } = useCrowdChain();

  const [inputAmount, setInputAmount] = useState("0.01");
  const [isDark, setIsDark] = useState(false);
  const [mounted, setMounted] = useState(false);
  const [isCreateModalOpen, setIsCreateModalOpen] = useState(false);

  const goalNum = parseFloat(contractGoal) || 0.05;
  const raisedNum = parseFloat(contractRaised) || 0;
  const remainingToGoal = Math.max(0, goalNum - raisedNum);

  useEffect(() => {
    setMounted(true);
    const hasDark = document.documentElement.classList.contains("dark");
    setIsDark(hasDark);
  }, []);

  const toggleTheme = () => {
    const nextDark = !isDark;
    setIsDark(nextDark);
    if (nextDark) {
      document.documentElement.classList.add("dark");
      localStorage.setItem("crowdchain.theme", "dark");
    } else {
      document.documentElement.classList.remove("dark");
      localStorage.setItem("crowdchain.theme", "light");
    }
  };

  const onContributeSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    handleContribute(inputAmount);
  };

  if (!mounted) return null;

  return (
    <div className="page">
      {/* 1. HEADER */}
      <Header
        account={account}
        myContribution={myContribution}
        isDark={isDark}
        toggleTheme={toggleTheme}
        connectWallet={connectWallet}
        disconnectWallet={disconnectWallet}
      />

      <main>
        {/* Missing Contract Configuration Warning */}
        {!isConfigured && (
          <div
            style={{
              padding: 14,
              marginBottom: 20,
              borderRadius: "var(--radius)",
              background: "oklch(0.6 0.15 27 / 10%)",
              border: "1px solid oklch(0.6 0.15 27 / 30%)",
              color: "var(--destructive)",
              display: "flex",
              alignItems: "center",
              justifyContent: "space-between",
              fontSize: 13,
            }}
          >
            <span>
              <strong>Configuration Notice:</strong> No smart contract address configured in environment variables. Please set <code>NEXT_PUBLIC_FACTORY_ADDRESS</code> or <code>NEXT_PUBLIC_CONTRACT_ADDRESS</code>.
            </span>
          </div>
        )}

        {/* Wrong Network Warning */}
        {isWrongNetwork && (
          <div
            style={{
              padding: 12,
              marginBottom: 20,
              borderRadius: "var(--radius)",
              background: "oklch(0.6 0.13 75 / 10%)",
              border: "1px solid oklch(0.6 0.13 75 / 30%)",
              display: "flex",
              alignItems: "center",
              justifyContent: "space-between",
              fontSize: 13,
            }}
          >
            <span>Please switch your wallet network to Ethereum Sepolia to interact.</span>
            <button
              type="button"
              onClick={switchNetwork}
              className="primary-btn"
              style={{ height: 32, padding: "0 12px", fontSize: 12 }}
            >
              Switch to Sepolia
            </button>
          </div>
        )}

        {/* Campaign Factory Switcher */}
        {allCampaigns.length > 0 && (
          <CampaignSelector
            campaigns={allCampaigns}
            activeAddress={activeContractAddress}
            onSelect={selectCampaign}
            onOpenCreateModal={() => setIsCreateModalOpen(true)}
          />
        )}

        {/* 2. CROWDFUNDING VAULT CARD */}
        <VaultCard
          title={campaignTitle}
          description={campaignDescription}
          dataLoading={dataLoading}
          contractRaised={contractRaised}
          contractGoal={contractGoal}
          contractPercentage={contractPercentage}
          contractIsActive={contractIsActive}
          contractGoalReached={contractGoalReached}
          contractWithdrawn={contractWithdrawn}
          contractTimeLeft={contractTimeLeft}
          contractOwner={contractOwner}
          myContribution={myContribution}
          isRefundAvailable={isRefundAvailable}
          handleRefund={handleRefund}
          inputAmount={inputAmount}
          setInputAmount={setInputAmount}
          onContributeSubmit={onContributeSubmit}
          txLoading={txLoading}
          txStatus={txStatus}
          txType={txType}
          txHash={txHash}
          remainingToGoal={remainingToGoal}
        />

        {/* 3. OWNER DISBURSAL PANEL */}
        <OwnerPanel
          isOwner={isOwner}
          txLoading={txLoading}
          contractGoalReached={contractGoalReached}
          contractWithdrawn={contractWithdrawn}
          handleWithdraw={handleWithdraw}
        />

        {/* 4. ACTIVITY FEED */}
        <ActivityFeed
          events={activityEvents}
          loading={activityLoading}
          campaignAddress={activeContractAddress}
        />

        {/* 5. PROTOCOL MECHANICS ACCORDION */}
        <section className="how">
          <h3 className="how-title">Protocol Mechanics</h3>
          <Accordion items={PROTOCOL_MECHANICS} defaultOpenId="01" />
        </section>

        {/* 6. FOOTER */}
        <footer className="foot">
          <span>Solidity • Hardhat • Ethers.js • Next.js</span>
          <div style={{ display: "flex", alignItems: "center", gap: 16 }}>
            <a
              href="https://github.com/hetkumar5506/CrowdChain"
              target="_blank"
              rel="noreferrer"
            >
              <span>GitHub</span>
              <Link size={12} />
            </a>
          </div>
        </footer>
      </main>

      {/* Create Campaign Modal */}
      <CreateCampaignModal
        isOpen={isCreateModalOpen}
        onClose={() => setIsCreateModalOpen(false)}
        onCreate={handleCreateCampaign}
        txLoading={txLoading}
      />
    </div>
  );
}
