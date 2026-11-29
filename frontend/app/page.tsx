"use client";

import React, { useState, useEffect } from "react";
import { useCrowdChain } from "@/hooks/useCrowdChain";
import { Accordion } from "@/components/Accordion";
import { Header } from "@/components/Header";
import { VaultCard } from "@/components/VaultCard";
import { OwnerPanel } from "@/components/OwnerPanel";
import { CampaignSelector } from "@/components/CampaignSelector";
import { CampaignDrawer } from "@/components/CampaignDrawer";
import { CreateCampaignModal } from "@/components/CreateCampaignModal";
import { ActivityFeed } from "@/components/ActivityFeed";

const PROTOCOL_MECHANICS = [
  {
    id: "01",
    num: "01",
    title: "Non-Custodial Smart Escrow & Security",
    content:
      "All deposited ETH is held directly by the verified Ethereum Sepolia smart contract vault—never in any custodial or third-party wallet. Built with OpenZeppelin's ReentrancyGuard.",
  },
  {
    id: "02",
    num: "02",
    title: "100% Contributor Protection & Refunds",
    content:
      "If the funding deadline expires without reaching 100% of the target goal, contributor refunds unlock automatically. Backers can reclaim their full deposited ETH in a single verifiable on-chain call.",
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
  const [isCampaignDrawerOpen, setIsCampaignDrawerOpen] = useState(false);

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
      <Header
        account={account}
        myContribution={myContribution}
        isDark={isDark}
        toggleTheme={toggleTheme}
        connectWallet={connectWallet}
        disconnectWallet={disconnectWallet}
      />

      <main>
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

        {allCampaigns.length > 0 && (
          <CampaignSelector
            campaigns={allCampaigns}
            activeAddress={activeContractAddress}
            onOpenDrawer={() => setIsCampaignDrawerOpen(true)}
            onOpenCreateModal={() => setIsCreateModalOpen(true)}
          />
        )}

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

        <OwnerPanel
          isOwner={isOwner}
          txLoading={txLoading}
          contractGoalReached={contractGoalReached}
          contractWithdrawn={contractWithdrawn}
          handleWithdraw={handleWithdraw}
        />

        <ActivityFeed
          events={activityEvents}
          loading={activityLoading}
          campaignAddress={activeContractAddress}
        />

        <section className="how">
          <h3 className="how-title">Protocol Mechanics</h3>
          <Accordion items={PROTOCOL_MECHANICS} defaultOpenId="01" />
        </section>

        <footer className="foot">
          <span>Solidity • Hardhat • Ethers.js • Next.js</span>
          <div style={{ display: "flex", alignItems: "center", gap: 16 }}>
            <a
              href="https://github.com/hetkumar5506/CrowdChain.git"
              target="_blank"
              rel="noreferrer"
              style={{
                display: "inline-flex",
                alignItems: "center",
                gap: 6,
                color: "var(--foreground)",
                textDecoration: "none",
              }}
            >
              <svg
                width="15"
                height="15"
                viewBox="0 0 16 16"
                fill="currentColor"
                aria-hidden="true"
                style={{ display: "inline-block", verticalAlign: "middle" }}
              >
                <path d="M8 0C3.58 0 0 3.58 0 8c0 3.54 2.29 6.53 5.47 7.59.4.07.55-.17.55-.38 0-.19-.01-.82-.01-1.49-2.01.37-2.53-.49-2.69-.94-.09-.23-.48-.94-.82-1.13-.28-.15-.68-.52-.01-.53.63-.01 1.08.58 1.23.82.72 1.21 1.87.87 2.33.66.07-.52.28-.87.51-1.07-1.78-.2-3.64-.89-3.64-3.95 0-.87.31-1.59.82-2.15-.08-.2-.36-1.02.08-2.12 0 0 .67-.21 2.2.82.64-.18 1.32-.27 2-.27.68 0 1.36.09 2 .27 1.53-1.04 2.2-.82 2.2-.82.44 1.1.16 1.92.08 2.12.51.56.82 1.27.82 2.15 0 3.07-1.87 3.75-3.65 3.95.29.25.54.73.54 1.48 0 1.07-.01 1.93-.01 2.2 0 .21.15.46.55.38A8.013 8.013 0 0016 8c0-4.42-3.58-8-8-8z" />
              </svg>
              <span>GitHub</span>
            </a>
          </div>
        </footer>
      </main>

      {/* Campaign Slide-Over Drawer */}
      <CampaignDrawer
        isOpen={isCampaignDrawerOpen}
        onClose={() => setIsCampaignDrawerOpen(false)}
        campaigns={allCampaigns}
        activeAddress={activeContractAddress}
        onSelect={selectCampaign}
        onOpenCreateModal={() => setIsCreateModalOpen(true)}
      />

      {/* Create Campaign Modal */}
      <CreateCampaignModal
        isOpen={isCreateModalOpen}
        onClose={() => setIsCreateModalOpen(false)}
        onCreate={handleCreateCampaign}
        txLoading={txLoading}
        account={account}
        connectWallet={connectWallet}
      />
    </div>
  );
}
