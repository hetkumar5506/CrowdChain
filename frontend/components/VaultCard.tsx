"use client";

import React from "react";
import { motion } from "framer-motion";
import {
  Wallet,
  MoneyWithdraw,
  CheckCircle,
  ShieldCheck,
  AlarmCheck,
  Link,
  Target,
  AlarmCheck as TimeIcon,
  Crown,
} from "reicon-react";
import { formatEth, formatCountdown } from "@/hooks/useCrowdChain";

interface VaultCardProps {
  title?: string;
  description?: string;
  dataLoading: boolean;
  contractRaised: string;
  contractGoal: string;
  contractPercentage: number;
  contractIsActive: boolean;
  contractGoalReached: boolean;
  contractWithdrawn: boolean;
  contractTimeLeft: number;
  contractOwner: string;
  myContribution: string;
  isRefundAvailable: boolean;
  handleRefund: () => void;
  inputAmount: string;
  setInputAmount: (val: string) => void;
  onContributeSubmit: (e: React.FormEvent) => void;
  txLoading: boolean;
  txStatus: string | null;
  txType: "info" | "success" | "error" | null;
  txHash: string | null;
  remainingToGoal: number;
}

// --- VaultCard Component ---
// Primary campaign view displaying raised funds, goal progress, countdown timer,
// contribution input form, and refund trigger when applicable.
export function VaultCard({
  title,
  description,
  dataLoading,
  contractRaised,
  contractGoal,
  contractPercentage,
  contractIsActive,
  contractGoalReached,
  contractWithdrawn,
  contractTimeLeft,
  contractOwner,
  myContribution,
  isRefundAvailable,
  handleRefund,
  inputAmount,
  setInputAmount,
  onContributeSubmit,
  txLoading,
  txStatus,
  txType,
  txHash,
  remainingToGoal,
}: VaultCardProps) {
  if (dataLoading) {
    return (
      <section className="card">
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
          <div>
            <div className="skeleton-box" style={{ width: 140, height: 16, marginBottom: 8 }} />
            <div className="skeleton-box" style={{ width: 220, height: 12 }} />
          </div>
          <div className="skeleton-box" style={{ width: 80, height: 20 }} />
        </div>
        <div className="stat-strip" style={{ margin: "24px -24px" }}>
          {[1, 2, 3, 4].map((i) => (
            <div key={i} className="stat-cell">
              <div className="skeleton-box" style={{ width: 50, height: 12, marginBottom: 8 }} />
              <div className="skeleton-box" style={{ width: 80, height: 20 }} />
            </div>
          ))}
        </div>
        <div className="skeleton-box" style={{ width: "100%", height: 42, marginTop: 16 }} />
      </section>
    );
  }

  const isLive = contractIsActive && !contractGoalReached && !contractWithdrawn;

  return (
    <section className="card">
      <div className="card-top">
        <div style={{ flex: 1, minWidth: 0, paddingRight: 12 }}>
          <h2 className="card-title">{title || "Crowdfunding Vault"}</h2>
          <span className="card-sub">
            {description ? description : "Verified Ethereum Sepolia Escrow • Smart Contract Vault"}
          </span>
        </div>

        {/* Clean Status Dot: Green if Live (goal not reached), Red if Goal Reached / Concluded */}
        <div
          className="status-indicator"
          title={
            isLive
              ? "Campaign is live and accepting contributions"
              : "Campaign goal reached or concluded"
          }
          aria-label={isLive ? "Live campaign" : "Goal reached or concluded"}
        >
          <span
            className={`status-dot ${isLive ? "running" : "goal-reached"}`}
            style={{
              background: isLive
                ? "var(--primary)"
                : "var(--destructive, #ef4444)",
            }}
          />
        </div>
      </div>

      {/* Metric 4-Cell Strip */}
      <div className="stat-strip">
        <div className="stat-cell">
          <span className="stat-lbl">Raised</span>
          <div className="stat-val">
            <span>{formatEth(contractRaised)}</span>
            <span className="stat-sub"> / {formatEth(contractGoal)} ETH</span>
          </div>
        </div>

        <div className="stat-cell">
          <span className="stat-lbl">Funded</span>
          <div className="stat-val" style={{ display: "inline-flex", alignItems: "center", gap: 6 }}>
            <Target size={16} style={{ color: "var(--primary)" }} />
            <span>{contractPercentage.toFixed(1)}%</span>
          </div>
        </div>

        <div className="stat-cell">
          <span className="stat-lbl">Time Remaining</span>
          <div className="stat-val" style={{ display: "inline-flex", alignItems: "center", gap: 6 }}>
            <TimeIcon size={16} style={{ color: "var(--muted-foreground)" }} />
            <span>{formatCountdown(contractTimeLeft)}</span>
          </div>
        </div>

        <div className="stat-cell">
          <span className="stat-lbl">Creator</span>
          <div className="stat-val" style={{ display: "inline-flex", alignItems: "center", gap: 6 }}>
            <Crown size={15} style={{ color: "var(--primary)" }} />
            <a
              href={`https://sepolia.etherscan.io/address/${contractOwner}`}
              target="_blank"
              rel="noreferrer"
              className="font-mono-addr"
              style={{
                fontSize: 13,
                color: "var(--foreground)",
                textDecoration: "none",
              }}
            >
              {contractOwner
                ? `${contractOwner.slice(0, 5)}…${contractOwner.slice(-4)}`
                : "—"}
            </a>
          </div>
        </div>
      </div>

      {/* Progress Bar */}
      <div className="bar">
        <div
          className="bar-fill"
          style={{ width: `${Math.min(100, contractPercentage)}%` }}
        />
      </div>

      {/* Action / Contribution Form */}
      {isRefundAvailable ? (
        <div
          className="refund-banner"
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
            flexWrap: "wrap",
          }}
        >
          <div style={{ minWidth: 200, flex: 1 }}>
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
            className="primary-btn refund-btn"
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

      {/* Inline Feedback fallback */}
      {txStatus && (
        <div
          className={`status-card ${
            txType === "success"
              ? "success"
              : txType === "error"
              ? "error"
              : "info"
          }`}
          style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginTop: 14 }}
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
  );
}
