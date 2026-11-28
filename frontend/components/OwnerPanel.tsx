"use client";

import { MoneyWithdraw } from "reicon-react";

interface OwnerPanelProps {
  isOwner: boolean;
  txLoading: boolean;
  contractGoalReached: boolean;
  contractIsActive: boolean;
  onWithdraw: () => void;
}

export function OwnerPanel({
  isOwner,
  txLoading,
  contractGoalReached,
  contractIsActive,
  onWithdraw,
}: OwnerPanelProps) {
  if (!isOwner) return null;

  const canWithdraw = contractGoalReached || !contractIsActive;

  return (
    <div className="p-4 rounded-xl border border-zinc-200 dark:border-zinc-800/80 bg-white dark:bg-[#111113] flex items-center justify-between gap-4">
      <div>
        <h3 className="text-sm font-semibold tracking-tight text-zinc-900 dark:text-zinc-100">
          Owner Actions
        </h3>
        <p className="text-xs text-zinc-500 dark:text-zinc-400 mt-0.5">
          Withdraw vault balance to creator wallet once target or deadline is met.
        </p>
      </div>

      <button
        type="button"
        onClick={onWithdraw}
        disabled={txLoading || !canWithdraw}
        className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium rounded-lg bg-zinc-100 dark:bg-zinc-800 text-zinc-900 dark:text-zinc-100 hover:bg-zinc-200 dark:hover:bg-zinc-700/80 disabled:opacity-50 disabled:cursor-not-allowed transition-colors shrink-0"
      >
        <MoneyWithdraw size={15} />
        <span>{txLoading ? "Processing..." : "Withdraw Funds"}</span>
      </button>
    </div>
  );
}
