"use client";

import { useState, useEffect } from "react";
import { motion, MotionConfig } from "framer-motion";
import {
  Sun,
  Moon,
  Wallet,
  Logout,
  Link,
  ShieldCheck,
  CheckCircle,
  AlarmCheck,
  MoneyWithdraw,
  Coins,
} from "reicon-react";

import { useCrowdChain, formatEth, formatCountdown } from "@/hooks/useCrowdChain";
import { Accordion, AccordionItemData } from "@/components/Accordion";
import { CONTRACT_ADDRESS } from "@/lib/contract";

const PROTOCOL_MECHANICS: AccordionItemData[] = [
  {
    id: "01",
    num: "01",
    title: "Non-Custodial Escrow",
    content:
      "Contributions transfer directly to the immutable Sepolia smart contract vault with ReentrancyGuard protection. There are zero intermediate custodial accounts, third-party custody risks, or platform take rates.",
  },
  {
    id: "02",
    num: "02",
    title: "Strict All-or-Nothing Rule",
    content:
      "Campaign pools enforce an algorithmic threshold and deadline on-chain. Capital is strictly disbursed to the creator only when the total funding goal is fulfilled. If the campaign ends without reaching the goal, 100% refunds unlock for all backers.",
  },
  {
    id: "03",
    num: "03",
    title: "Transparent Verification",
    content:
      "Every pledge, balance delta, and owner disbursal is broadcast to Ethereum Sepolia mempools, permanently recorded in the ledger, and verifiable in real time on Etherscan.",
  },
];

