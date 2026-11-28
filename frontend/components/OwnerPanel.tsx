"use client";

import React from "react";
import { motion } from "framer-motion";
import { MoneyWithdraw } from "reicon-react";

interface OwnerPanelProps {
  isOwner: boolean;
  txLoading: boolean;
  contractGoalReached: boolean;
  contractWithdrawn: boolean;
  handleWithdraw: () => void;
}

export function OwnerPanel({
  isOwner,
  txLoading,
  contractGoalReached,
  contractWithdrawn,
  handleWithdraw,
}: OwnerPanelProps) {
  if (!isOwner) return null;

  return (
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
  );
}
