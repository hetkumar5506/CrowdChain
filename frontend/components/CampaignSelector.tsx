"use client";

import React from "react";
import { Add } from "reicon-react";
import { CampaignSummary } from "@/hooks/useCrowdChain";

interface CampaignSelectorProps {
  campaigns: CampaignSummary[];
  activeAddress?: string;
  onOpenDrawer: () => void;
  onOpenCreateModal: () => void;
  loading?: boolean;
}

/**
 * @notice Clean, compact trigger bar for crowdfunding campaigns.
 * Uses a minimal "CAMPAIGNS (N)" capsule button to open the slide-over drawer,
 * keeping the bar perfectly aligned and responsive across all viewports.
 */
export function CampaignSelector({
  campaigns,
  onOpenDrawer,
  onOpenCreateModal,
}: CampaignSelectorProps) {
  return (
    <div className="campaign-bar">
      <div className="campaign-bar-left">
        {/* Minimal Clean Capsule Button */}
        <button
          type="button"
          onClick={onOpenDrawer}
          className="campaign-capsule-btn"
          title="Click to view and switch campaigns"
          aria-label="Open campaigns drawer"
        >
          <span className="campaign-capsule-dot" />
          <span className="campaign-capsule-label">CAMPAIGNS ({campaigns.length})</span>
          <svg
            width="12"
            height="12"
            viewBox="0 0 16 16"
            fill="currentColor"
            style={{ opacity: 0.7, flexShrink: 0 }}
            aria-hidden="true"
          >
            <path d="M4.646 6.646a.5.5 0 0 1 .708 0L8 9.293l2.646-2.647a.5.5 0 0 1 .708.708l-3 3a.5.5 0 0 1-.708 0l-3-3a.5.5 0 0 1 0-.708z" />
          </svg>
        </button>
      </div>

      <button
        type="button"
        onClick={onOpenCreateModal}
        className="primary-btn campaign-create-btn"
        aria-label="Create new campaign"
      >
        <Add size={13} />
        <span>New Campaign</span>
      </button>
    </div>
  );
}
