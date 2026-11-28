"use client";

import { Card, CardBody, Button } from "@heroui/react";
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
    <Card className="border border-default-200/60 dark:border-default-100/50 shadow-none bg-content1 rounded-xl">
      <CardBody className="p-4 flex flex-row items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <div className="p-2 rounded-lg bg-warning-500/10 text-warning">
            <Crown size={18} weight="regular" />
          </div>
          <div>
            <h4 className="text-sm font-semibold tracking-tight text-foreground">
              Owner Actions
            </h4>
            <p className="text-xs text-default-400">
              Withdraw vault funds to your wallet once target or duration is met.
            </p>
          </div>
        </div>

        <Button
          size="sm"
          variant="flat"
          color="warning"
          onPress={onWithdraw}
          isLoading={txLoading}
          isDisabled={txLoading || !canWithdraw}
          startContent={!txLoading && <HandCoins size={16} weight="regular" />}
          className="font-medium text-xs h-8 px-3.5 rounded-lg"
        >
          Withdraw
        </Button>
      </CardBody>
    </Card>
  );
}
