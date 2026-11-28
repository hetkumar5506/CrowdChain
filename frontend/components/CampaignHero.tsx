"use client";

import { motion } from "framer-motion";
import { Button, Chip } from "@heroui/react";
import { Sparkle, Plus, Compass } from "@phosphor-icons/react";

interface CampaignHeroProps {
  onOpenCreate: () => void;
  onExploreClick: () => void;
}

export function CampaignHero({ onOpenCreate, onExploreClick }: CampaignHeroProps) {
  return (
    <section className="relative pt-16 pb-10 px-4 text-center max-w-4xl mx-auto space-y-6">
      {/* Decorative aura glow */}
      <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[500px] h-[300px] bg-gradient-to-r from-primary/20 via-indigo-500/15 to-cyan-400/20 rounded-full blur-[100px] pointer-events-none -z-10" />

      {/* Pill Badge */}
      <motion.div
        initial={{ opacity: 0, y: 12 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.4 }}
        className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-content1/80 border border-divider text-xs text-default-600 shadow-sm backdrop-blur-md"
      >
        <Sparkle size={15} weight="fill" className="text-primary" />
        <span className="font-medium">Autonomous Smart Contract Crowdfunding</span>
        <Chip size="sm" color="success" variant="flat" className="h-4 text-[9px] font-bold px-1.5">
          NON-CUSTODIAL
        </Chip>
      </motion.div>

      {/* Hero Headline */}
      <motion.h1
        initial={{ opacity: 0, y: 16 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.5, delay: 0.1 }}
        className="text-4xl sm:text-6xl font-extrabold tracking-tight leading-[1.15]"
      >
        Fund the Future of Web3 on{" "}
        <span className="bg-gradient-to-r from-primary via-indigo-400 to-cyan-400 bg-clip-text text-transparent">
          Ethereum Sepolia
        </span>
      </motion.h1>

      {/* Subtitle */}
      <motion.p
        initial={{ opacity: 0, y: 16 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.5, delay: 0.2 }}
        className="text-base sm:text-lg text-default-500 max-w-2xl mx-auto leading-relaxed"
      >
        Direct, trustless capital formation powered by verified smart contracts. Contributions
        lock securely in the on-chain vault with ReentrancyGuard and zero platform commission.
      </motion.p>

      {/* Action Buttons */}
      <motion.div
        initial={{ opacity: 0, y: 16 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.5, delay: 0.3 }}
        className="flex items-center justify-center gap-3 pt-3 flex-wrap"
      >
        <Button
          color="primary"
          size="lg"
          variant="shadow"
          onPress={onOpenCreate}
          startContent={<Plus size={18} weight="bold" />}
          className="font-bold text-sm px-6 h-12 rounded-2xl shadow-xl shadow-primary/25 bg-gradient-to-r from-primary to-cyan-500 text-white transition-transform hover:scale-[1.02] active:scale-95"
        >
          Launch a Campaign
        </Button>
        <Button
          variant="flat"
          size="lg"
          onPress={onExploreClick}
          startContent={<Compass size={18} weight="duotone" />}
          className="text-sm font-semibold rounded-2xl h-12 px-6 bg-content2/80 hover:bg-content2 border border-divider backdrop-blur-md transition-transform hover:scale-[1.02] active:scale-95"
        >
          Explore Projects
        </Button>
      </motion.div>
    </section>
  );
}
