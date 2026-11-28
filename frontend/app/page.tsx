"use client";

import { useState } from "react";
import {
  AlarmCheck,
  CheckCircle,
  Link,
  ShieldCheck,
  Wallet,
} from "reicon-react";

import { useCrowdChain, formatEth, formatCountdown } from "@/hooks/useCrowdChain";
import { AppNavbar } from "@/components/Navbar";
import { OwnerPanel } from "@/components/OwnerPanel";
import { CONTRACT_ADDRESS } from "@/lib/contract";

export default function Home() {
  const {
    account,
    isWrongNetwork,
    contractRaised,
    contractGoal,
    contractPercentage,
    contractGoalReached,
    contractIsActive,
    contractTimeLeft,
    isOwner,
    myContribution,
    dataLoading,
    txLoading,
    txStatus,
    txType,
    connectWallet,
    disconnectWallet,
    switchNetwork,
    handleContribute,
    handleWithdraw,
  } = useCrowdChain();

  const [inputAmount, setInputAmount] = useState("0.01");

  const onContributeSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!account) {
      connectWallet();
      return;
    }
    handleContribute(inputAmount);
  };

  const progressPercent = Math.min(contractPercentage, 100);

  return (
    <div className="min-h-screen bg-zinc-50 dark:bg-[#09090b] text-zinc-900 dark:text-zinc-50 flex flex-col font-sans transition-colors">
      {/* 1. Minimal Header */}
      <AppNavbar
        account={account}
        isWrongNetwork={isWrongNetwork}
        myContribution={myContribution}
        isOwner={isOwner}
        connectWallet={connectWallet}
        disconnectWallet={disconnectWallet}
        switchNetwork={switchNetwork}
      />

      {/* 2. Main Centered Single Vault Container */}
      <main className="flex-1 max-w-lg w-full mx-auto px-4 py-12 sm:py-20 space-y-6">
        {/* Wrong Network Notice */}
        {isWrongNetwork && (
          <div className="p-3.5 rounded-xl border border-red-500/20 bg-red-500/10 text-red-600 dark:text-red-400 text-xs flex items-center justify-between gap-3">
            <div className="flex items-center gap-2">
              <ShieldCheck size={16} className="shrink-0" />
              <span>You are connected to the wrong network.</span>
            </div>
            <button
              type="button"
              onClick={switchNetwork}
              className="px-2.5 py-1 font-medium rounded bg-red-600 text-white hover:bg-red-700 transition-colors shrink-0"
            >
              Switch to Sepolia
            </button>
          </div>
        )}

        {/* Main Vault Card */}
        <div className="p-6 sm:p-7 rounded-2xl border border-zinc-200 dark:border-zinc-800/80 bg-white dark:bg-[#111113] space-y-6">
          {/* Header */}
          <div className="flex items-center justify-between">
            <div>
              <h1 className="text-xl font-semibold tracking-tight text-zinc-900 dark:text-zinc-50">
                Campaign Vault
              </h1>
              <p className="text-xs text-zinc-500 dark:text-zinc-400 mt-0.5">
                Decentralized on-chain pool on Ethereum Sepolia
              </p>
            </div>
            <span
              className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-medium ${
                contractGoalReached
                  ? "bg-emerald-500/10 text-emerald-600 dark:text-emerald-400"
                  : contractIsActive
                  ? "bg-zinc-100 dark:bg-zinc-800 text-zinc-700 dark:text-zinc-300"
                  : "bg-zinc-100 dark:bg-zinc-800 text-zinc-500"
              }`}
            >
              <span
                className={`w-1.5 h-1.5 rounded-full ${
                  contractGoalReached
                    ? "bg-emerald-500"
                    : contractIsActive
                    ? "bg-indigo-500"
                    : "bg-zinc-400"
                }`}
              />
              {contractGoalReached
                ? "Goal Reached"
                : contractIsActive
                ? "Active"
                : "Closed"}
            </span>
          </div>

          {/* Funding Display */}
          <div className="space-y-1">
            <span className="text-xs text-zinc-500 dark:text-zinc-400 block uppercase tracking-wider">
              Total Raised
            </span>
            {dataLoading ? (
              <div className="h-12 w-48 rounded-lg bg-zinc-200 dark:bg-zinc-800 animate-pulse" />
            ) : (
              <div className="flex items-baseline gap-2">
                <span className="text-4xl sm:text-5xl font-semibold tracking-tight tabular-nums text-zinc-900 dark:text-zinc-50">
                  {formatEth(contractRaised)}
                </span>
                <span className="text-sm text-zinc-500 dark:text-zinc-400 tabular-nums">
                  of {formatEth(contractGoal)} ETH goal
                </span>
              </div>
            )}
          </div>

          {/* Progress Bar */}
          <div className="space-y-2">
            <div className="w-full h-2 rounded-full bg-zinc-100 dark:bg-zinc-800/80 overflow-hidden">
              <div
                className={`h-full rounded-full transition-all duration-500 ${
                  contractGoalReached ? "bg-emerald-500" : "bg-indigo-500"
                }`}
                style={{ width: `${progressPercent}%` }}
              />
            </div>
          </div>

          {/* 3-Column Stats Row */}
          <div className="grid grid-cols-3 gap-4 pt-4 border-t border-zinc-100 dark:border-zinc-800/80">
            <div>
              <span className="text-xs text-zinc-500 dark:text-zinc-400 block">Time Left</span>
              {dataLoading ? (
                <div className="h-5 w-16 rounded bg-zinc-200 dark:bg-zinc-800 animate-pulse mt-1" />
              ) : (
                <span className="text-sm font-semibold tracking-tight tabular-nums text-zinc-900 dark:text-zinc-100 block mt-0.5">
                  {formatCountdown(contractTimeLeft)}
                </span>
              )}
            </div>

            <div>
              <span className="text-xs text-zinc-500 dark:text-zinc-400 block">Funded</span>
              {dataLoading ? (
                <div className="h-5 w-12 rounded bg-zinc-200 dark:bg-zinc-800 animate-pulse mt-1" />
              ) : (
                <span className="text-sm font-semibold tracking-tight tabular-nums text-zinc-900 dark:text-zinc-100 block mt-0.5">
                  {contractPercentage.toFixed(1)}%
                </span>
              )}
            </div>

            <div>
              <span className="text-xs text-zinc-500 dark:text-zinc-400 block">Your Contribution</span>
              {dataLoading ? (
                <div className="h-5 w-16 rounded bg-zinc-200 dark:bg-zinc-800 animate-pulse mt-1" />
              ) : (
                <span className="text-sm font-semibold tracking-tight tabular-nums text-zinc-900 dark:text-zinc-100 block mt-0.5">
                  {formatEth(myContribution)} ETH
                </span>
              )}
            </div>
          </div>

          {/* Contribute Form */}
          <form
            onSubmit={onContributeSubmit}
            className="pt-4 border-t border-zinc-100 dark:border-zinc-800/80 flex items-center gap-2.5"
          >
            <div className="relative flex-1">
              <input
                type="number"
                step="0.005"
                min="0.001"
                placeholder="0.01"
                value={inputAmount}
                onChange={(e) => setInputAmount(e.target.value)}
                className="w-full px-3 py-2 text-sm rounded-lg border border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-zinc-900 text-zinc-900 dark:text-zinc-100 tabular-nums focus:outline-none focus:ring-1 focus:ring-zinc-400 dark:focus:ring-zinc-600 transition-colors"
              />
              <span className="absolute right-3 top-1/2 -translate-y-1/2 text-xs text-zinc-400 pointer-events-none">
                ETH
              </span>
            </div>

            <button
              type="submit"
              disabled={txLoading}
              className="inline-flex items-center gap-1.5 px-4 py-2 text-sm font-medium rounded-lg bg-zinc-900 dark:bg-zinc-100 text-white dark:text-zinc-900 hover:opacity-90 disabled:opacity-50 disabled:cursor-not-allowed transition-opacity shrink-0"
            >
              <Wallet size={15} />
              <span>{txLoading ? "Processing..." : "Contribute"}</span>
            </button>
          </form>

          {/* Transaction Status Notice */}
          {txStatus && (
            <div
              className={`p-3 rounded-xl border text-xs flex items-center gap-2 ${
                txType === "success"
                  ? "border-emerald-500/20 bg-emerald-500/10 text-emerald-600 dark:text-emerald-400"
                  : txType === "error"
                  ? "border-red-500/20 bg-red-500/10 text-red-600 dark:text-red-400"
                  : "border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-zinc-900 text-zinc-600 dark:text-zinc-300"
              }`}
            >
              {txType === "success" ? (
                <CheckCircle size={16} className="text-emerald-600 dark:text-emerald-400 shrink-0" />
              ) : txType === "error" ? (
                <ShieldCheck size={16} className="text-red-600 dark:text-red-400 shrink-0" />
              ) : (
                <AlarmCheck size={16} className="text-zinc-500 shrink-0" />
              )}
              <span className="leading-relaxed">{txStatus}</span>
            </div>
          )}
        </div>

        {/* Owner Card (Only when isOwner is true) */}
        <OwnerPanel
          isOwner={isOwner}
          txLoading={txLoading}
          contractGoalReached={contractGoalReached}
          contractIsActive={contractIsActive}
          onWithdraw={handleWithdraw}
        />
      </main>

      {/* 3. Minimal Footer */}
      <footer className="border-t border-zinc-200 dark:border-zinc-800/80 py-6 text-xs text-zinc-500 dark:text-zinc-400">
        <div className="max-w-lg mx-auto px-4 flex items-center justify-between flex-wrap gap-2">
          <div className="flex items-center gap-1.5">
            <span>Contract:</span>
            <span className="font-mono text-zinc-700 dark:text-zinc-300">
              {CONTRACT_ADDRESS ? `${CONTRACT_ADDRESS.slice(0, 8)}…${CONTRACT_ADDRESS.slice(-6)}` : "Not set"}
            </span>
          </div>

          <div className="flex items-center gap-3">
            <a
              href={`https://sepolia.etherscan.io/address/${CONTRACT_ADDRESS}`}
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-1 hover:text-zinc-900 dark:hover:text-zinc-100 transition-colors"
            >
              <span>Sepolia Etherscan</span>
              <Link size={13} />
            </a>
            <a
              href="https://github.com/hetkumar5506/CrowdChain"
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-1 hover:text-zinc-900 dark:hover:text-zinc-100 transition-colors"
            >
              <span>GitHub</span>
              <Link size={13} />
            </a>
          </div>
        </div>
      </footer>
    </div>
  );
}
