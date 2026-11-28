"use client";

import { motion } from "framer-motion";
import { Button } from "@heroui/react";
import { Crown, HandCoins } from "@phosphor-icons/react";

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
    <motion.div
      initial={{ opacity: 0, y: 15 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.3 }}
      className="mt-8 p-5 rounded-2xl bg-warning-500/10 border border-warning-500/30 flex items-center justify-between flex-wrap gap-4 backdrop-blur-md"
    >
      <div className="flex items-center gap-3.5">
        <div className="p-3 rounded-2xl bg-warning-500/20 text-warning border border-warning-500/30 shadow-xs">
          <Crown size={24} weight="duotone" />
        </div>
        <div>
          <h4 className="font-bold text-sm text-foreground flex items-center gap-2">
            Vault Owner Control Room
          </h4>
          <p className="text-xs text-default-500 mt-0.5">
            You deployed this contract. You can withdraw the raised vault funds once the target or
            deadline is satisfied.
          </p>
        </div>
      </div>

      <Button
        color="warning"
        variant="solid"
        onPress={onWithdraw}
        isLoading={txLoading}
        isDisabled={txLoading || !canWithdraw}
        startContent={!txLoading && <HandCoins size={18} weight="duotone" />}
        className="font-bold text-xs px-5 h-10 rounded-xl text-black shadow-md shadow-warning-500/20 transition-transform active:scale-95"
      >
        Withdraw Funds to Owner Wallet
      </Button>
    </motion.div>
  );
}
