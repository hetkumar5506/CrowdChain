"use client";

import { useState } from "react";
import {
  Modal,
  ModalContent,
  ModalHeader,
  ModalBody,
  ModalFooter,
  Button,
  Input,
  Textarea,
  Chip,
} from "@heroui/react";
import { Coins, RocketLaunch, Plus, PaperPlaneTilt } from "@phosphor-icons/react";

interface ModalsProps {
  isDonateOpen: boolean;
  onDonateOpenChange: () => void;
  isCreateOpen: boolean;
  onCreateOpenChange: () => void;
  contractGoal: string;
  contractRaised: string;
  txLoading: boolean;
  onContribute: (amount: string) => Promise<void>;
}

export function Modals({
  isDonateOpen,
  onDonateOpenChange,
  isCreateOpen,
  onCreateOpenChange,
  contractGoal,
  contractRaised,
  txLoading,
  onContribute,
}: ModalsProps) {
  // Donate modal state
  const [donateAmount, setDonateAmount] = useState("0.01");

  // Create modal state
  const [newTitle, setNewTitle] = useState("");
  const [newGoal, setNewGoal] = useState("0.05");
  const [newDays, setNewDays] = useState("30");
  const [newDescription, setNewDescription] = useState("");
  const [createNotice, setCreateNotice] = useState<string | null>(null);

  return (
    <>
      {/* 1. DONATE / CONTRIBUTE MODAL */}
      <Modal
        isOpen={isDonateOpen}
        onOpenChange={onDonateOpenChange}
        placement="center"
        backdrop="blur"
        classNames={{
          base: "bg-content1/95 backdrop-blur-xl border border-divider rounded-2xl shadow-2xl max-w-md",
          header: "border-b border-divider pb-3",
          footer: "border-t border-divider pt-3",
        }}
      >
        <ModalContent>
          {(onClose) => (
            <>
              <ModalHeader className="flex flex-col gap-1">
                <div className="flex items-center gap-2">
                  <div className="p-2 rounded-xl bg-primary/10 text-primary border border-primary/20">
                    <Coins size={20} weight="duotone" />
                  </div>
                  <div>
                    <span className="text-base font-bold text-foreground">Contribute to Protocol Vault</span>
                    <p className="text-xs text-default-500 font-normal">
                      Funds transfer directly to the verified on-chain Sepolia contract.
                    </p>
                  </div>
                </div>
              </ModalHeader>

              <ModalBody className="py-4 space-y-4">
                <div className="space-y-1.5">
                  <label className="text-xs font-semibold text-default-700" htmlFor="donate-amt">
                    Contribution Amount
                  </label>
                  <Input
                    id="donate-amt"
                    type="number"
                    step="0.001"
                    min="0.001"
                    placeholder="0.01"
                    value={donateAmount}
                    onValueChange={setDonateAmount}
                    variant="bordered"
                    endContent={<span className="text-xs font-mono font-bold text-default-400">ETH</span>}
                    className="font-mono text-sm"
                  />
                </div>

                {/* Preset Chips */}
                <div className="flex items-center gap-2 flex-wrap">
                  <span className="text-[11px] text-default-500">Quick Select:</span>
                  {[0.005, 0.01, 0.015, 0.03].map((amt) => (
                    <Chip
                      key={amt}
                      size="sm"
                      variant="flat"
                      color="primary"
                      className="cursor-pointer font-mono text-[10px] hover:scale-105 transition-transform"
                      onClick={() => setDonateAmount(amt.toString())}
                    >
                      {amt} ETH
                    </Chip>
                  ))}
                </div>

                {/* Vault Progress Pill */}
                <div className="p-3 bg-content2/70 border border-divider rounded-xl space-y-1.5 text-xs">
                  <div className="flex justify-between text-default-500">
                    <span>Target Vault Goal:</span>
                    <span className="font-mono font-bold text-foreground">{contractGoal} ETH</span>
                  </div>
                  <div className="flex justify-between text-default-500">
                    <span>Current Pool Balance:</span>
                    <span className="font-mono font-bold text-primary">{contractRaised} ETH</span>
                  </div>
                </div>
              </ModalBody>

              <ModalFooter className="flex justify-between items-center">
                <Button variant="flat" size="sm" onPress={onClose} className="rounded-xl text-xs font-semibold">
                  Cancel
                </Button>
                <Button
                  color="primary"
                  size="sm"
                  variant="shadow"
                  isLoading={txLoading}
                  onPress={() => {
                    onClose();
                    onContribute(donateAmount);
                  }}
                  startContent={!txLoading && <PaperPlaneTilt size={16} weight="duotone" />}
                  className="rounded-xl text-xs font-bold px-5 bg-gradient-to-r from-primary to-cyan-500 text-white"
                >
                  Confirm & Transfer ETH
                </Button>
              </ModalFooter>
            </>
          )}
        </ModalContent>
      </Modal>

      {/* 2. CREATE CAMPAIGN MODAL */}
      <Modal
        isOpen={isCreateOpen}
        onOpenChange={onCreateOpenChange}
        placement="center"
        backdrop="blur"
        classNames={{
          base: "bg-content1/95 backdrop-blur-xl border border-divider rounded-2xl shadow-2xl max-w-lg",
          header: "border-b border-divider pb-3",
          footer: "border-t border-divider pt-3",
        }}
      >
        <ModalContent>
          {(onClose) => (
            <>
              <ModalHeader className="flex flex-col gap-1">
                <div className="flex items-center gap-2">
                  <div className="p-2 rounded-xl bg-primary/10 text-primary border border-primary/20">
                    <RocketLaunch size={20} weight="duotone" />
                  </div>
                  <div>
                    <span className="text-base font-bold text-foreground">Launch a Web3 Campaign</span>
                    <p className="text-xs text-default-500 font-normal">
                      Initiate a decentralized crowdfunding pool on Ethereum Sepolia.
                    </p>
                  </div>
                </div>
              </ModalHeader>

              <ModalBody className="py-4 space-y-3.5">
                <Input
                  label="Campaign Title"
                  placeholder="e.g. Open-Source zkEVM Explorer"
                  value={newTitle}
                  onValueChange={setNewTitle}
                  variant="bordered"
                  size="sm"
                />

                <div className="grid grid-cols-2 gap-3">
                  <Input
                    label="Funding Target"
                    placeholder="0.05"
                    type="number"
                    step="0.01"
                    value={newGoal}
                    onValueChange={setNewGoal}
                    variant="bordered"
                    size="sm"
                    endContent={<span className="text-xs font-mono text-default-400">ETH</span>}
                  />
                  <Input
                    label="Duration (Days)"
                    placeholder="30"
                    type="number"
                    value={newDays}
                    onValueChange={setNewDays}
                    variant="bordered"
                    size="sm"
                  />
                </div>

                <Textarea
                  label="Campaign Description"
                  placeholder="Describe project roadmap, deliverables, and team background..."
                  value={newDescription}
                  onValueChange={setNewDescription}
                  variant="bordered"
                  minRows={3}
                  size="sm"
                />

                {createNotice && (
                  <div className="p-3 bg-primary-500/10 border border-primary-500/30 rounded-xl text-[11px] text-primary-600 dark:text-primary-300">
                    {createNotice}
                  </div>
                )}
              </ModalBody>

              <ModalFooter className="flex justify-between items-center">
                <Button variant="flat" size="sm" onPress={onClose} className="rounded-xl text-xs font-semibold">
                  Close
                </Button>
                <Button
                  color="primary"
                  size="sm"
                  variant="shadow"
                  onPress={() => {
                    setCreateNotice(
                      `Campaign "${newTitle || "New Campaign"}" drafted! In v1, the active protocol vault (${contractGoal} ETH) is live on Sepolia. Multi-pool Factory contracts can deploy isolated instances.`
                    );
                  }}
                  startContent={<Plus size={16} weight="bold" />}
                  className="rounded-xl text-xs font-bold px-5 bg-gradient-to-r from-primary to-cyan-500 text-white"
                >
                  Deploy Campaign Pool
                </Button>
              </ModalFooter>
            </>
          )}
        </ModalContent>
      </Modal>
    </>
  );
}
