"use client";

import { motion } from "framer-motion";
import {
  Card,
  CardHeader,
  CardBody,
  CardFooter,
  Progress,
  Chip,
  Button,
  Avatar,
  Skeleton,
} from "@heroui/react";
import {
  RocketLaunch,
  Sparkle,
  Clock,
  ArrowRight,
  CheckCircle,
} from "@phosphor-icons/react";
import { CampaignData, formatEth, formatCountdown } from "@/hooks/useCrowdChain";

interface CampaignCardProps {
  campaign: CampaignData;
  index: number;
  onFundClick: () => void;
}

export function CampaignCard({ campaign, index, onFundClick }: CampaignCardProps) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 16 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.35, delay: index * 0.08 }}
    >
      <Card
        isPressable
        className="bg-content1/80 backdrop-blur-md border border-divider hover:border-primary/50 transition-all duration-300 hover:-translate-y-1 rounded-2xl shadow-sm h-full flex flex-col justify-between overflow-hidden group"
        onPress={() => {
          if (campaign.isContractVault) {
            onFundClick();
          }
        }}
      >
        {/* Cover Header */}
        <CardHeader className="p-0 overflow-hidden relative">
          <div
            className={`w-full h-36 bg-gradient-to-tr ${campaign.coverGradient} flex items-center justify-center p-6 relative transition-transform duration-500 group-hover:scale-105`}
          >
            <div className="absolute inset-0 bg-black/25 backdrop-blur-[1px]" />
            <div className="relative text-white flex flex-col items-center gap-1.5 text-center">
              {campaign.isContractVault ? (
                <RocketLaunch size={32} weight="duotone" className="drop-shadow-md" />
              ) : (
                <Sparkle size={32} weight="duotone" className="drop-shadow-md" />
              )}
              <span className="font-extrabold text-sm tracking-wide drop-shadow-sm">
                {campaign.tagline}
              </span>
            </div>

            {/* Status Chip (Crisp Phosphor Icon, No Emojis) */}
            <div className="absolute top-3 right-3">
              <Chip
                size="sm"
                color={
                  campaign.goalReached
                    ? "success"
                    : campaign.isActive
                    ? "primary"
                    : "danger"
                }
                variant="solid"
                startContent={
                  campaign.goalReached ? (
                    <CheckCircle size={14} weight="fill" className="ml-1 text-white" />
                  ) : undefined
                }
                className="text-[10px] font-bold shadow-md"
              >
                {campaign.goalReached ? "Funded" : campaign.isActive ? "Active" : "Closed"}
              </Chip>
            </div>

            {/* Category Tag */}
            <div className="absolute bottom-3 left-3">
              <Chip
                size="sm"
                variant="flat"
                className="bg-black/40 text-white backdrop-blur-md text-[10px] font-medium border border-white/10"
              >
                {campaign.category}
              </Chip>
            </div>
          </div>
        </CardHeader>

        {/* Body Content */}
        <CardBody className="p-5 space-y-4">
          <div>
            <h3 className="font-bold text-base tracking-tight line-clamp-1 group-hover:text-primary transition-colors">
              {campaign.title}
            </h3>
            <p className="text-xs text-default-500 line-clamp-2 mt-1 leading-relaxed">
              {campaign.description}
            </p>
          </div>

          {/* Creator Address */}
          <div className="flex items-center justify-between text-xs pt-1 border-t border-divider">
            <span className="text-[11px] text-default-500">Creator:</span>
            <div className="flex items-center gap-1.5 font-mono text-[11px] text-default-600">
              <Avatar
                name={campaign.creator.slice(2, 4)}
                size="sm"
                className="w-4 h-4 text-[8px]"
              />
              <span>{campaign.creator.slice(0, 6)}…{campaign.creator.slice(-4)}</span>
            </div>
          </div>

          {/* Progress Bar & Numerical Metrics */}
          <div className="space-y-1.5">
            <div className="flex justify-between items-baseline text-xs">
              <div className="font-mono">
                <span className="font-extrabold text-foreground text-sm">
                  {formatEth(campaign.raised)}
                </span>{" "}
                <span className="text-default-500 text-[11px]">
                  / {formatEth(campaign.goal)} ETH
                </span>
              </div>
              <span className="font-bold font-mono text-primary text-xs">
                {campaign.percentage.toFixed(1)}%
              </span>
            </div>
            <Progress
              aria-label="Campaign Progress"
              value={Math.min(campaign.percentage, 100)}
              color={campaign.goalReached ? "success" : "primary"}
              className="h-2 rounded-full"
            />
          </div>
        </CardBody>

        {/* Footer */}
        <CardFooter className="px-5 py-3.5 bg-content2/30 border-t border-divider flex items-center justify-between">
          <div className="flex items-center gap-1.5 text-xs text-default-500 font-mono">
            <Clock size={14} weight="duotone" className="text-primary" />
            <span>{formatCountdown(campaign.timeLeft)}</span>
          </div>

          <Button
            color="primary"
            size="sm"
            variant={campaign.isContractVault ? "solid" : "flat"}
            onPress={() => {
              if (campaign.isContractVault) {
                onFundClick();
              } else {
                alert(
                  "This simulated project demonstrates multi-campaign UI. To fund the live on-chain smart contract, select 'CrowdChain Protocol Vault #001'."
                );
              }
            }}
            endContent={<ArrowRight size={14} weight="bold" />}
            className="font-bold text-xs rounded-xl h-8 px-3.5 transition-transform hover:scale-105 active:scale-95"
          >
            {campaign.isContractVault ? "Fund Vault" : "Learn More"}
          </Button>
        </CardFooter>
      </Card>
    </motion.div>
  );
}

export function CampaignCardSkeleton() {
  return (
    <Card className="p-4 space-y-4 border border-divider rounded-2xl bg-content1/70 backdrop-blur-md">
      <Skeleton className="rounded-xl h-36 w-full" />
      <Skeleton className="rounded-lg h-5 w-3/4" />
      <Skeleton className="rounded-lg h-4 w-full" />
      <div className="space-y-1">
        <Skeleton className="rounded-lg h-3 w-1/2" />
        <Skeleton className="rounded-full h-2 w-full" />
      </div>
      <Skeleton className="rounded-xl h-9 w-full" />
    </Card>
  );
}
