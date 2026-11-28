"use client";

import { useState, useMemo } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Chip, Button, Snippet, useDisclosure } from "@heroui/react";
import {
  WarningCircle,
  Coins,
  CheckCircle,
  Clock,
  ArrowSquareOut,
} from "@phosphor-icons/react";

import { useCrowdChain, formatEth } from "@/hooks/useCrowdChain";
import { AppNavbar } from "@/components/Navbar";
import { CampaignHero } from "@/components/CampaignHero";
import { StatsRow } from "@/components/StatsRow";
import { CampaignCard, CampaignCardSkeleton } from "@/components/CampaignCard";
import { OwnerPanel } from "@/components/OwnerPanel";
import { Modals } from "@/components/Modals";
import { CONTRACT_ADDRESS } from "@/lib/contract";

export default function Home() {
  const {
    account,
    isWrongNetwork,
    contractRaised,
    contractGoal,
    contractGoalReached,
    contractIsActive,
    isOwner,
    myContribution,
    dataLoading,
    txLoading,
    txStatus,
    txType,
    campaigns,
    totalRaisedCombined,
    connectWallet,
    disconnectWallet,
    switchNetwork,
    handleContribute,
    handleWithdraw,
  } = useCrowdChain();

  const [selectedTab, setSelectedTab] = useState("explore");

  // Modals disclosure
  const {
    isOpen: isDonateOpen,
    onOpen: onDonateOpen,
    onOpenChange: onDonateOpenChange,
  } = useDisclosure();

  const {
    isOpen: isCreateOpen,
    onOpen: onCreateOpen,
    onOpenChange: onCreateOpenChange,
  } = useDisclosure();

  // Filtered campaigns for tab views
  const displayedCampaigns = useMemo(() => {
    if (selectedTab === "my-contributions") {
      return parseFloat(myContribution) > 0 ? [campaigns[0]] : [];
    }
    return campaigns;
  }, [selectedTab, campaigns, myContribution]);

  return (
    <div className="min-h-screen text-foreground flex flex-col selection:bg-primary/20 selection:text-primary">
      {/* 1. Header Navbar */}
      <AppNavbar
        account={account}
        isWrongNetwork={isWrongNetwork}
        myContribution={myContribution}
        isOwner={isOwner}
        selectedTab={selectedTab}
        onSelectTab={setSelectedTab}
        onOpenCreate={onCreateOpen}
        connectWallet={connectWallet}
        disconnectWallet={disconnectWallet}
        switchNetwork={switchNetwork}
      />

      {/* Network Warning Banner */}
      <AnimatePresence>
        {isWrongNetwork && (
          <motion.div
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: "auto" }}
            exit={{ opacity: 0, height: 0 }}
            className="max-w-xl mx-auto w-full px-4 pt-4"
          >
            <div className="flex items-center justify-between p-3.5 bg-danger-500/10 border border-danger-500/30 rounded-2xl text-danger-600 dark:text-danger-300 text-xs backdrop-blur-md">
              <div className="flex items-center gap-2">
                <WarningCircle size={20} weight="duotone" className="text-danger shrink-0" />
                <span>Wrong network detected. Switch to Sepolia testnet to interact.</span>
              </div>
              <Button
                color="danger"
                size="sm"
                variant="flat"
                onPress={switchNetwork}
                className="text-xs font-semibold h-7 rounded-xl"
              >
                Switch Chain
              </Button>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      <main className="flex-1 pb-16">
        {/* 2. Hero Section */}
        <CampaignHero
          onOpenCreate={onCreateOpen}
          onExploreClick={() => {
            const el = document.getElementById("campaigns-grid");
            el?.scrollIntoView({ behavior: "smooth" });
          }}
        />

        {/* 3. KPI Stats Row */}
        <StatsRow
          dataLoading={dataLoading}
          totalRaised={totalRaisedCombined}
          activeCount={campaigns.filter((c) => c.isActive).length}
        />

        {/* 4. Campaign Grid */}
        <section
          id="campaigns-grid"
          className="max-w-6xl mx-auto w-full px-4 sm:px-6 lg:px-8 pt-10 space-y-6"
        >
          <div className="flex items-center justify-between border-b border-divider pb-4 flex-wrap gap-3">
            <div>
              <h2 className="text-xl font-extrabold tracking-tight">Active Opportunities</h2>
              <p className="text-xs text-default-500">
                Explore transparent blockchain campaigns or fund the verified Sepolia vault.
              </p>
            </div>

            {selectedTab === "my-contributions" && (
              <Chip color="primary" variant="flat" size="sm" className="font-mono text-xs">
                My Total Contributed: {formatEth(myContribution)} ETH
              </Chip>
            )}
          </div>

          {/* Grid Layout */}
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {dataLoading ? (
              [1, 2, 3].map((n) => <CampaignCardSkeleton key={n} />)
            ) : displayedCampaigns.length === 0 ? (
              <div className="col-span-full text-center py-16 bg-content1/50 rounded-2xl border border-divider backdrop-blur-md">
                <Coins size={40} weight="duotone" className="mx-auto text-default-400 mb-3" />
                <p className="text-sm font-semibold">No contributions recorded yet</p>
                <p className="text-xs text-default-500 mt-1 max-w-sm mx-auto">
                  Connect your MetaMask wallet and support Protocol Vault #001 to track your balance and history here.
                </p>
              </div>
            ) : (
              displayedCampaigns.map((camp, index) => (
                <CampaignCard
                  key={camp.id}
                  campaign={camp}
                  index={index}
                  onFundClick={onDonateOpen}
                />
              ))
            )}
          </div>

          {/* Owner Control Room */}
          <OwnerPanel
            isOwner={isOwner}
            txLoading={txLoading}
            contractGoalReached={contractGoalReached}
            contractIsActive={contractIsActive}
            onWithdraw={handleWithdraw}
          />

          {/* Live Transaction Status Alert */}
          <AnimatePresence>
            {txStatus && (
              <motion.div
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: 10 }}
                className={`p-4 rounded-2xl border text-xs flex items-center gap-3 backdrop-blur-md ${
                  txType === "success"
                    ? "bg-success-500/10 border-success-500/30 text-success-600 dark:text-success-300"
                    : txType === "error"
                    ? "bg-danger-500/10 border-danger-500/30 text-danger-600 dark:text-danger-300"
                    : "bg-primary-500/10 border-primary-500/30 text-primary-600 dark:text-primary-300"
                }`}
              >
                {txType === "success" ? (
                  <CheckCircle size={20} weight="duotone" className="text-success shrink-0" />
                ) : txType === "error" ? (
                  <WarningCircle size={20} weight="duotone" className="text-danger shrink-0" />
                ) : (
                  <Clock size={20} weight="duotone" className="text-primary shrink-0" />
                )}
                <span className="font-mono">{txStatus}</span>
              </motion.div>
            )}
          </AnimatePresence>
        </section>
      </main>

      {/* Modals for Donation and Campaign Launch */}
      <Modals
        isDonateOpen={isDonateOpen}
        onDonateOpenChange={onDonateOpenChange}
        isCreateOpen={isCreateOpen}
        onCreateOpenChange={onCreateOpenChange}
        contractGoal={contractGoal}
        contractRaised={contractRaised}
        txLoading={txLoading}
        onContribute={handleContribute}
      />

      {/* 5. Footer */}
      <footer className="border-t border-divider py-8 bg-content1/60 backdrop-blur-xl mt-auto">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 space-y-4">
          <div className="flex items-center justify-between flex-wrap gap-4 text-xs text-default-500">
            <div className="flex items-center gap-2">
              <span className="font-medium">Vault Contract:</span>
              <Snippet
                size="sm"
                symbol=""
                variant="flat"
                className="font-mono text-[11px] py-0.5 px-2 bg-content2/80 rounded-xl"
              >
                {CONTRACT_ADDRESS || "0x..."}
              </Snippet>
            </div>

            <div className="flex items-center gap-4">
              <a
                href={`https://sepolia.etherscan.io/address/${CONTRACT_ADDRESS}`}
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-1.5 text-primary hover:underline font-medium"
              >
                <span>Sepolia Etherscan</span>
                <ArrowSquareOut size={14} weight="bold" />
              </a>
              <a
                href="https://github.com/hetkumar5506/CrowdChain"
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-1.5 text-default-600 hover:text-foreground font-medium"
              >
                <span>GitHub Repo</span>
                <ArrowSquareOut size={14} weight="bold" />
              </a>
            </div>
          </div>

          <div className="flex items-center justify-between flex-wrap gap-2 text-[11px] text-default-400 pt-3 border-t border-divider">
            <p>CrowdChain Protocol © 2026 • Verified on Ethereum Sepolia Testnet</p>
            <p>Solidity • Hardhat • Ethers.js v6 • Next.js 14 • HeroUI • Phosphor Icons</p>
          </div>
        </div>
      </footer>
    </div>
  );
}