export default function Home() {
  const {
    account,
    isConfigured,
    isWrongNetwork,
    contractRaised,
    contractGoal,
    contractPercentage,
    contractGoalReached,
    contractIsActive,
    contractTimeLeft,
    contractWithdrawn,
    isOwner,
    myContribution,
    isRefundAvailable,
    dataLoading,
    txLoading,
    txStatus,
    txType,
    txHash,
    connectWallet,
    disconnectWallet,
    switchNetwork,
    handleContribute,
    handleWithdraw,
    handleRefund,
  } = useCrowdChain();

  const [inputAmount, setInputAmount] = useState("0.01");
  const [isDark, setIsDark] = useState(false);
  const [mounted, setMounted] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);

  const goalNum = parseFloat(contractGoal) || 0.03;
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
    if (!account) {
      connectWallet();
      return;
    }
    handleContribute(inputAmount);
  };

  const progressPercent = Math.min(contractPercentage, 100);
  const userHasContribution = parseFloat(myContribution) > 0;

  return (
    <MotionConfig reducedMotion="user">
      <div className="page">
        {/* ========================================================================= */}
        {/* 1. HEADER                                                                 */}
        {/* ========================================================================= */}
        <header className="site-head">
          <div className="brand-col">
            <div className="brand-row">
              <Coins size={22} className="text-zinc-900 dark:text-zinc-100" />
              <span className="wordmark">CrowdChain</span>
            </div>
            <p className="tagline">
              Autonomous Sepolia crowdfunding pool with non-custodial smart contracts.
            </p>
          </div>

          <div className="head-actions">
            {/* Wallet Connect / Account Info */}
            {account ? (
              <div style={{ position: "relative" }}>
                <button
                  type="button"
                  onClick={() => setMenuOpen(!menuOpen)}
                  className="wallet-btn"
                >
                  <span
                    style={{
                      width: 7,
                      height: 7,
                      borderRadius: "50%",
                      background: "var(--primary)",
                    }}
                  />
                  <span className="font-mono-addr">
                    {account.slice(0, 6)}…{account.slice(-4)}
                  </span>
                </button>

                {menuOpen && (
                  <>
                    <div
                      style={{ position: "fixed", inset: 0, zIndex: 40 }}
                      onClick={() => setMenuOpen(false)}
                    />
                    <div
                      style={{
                        position: "absolute",
                        right: 0,
                        marginTop: 8,
                        width: 260,
                        padding: 14,
                        borderRadius: "var(--radius)",
                        border: "1px solid var(--border)",
                        background: "var(--card)",
                        zIndex: 50,
                        fontSize: 12,
                      }}
                    >
                      <div style={{ marginBottom: 10 }}>
                        <span style={{ color: "var(--muted-foreground)", fontSize: 11 }}>
                          Connected Wallet
                        </span>
                        <p
                          className="font-mono-addr"
                          style={{
                            wordBreak: "break-all",
                            userSelect: "all",
                            marginTop: 2,
                            color: "var(--foreground)",
                          }}
                        >
                          {account}
                        </p>
                      </div>

                      <div
                        style={{
                          display: "flex",
                          justifyContent: "space-between",
                          padding: "8px 0",
                          borderTop: "1px solid var(--border)",
                        }}
                      >
                        <span style={{ color: "var(--muted-foreground)" }}>Contributed:</span>
                        <span
                          style={{
                            fontWeight: 600,
                            fontVariantNumeric: "tabular-nums",
                            color: "var(--foreground)",
                          }}
                        >
                          {formatEth(myContribution)} ETH
                        </span>
                      </div>

                      <div
                        style={{
                          paddingTop: 8,
                          borderTop: "1px solid var(--border)",
                          display: "flex",
                          flexDirection: "column",
                          gap: 6,
                        }}
                      >
                        <a
                          href={`https://sepolia.etherscan.io/address/${account}`}
                          target="_blank"
                          rel="noreferrer"
                          style={{
                            display: "inline-flex",
                            alignItems: "center",
                            gap: 6,
                            color: "var(--muted-foreground)",
                            textDecoration: "none",
                          }}
                        >
                          <Link size={13} />
                          <span>View on Etherscan</span>
                        </a>
                        <button
                          type="button"
                          onClick={() => {
                            setMenuOpen(false);
                            disconnectWallet();
                          }}
                          style={{
                            background: "none",
                            border: "none",
                            padding: 0,
                            display: "inline-flex",
                            alignItems: "center",
                            gap: 6,
                            color: "var(--destructive)",
                            cursor: "pointer",
                            fontSize: 12,
                          }}
                        >
                          <Logout size={13} />
                          <span>Disconnect</span>
                        </button>
                      </div>
                    </div>
                  </>
                )}
              </div>
            ) : (
              <button
                type="button"
                onClick={connectWallet}
                className="wallet-btn wallet-btn-primary"
              >
                <Wallet size={15} />
                <span>Connect Wallet</span>
              </button>
            )}

            {/* Theme Toggle Button */}
            {mounted && (
              <button
                type="button"
                aria-label="Toggle Theme"
                onClick={toggleTheme}
                className="icon-btn"
              >
                {isDark ? <Sun size={17} /> : <Moon size={17} />}
              </button>
            )}
          </div>
        </header>

        {/* ========================================================================= */}
        {/* 2. CONFIG & NETWORK GUARDS                                                */}
        {/* ========================================================================= */}
        {!isConfigured && (
          <div className="warn-strip" style={{ marginBottom: 20 }}>
            <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
              <ShieldCheck size={16} />
              <span>
                <strong>Setup Notice:</strong> Contract address not configured. Please set{" "}
                <code className="font-mono-addr">NEXT_PUBLIC_CONTRACT_ADDRESS</code> in your{" "}
                <code className="font-mono-addr">.env.local</code>.
              </span>
            </div>
          </div>
        )}

        {isWrongNetwork && (
          <div className="warn-strip">
            <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
              <ShieldCheck size={16} />
              <span>You are connected to the wrong network.</span>
            </div>
            <button
              type="button"
              onClick={switchNetwork}
              style={{
                height: 28,
                padding: "0 10px",
                borderRadius: "var(--radius)",
                border: "none",
                background: "var(--destructive)",
                color: "#fff",
                fontSize: 12,
                fontWeight: 600,
                cursor: "pointer",
              }}
            >
              Switch to Sepolia
            </button>
          </div>
        )}

        {/* ========================================================================= */}
        {/* 3. MAIN CAMPAIGN VAULT CARD                                              */}
        {/* ========================================================================= */}
        <section className="card">
          <div className="card-top">
            <h2 className="card-title">Sepolia Campaign Vault</h2>
            <div className="status-indicator">
              <span
                className={`status-dot ${
                  contractGoalReached ? "" : contractIsActive ? "running" : ""
                }`}
              />
              <span>
                {contractGoalReached
                  ? "Goal Reached"
                  : contractIsActive
                  ? "Active"
                  : "Closed"}
              </span>
            </div>
          </div>

          {/* 4-Column Hairline Stat Strip */}
          <div className="stat-strip">
            {/* 1. Raised */}
            <div className="stat-cell">
              <span className="stat-lbl">Raised</span>
              {dataLoading ? (
                <div
                  className="skeleton-box"
                  style={{ width: 120, height: 26, margin: "2px 0 8px" }}
                />
              ) : (
                <div style={{ display: "flex", alignItems: "baseline", gap: 6 }}>
                  <span className="stat-val">{formatEth(contractRaised)}</span>
                  <span className="stat-sub">/ {formatEth(contractGoal)} ETH</span>
                </div>
              )}
              <div className="bar">
                <div className="bar-fill" style={{ width: `${progressPercent}%` }} />
              </div>
            </div>

            {/* 2. Funded % */}
            <div className="stat-cell">
              <span className="stat-lbl">Funded</span>
              {dataLoading ? (
                <div className="skeleton-box" style={{ width: 60, height: 26 }} />
              ) : (
                <span className="stat-val">{contractPercentage.toFixed(1)}%</span>
              )}
            </div>

            {/* 3. Time Left */}
            <div className="stat-cell">
              <span className="stat-lbl">Time Left</span>
              {dataLoading ? (
                <div className="skeleton-box" style={{ width: 80, height: 26 }} />
              ) : (
                <span className="stat-val">{formatCountdown(contractTimeLeft)}</span>
              )}
            </div>

            {/* 4. Your Contribution */}
            <div className="stat-cell">
              <span className="stat-lbl">Your Contribution</span>
              {dataLoading ? (
                <div className="skeleton-box" style={{ width: 80, height: 26 }} />
              ) : (
                <span className="stat-val">{formatEth(myContribution)} ETH</span>
              )}
            </div>
          </div>

          {/* Inline Action Form: Contribute or Claim Refund */}
          {isRefundAvailable && userHasContribution ? (
            <div
              style={{
                marginTop: 20,
                padding: 16,
                borderRadius: "var(--radius)",
                border: "1px solid oklch(0.6 0.13 75 / 30%)",
                background: "oklch(0.6 0.13 75 / 10%)",
                display: "flex",
                alignItems: "center",
                justifyContent: "space-between",
                gap: 12,
              }}
            >
              <div>
                <strong style={{ fontSize: 14, color: "var(--foreground)" }}>
                  Campaign Target Not Met
                </strong>
                <p style={{ margin: "2px 0 0", fontSize: 13, color: "var(--muted-foreground)" }}>
                  The deadline expired without reaching the {contractGoal} ETH goal. You can claim a 100% refund of your {formatEth(myContribution)} ETH contribution.
                </p>
              </div>

              <motion.button
                type="button"
                whileTap={{ scale: 0.98 }}
                onClick={handleRefund}
                disabled={txLoading}
                className="primary-btn"
                style={{ flexShrink: 0 }}
              >
                <MoneyWithdraw size={15} />
                <span>{txLoading ? "Refunding..." : "Claim Full Refund"}</span>
              </motion.button>
            </div>
          ) : (
            <div>
              <form onSubmit={onContributeSubmit} className="form-row">
                <div className="input-container">
                  <input
                    type="number"
                    step="0.001"
                    min="0.001"
                    placeholder="0.01"
                    value={inputAmount}
                    onChange={(e) => setInputAmount(e.target.value)}
                    className="text-input"
                  />
                  <span className="input-badge">ETH</span>
                </div>
                <motion.button
                  type="submit"
                  whileTap={{ scale: 0.98 }}
                  disabled={txLoading}
                  className="primary-btn"
                >
                  <Wallet size={15} />
                  <span>{txLoading ? "Processing..." : "Contribute"}</span>
                </motion.button>
              </form>

              {/* Quick Preset Selector & Remaining Goal Target */}
              <div className="preset-chips-row">
                <div className="preset-chips-group">
                  {["0.005", "0.01", "0.02"].map((preset) => (
                    <button
                      key={preset}
                      type="button"
                      onClick={() => setInputAmount(preset)}
                      className={`preset-chip ${inputAmount === preset ? "active" : ""}`}
                    >
                      +{preset}
                    </button>
                  ))}
                  {remainingToGoal > 0 && (
                    <button
                      type="button"
                      onClick={() => setInputAmount(remainingToGoal.toFixed(4).replace(/\.?0+$/, ""))}
                      className={`preset-chip ${inputAmount === remainingToGoal.toFixed(4).replace(/\.?0+$/, "") ? "active" : ""}`}
                    >
                      Fill Goal ({remainingToGoal.toFixed(3)} ETH)
                    </button>
                  )}
                </div>

                <span className="preset-needed-text">
                  {remainingToGoal > 0 ? (
                    <>Goal diff: <strong>{remainingToGoal.toFixed(3)} ETH</strong></>
                  ) : (
                    <>Goal reached</>
                  )}
                </span>
              </div>
            </div>
          )}

          {/* Inline Transaction Feedback & Etherscan Link */}
          {txStatus && (
            <div
              className={`status-card ${
                txType === "success"
                  ? "success"
                  : txType === "error"
                  ? "error"
                  : "info"
              }`}
              style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}
            >
              <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
                {txType === "success" ? (
                  <CheckCircle size={16} />
                ) : txType === "error" ? (
                  <ShieldCheck size={16} />
                ) : (
                  <AlarmCheck size={16} />
                )}
                <span>{txStatus}</span>
              </div>

              {txHash && (
                <a
                  href={`https://sepolia.etherscan.io/tx/${txHash}`}
                  target="_blank"
                  rel="noreferrer"
                  style={{
                    display: "inline-flex",
                    alignItems: "center",
                    gap: 4,
                    color: "inherit",
                    fontWeight: 600,
                    textDecoration: "underline",
                    fontSize: 12,
                    flexShrink: 0,
                    marginLeft: 12,
                  }}
                >
                  <span>View on Etherscan</span>
                  <Link size={12} />
                </a>
              )}
            </div>
          )}
        </section>

        {/* ========================================================================= */}
        {/* 4. OWNER CARD (Rendered Only if isOwner)                                  */}
        {/* ========================================================================= */}
        {isOwner && (
          <section className="card">
            <div
              style={{
                display: "flex",
                alignItems: "center",
                justifyContent: "space-between",
                gap: 16,
              }}
            >
              <div>
                <h3
                  style={{
                    fontFamily: "var(--font-display), var(--body)",
                    fontSize: 15,
                    fontWeight: 600,
                    margin: 0,
                  }}
                >
                  Owner Disbursal Control
                </h3>
                <p
                  style={{
                    fontSize: 13,
                    color: "var(--muted-foreground)",
                    margin: "4px 0 0",
                  }}
                >
                  Disburse vault balance to your verified creator wallet once the target is met.
                </p>
              </div>

              <motion.button
                type="button"
                whileTap={{ scale: 0.98 }}
                onClick={handleWithdraw}
                disabled={txLoading || !contractGoalReached || contractWithdrawn}
                className="primary-btn"
                style={{ flexShrink: 0 }}
              >
                <MoneyWithdraw size={15} />
                <span>
                  {contractWithdrawn
                    ? "Funds Disbursed"
                    : txLoading
                    ? "Withdrawing..."
                    : "Withdraw Funds"}
                </span>
              </motion.button>
            </div>
          </section>
        )}

        {/* ========================================================================= */}
        {/* 5. PROTOCOL MECHANICS ACCORDION                                           */}
        {/* ========================================================================= */}
        <section className="how">
          <h3 className="how-title">Protocol Mechanics</h3>
          <Accordion items={PROTOCOL_MECHANICS} defaultOpenId="01" />
        </section>

        {/* ========================================================================= */}
        {/* 6. MINIMAL FOOTER                                                         */}
        {/* ========================================================================= */}
        <footer className="foot">
          <div>
            <span>Contract Vault: </span>
            <span className="font-mono-addr">
              {CONTRACT_ADDRESS
                ? `${CONTRACT_ADDRESS.slice(0, 10)}…${CONTRACT_ADDRESS.slice(-8)}`
                : "Not configured"}
            </span>
          </div>

          <div style={{ display: "flex", alignItems: "center", gap: 16 }}>
            <span>Solidity • Hardhat • Ethers.js • Next.js</span>
            <a
              href="https://github.com/hetkumar5506/CrowdChain"
              target="_blank"
              rel="noreferrer"
            >
              <span>GitHub</span>
              <Link size={13} />
            </a>
          </div>
        </footer>
      </div>
    </MotionConfig>
  );
}
