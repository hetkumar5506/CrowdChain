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
  const [isDark, setIsDark] = useState(false);
  const [mounted, setMounted] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);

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
        {/* 2. WRONG NETWORK BANNER                                                   */}
        {/* ========================================================================= */}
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

          {/* Inline Contribution Form */}
          <form onSubmit={onContributeSubmit} className="form-row">
            <input
              type="number"
              step="0.005"
              min="0.001"
              placeholder="0.01"
              value={inputAmount}
              onChange={(e) => setInputAmount(e.target.value)}
              className="text-input"
            />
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

          {/* Inline Transaction Feedback */}
          {txStatus && (
            <div
              className={`status-card ${
                txType === "success"
                  ? "success"
                  : txType === "error"
                  ? "error"
                  : "info"
              }`}
            >
              {txType === "success" ? (
                <CheckCircle size={16} />
              ) : txType === "error" ? (
                <ShieldCheck size={16} />
              ) : (
                <AlarmCheck size={16} />
              )}
              <span>{txStatus}</span>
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
                    fontFamily: 'var(--font-display), var(--body)',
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
                  Disburse vault balance to your verified creator wallet upon target attainment.
                </p>
              </div>

              <motion.button
                type="button"
                whileTap={{ scale: 0.98 }}
                onClick={handleWithdraw}
                disabled={txLoading || (!contractGoalReached && contractIsActive)}
                className="primary-btn"
                style={{ flexShrink: 0 }}
              >
                <MoneyWithdraw size={15} />
                <span>Withdraw Funds</span>
              </motion.button>
            </div>
          </section>
        )}

        {/* ========================================================================= */}
        {/* 5. HOW IT WORKS                                                           */}
        {/* ========================================================================= */}
        <section className="how">
          <h3 className="how-title">Protocol Mechanics</h3>

          <div className="how-row">
            <span className="how-num">01</span>
            <div className="how-text">
              <strong>Non-Custodial Escrow:</strong> ETH is locked directly into the
              Sepolia smart contract without intermediate custodial wallets or platform take rates.
            </div>
          </div>

          <div className="how-row">
            <span className="how-num">02</span>
            <div className="how-text">
              <strong>All-or-Nothing Safeguard:</strong> Campaigns define a target threshold and
              deadline. Capital releases only when the target is fulfilled or duration elapses.
            </div>
          </div>

          <div className="how-row">
            <span className="how-num">03</span>
            <div className="how-text">
              <strong>Transparent Verification:</strong> State and ledger transitions are indexed
              publicly and can be verified independently on Etherscan.
            </div>
          </div>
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

          <div style={{ display: "flex", gap: 16 }}>
            <a
              href={`https://sepolia.etherscan.io/address/${CONTRACT_ADDRESS}`}
              target="_blank"
              rel="noreferrer"
            >
              <span>Sepolia Etherscan</span>
              <Link size={13} />
            </a>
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
