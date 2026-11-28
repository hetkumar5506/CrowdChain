"use client";

import { useState } from "react";
import {
  Card,
  CardHeader,
  CardBody,
  CardFooter,
  Progress,
  Chip,
  Button,
  Input,
  Skeleton,
  Snippet,
} from "@heroui/react";
import {
  WarningCircle,
  CheckCircle,
  Clock,
  ArrowSquareOut,
  HandCoins,
} from "@phosphor-icons/react";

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

  const onContributeClick = () => {
    if (!account) {
      connectWallet();
      return;
    }
    handleContribute(inputAmount);
  };

  return (
    <div className="min-h-screen bg-background text-foreground flex flex-col font-sans">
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

      {/* 2. Main Centered Content */}
      <main className="flex-1 flex flex-col items-center justify-center px-4 py-12">
        <div className="w-full max-w-xl space-y-6">
          {/* Wrong Network Notice */}
          {isWrongNetwork && (
            <div className="flex items-center justify-between p-3 bg-danger-500/10 border border-danger-500/20 rounded-xl text-danger-600 dark:text-danger-400 text-xs">
              <div className="flex items-center gap-2">
                <WarningCircle size={17} weight="regular" className="text-danger shrink-0" />
                <span>Please switch your wallet network to Sepolia.</span>
              </div>
              <Button
                color="danger"
                size="sm"
                variant="flat"
                onPress={switchNetwork}
                className="text-xs font-medium h-7 rounded-lg"
              >
                Switch
              </Button>
            </div>
          )}

          {/* Primary Campaign Vault Card */}
          <Card className="border border-default-200/60 dark:border-default-100/50 shadow-none bg-content1 rounded-2xl">
            {/* Header */}
            <CardHeader className="px-6 pt-6 pb-2 flex items-center justify-between">
              <div>
                <h1 className="text-lg font-semibold tracking-tight text-foreground">
                  CrowdChain Vault
                </h1>
                <p className="text-xs text-default-400 mt-0.5">
                  Decentralized funding pool on Ethereum Sepolia
                </p>
              </div>
              <Chip
                size="sm"
                variant="flat"
                color={
                  contractGoalReached
                    ? "success"
                    : contractIsActive
                    ? "primary"
                    : "default"
                }
                className="h-6 text-xs font-sans px-2"
              >
                {contractGoalReached
                  ? "Goal Reached"
                  : contractIsActive
                  ? "Active"
                  : "Closed"}
              </Chip>
            </CardHeader>

            {/* Body */}
            <CardBody className="px-6 py-6 space-y-6">
              {/* Primary Large ETH Display */}
              <div>
                <span className="text-xs text-default-400 uppercase tracking-wider block mb-1">
                  Total Raised
                </span>
                {dataLoading ? (
                  <Skeleton className="h-12 w-48 rounded-lg" />
                ) : (
                  <div className="flex items-baseline gap-2">
                    <span className="text-4xl sm:text-5xl font-semibold tracking-tight tabular-nums text-foreground">
                      {formatEth(contractRaised)}
                    </span>
                    <span className="text-sm text-default-500 font-sans tabular-nums">
                      / {formatEth(contractGoal)} ETH
                    </span>
                  </div>
                )}
              </div>

              {/* Progress Bar */}
              <div className="space-y-1.5">
                <Progress
                  aria-label="Funding Progress"
                  size="sm"
                  radius="full"
                  value={Math.min(contractPercentage, 100)}
                  color={contractGoalReached ? "success" : "primary"}
                  className="w-full"
                />
              </div>

              {/* 3-Column Stats Row */}
              <div className="grid grid-cols-3 gap-4 pt-2 border-t border-default-200/50 dark:border-default-100/30 text-left">
                <div>
                  <span className="text-xs text-default-400 block">Time Left</span>
                  {dataLoading ? (
                    <Skeleton className="h-5 w-16 rounded mt-1" />
                  ) : (
                    <span className="text-sm font-semibold tracking-tight tabular-nums text-foreground block mt-0.5">
                      {formatCountdown(contractTimeLeft)}
                    </span>
                  )}
                </div>

                <div>
                  <span className="text-xs text-default-400 block">Funded</span>
                  {dataLoading ? (
                    <Skeleton className="h-5 w-14 rounded mt-1" />
                  ) : (
                    <span className="text-sm font-semibold tracking-tight tabular-nums text-foreground block mt-0.5">
                      {contractPercentage.toFixed(1)}%
                    </span>
                  )}
                </div>

                <div>
                  <span className="text-xs text-default-400 block">Your Contribution</span>
                  {dataLoading ? (
                    <Skeleton className="h-5 w-16 rounded mt-1" />
                  ) : (
                    <span className="text-sm font-semibold tracking-tight tabular-nums text-foreground block mt-0.5">
                      {formatEth(myContribution)} ETH
                    </span>
                  )}
                </div>
              </div>
            </CardBody>

            {/* Footer / Inline Action */}
            <CardFooter className="px-6 py-4 bg-default-50/50 dark:bg-default-100/10 border-t border-default-200/50 dark:border-default-100/30 flex items-center gap-3">
              <Input
                type="number"
                step="0.005"
                min="0.001"
                placeholder="0.01"
                value={inputAmount}
                onValueChange={setInputAmount}
                variant="bordered"
                size="sm"
                endContent={<span className="text-xs text-default-400">ETH</span>}
                className="w-full tabular-nums"
              />
              <Button
                color="primary"
                size="sm"
                onPress={onContributeClick}
                isLoading={txLoading}
                isDisabled={txLoading}
                startContent={!txLoading && <HandCoins size={16} weight="regular" />}
                className="font-medium text-xs h-9 px-5 rounded-lg bg-foreground text-background shrink-0 shadow-none"
              >
                Contribute
              </Button>
            </CardFooter>
          </Card>

          {/* Owner Control Card (Secondary, if Owner) */}
          <OwnerPanel
            isOwner={isOwner}
            txLoading={txLoading}
            contractGoalReached={contractGoalReached}
            contractIsActive={contractIsActive}
            onWithdraw={handleWithdraw}
          />

          {/* Transaction Notification */}
          {txStatus && (
            <div
              className={`p-3.5 rounded-xl border text-xs flex items-center gap-2.5 ${
                txType === "success"
                  ? "bg-success-500/10 border-success-500/20 text-success-600 dark:text-success-400"
                  : txType === "error"
                  ? "bg-danger-500/10 border-danger-500/20 text-danger-600 dark:text-danger-400"
                  : "bg-default-100 border-default-200/50 text-default-600"
              }`}
            >
              {txType === "success" ? (
                <CheckCircle size={18} weight="regular" className="text-success shrink-0" />
              ) : txType === "error" ? (
                <WarningCircle size={18} weight="regular" className="text-danger shrink-0" />
              ) : (
                <Clock size={18} weight="regular" className="text-default-400 shrink-0" />
              )}
              <span className="font-sans leading-relaxed">{txStatus}</span>
            </div>
          )}
        </div>
      </main>

      {/* 3. Minimal Footer */}
      <footer className="border-t border-default-200/50 dark:border-default-100/30 py-6 text-xs text-default-400">
        <div className="max-w-xl mx-auto px-4 flex items-center justify-between flex-wrap gap-3">
          <div className="flex items-center gap-2">
            <span>Contract:</span>
            <Snippet
              size="sm"
              symbol=""
              variant="flat"
              className="text-xs font-mono py-0.5 px-2 bg-default-100 rounded-md text-foreground"
            >
              {CONTRACT_ADDRESS || "0x..."}
            </Snippet>
          </div>
          <div className="flex items-center gap-4">
            <a
              href={`https://sepolia.etherscan.io/address/${CONTRACT_ADDRESS}`}
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-1 hover:text-foreground"
            >
              <span>Etherscan</span>
              <ArrowSquareOut size={13} weight="regular" />
            </a>
            <a
              href="https://github.com/hetkumar5506/CrowdChain"
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-1 hover:text-foreground"
            >
              <span>GitHub</span>
              <ArrowSquareOut size={13} weight="regular" />
            </a>
          </div>
        </div>
      </footer>
    </div>
  );
}
