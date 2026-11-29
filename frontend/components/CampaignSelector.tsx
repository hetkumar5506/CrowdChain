"use client";

import React from "react";
import { Add } from "reicon-react";
import { CampaignSummary, formatEth } from "@/hooks/useCrowdChain";

interface CampaignSelectorProps {
  campaigns: CampaignSummary[];
  activeAddress: string;
  onOpenDrawer: () => void;
  onOpenCreateModal: () => void;
  loading?: boolean;
}

/**
 * @notice Compact trigger bar displaying active campaign title and a button to open
 * the full slide-over Campaign Drawer. Saves horizontal viewport space while supporting
 * dozens of live or completed campaigns.
 */
export function CampaignSelector({
  campaigns,
  activeAddress,
  onOpenDrawer,
  onOpenCreateModal,
}: CampaignSelectorProps) {
  const activeCampaign = campaigns.find(
    (c) => c.campaignAddress.toLowerCase() === activeAddress.toLowerCase()
  );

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
      <div style={{ display: "flex", alignItems: "center", gap: 10, flexWrap: "wrap" }}>
        {/* Clickable Drawer Trigger Pill */}
        <button
          type="button"
          onClick={onOpenDrawer}
          className="preset-chip"
          style={{
            display: "inline-flex",
            alignItems: "center",
            gap: 8,
            padding: "5px 12px",
            fontSize: 12,
            fontWeight: 600,
            cursor: "pointer",
            background: "var(--card-subtle, oklch(var(--card-lch) / 50%))",
            border: "1px solid var(--border)",
            borderRadius: "var(--radius)",
            transition: "all 0.15s ease",
          }}
          title="Click to browse all campaigns"
        >
          <span
            style={{
              fontSize: 11,
              fontWeight: 700,
              color: "var(--muted-foreground)",
              textTransform: "uppercase",
              letterSpacing: "0.05em",
            }}
          >
            Campaigns ({campaigns.length})
          </span>

          <span
            style={{
              width: 1,
              height: 12,
              background: "var(--border)",
              display: "inline-block",
            }}
          />

          <span
            style={{
              color: "var(--primary)",
              maxWidth: 220,
              whiteSpace: "nowrap",
              overflow: "hidden",
              textOverflow: "ellipsis",
            }}
          >
            {activeCampaign ? activeCampaign.title : "Select Campaign"}
          </span>

          {activeCampaign && (
            <span style={{ opacity: 0.7, fontSize: 10 }}>
              ({formatEth(activeCampaign.goal)} ETH)
            </span>
          )}

          <svg
            width="12"
            height="12"
            viewBox="0 0 16 16"
            fill="currentColor"
            style={{ opacity: 0.6, marginLeft: 2 }}
          >
            <path d="M4.646 6.646a.5.5 0 0 1 .708 0L8 9.293l2.646-2.647a.5.5 0 0 1 .708.708l-3 3a.5.5 0 0 1-.708 0l-3-3a.5.5 0 0 1 0-.708z" />
          </svg>
        </button>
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
