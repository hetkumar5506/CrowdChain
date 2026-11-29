"use client";

import React from "react";
import { Add } from "reicon-react";
import { CampaignSummary, formatEth } from "@/hooks/useCrowdChain";

interface CampaignSelectorProps {
  campaigns: CampaignSummary[];
  activeAddress: string;
  onSelect: (addr: string) => void;
  onOpenCreateModal: () => void;
  loading: boolean;
}

// --- CampaignSelector Component ---
// Switcher bar listing deployed campaigns from the Factory contract, with a trigger
// to open the campaign creation modal.
export function CampaignSelector({
  campaigns,
  activeAddress,
  onSelect,
  onOpenCreateModal,
}: Omit<CampaignSelectorProps, "loading">) {
  return (
    <div
      style={{
        display: "flex",
        alignItems: "center",
        justifyContent: "space-between",
        gap: 12,
        marginBottom: 16,
        flexWrap: "wrap",
      }}
    >
      <div style={{ display: "flex", alignItems: "center", gap: 8, flexWrap: "wrap" }}>
        <span style={{ fontSize: 11, fontWeight: 700, color: "var(--muted-foreground)", textTransform: "uppercase", letterSpacing: "0.05em" }}>
          Campaigns ({campaigns.length}):
        </span>

        {campaigns.map((c) => {
          const isSelected = c.campaignAddress.toLowerCase() === activeAddress.toLowerCase();
          return (
            <button
              key={c.campaignAddress}
              type="button"
              onClick={() => onSelect(c.campaignAddress)}
              className={`preset-chip ${isSelected ? "active" : ""}`}
              style={{
                display: "inline-flex",
                alignItems: "center",
                gap: 6,
                padding: "4px 10px",
                fontSize: 12,
              }}
            >
              <span>{c.title}</span>
              <span style={{ opacity: 0.7, fontSize: 10 }}>({formatEth(c.goal)} ETH)</span>
            </button>
          );
        })}
      </div>

      <button
        type="button"
        onClick={onOpenCreateModal}
        className="primary-btn"
        style={{
          height: 30,
          padding: "0 12px",
          fontSize: 11,
          borderRadius: "var(--radius)",
          flexShrink: 0,
        }}
      >
        <Add size={13} />
        <span>New Campaign</span>
      </button>
    </div>
  );
}
