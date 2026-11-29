"use client";

import React, { useEffect } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { X, Add, Target, AlarmCheck } from "reicon-react";
import { CampaignSummary, formatEth } from "@/hooks/useCrowdChain";

interface CampaignDrawerProps {
  isOpen: boolean;
  onClose: () => void;
  campaigns: CampaignSummary[];
  activeAddress: string;
  onSelect: (addr: string) => void;
  onOpenCreateModal: () => void;
}

/**
 * @notice Side drawer for browsing and switching between crowdfunding campaigns.
 * Fully responsive slide-over sheet styled with semantic design tokens,
 * full-width on mobile and comfortable 420px max-width on tablets/desktops.
 */
export function CampaignDrawer({
  isOpen,
  onClose,
  campaigns,
  activeAddress,
  onSelect,
  onOpenCreateModal,
}: CampaignDrawerProps) {
  // Close drawer on Escape key
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape" && isOpen) {
        onClose();
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [isOpen, onClose]);

  // Prevent background scroll when drawer is open
  useEffect(() => {
    if (isOpen) {
      document.body.style.overflow = "hidden";
    } else {
      document.body.style.overflow = "";
    }
    return () => {
      document.body.style.overflow = "";
    };
  }, [isOpen]);

  return (
    <AnimatePresence>
      {isOpen && (
        <div style={{ position: "fixed", inset: 0, zIndex: 90 }}>
          {/* Backdrop */}
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.2 }}
            onClick={onClose}
            style={{
              position: "absolute",
              inset: 0,
              backgroundColor: "oklch(0 0 0 / 65%)",
              backdropFilter: "blur(6px)",
              WebkitBackdropFilter: "blur(6px)",
            }}
          />

          {/* Right Slide-over Sheet */}
          <motion.aside
            initial={{ x: "100%" }}
            animate={{ x: 0 }}
            exit={{ x: "100%" }}
            transition={{ type: "spring", stiffness: 380, damping: 36 }}
            className="campaign-drawer-aside"
          >
            {/* Header */}
            <div className="campaign-drawer-header">
              <div>
                <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
                  <h3
                    style={{
                      fontFamily: "var(--font-display), var(--body)",
                      fontSize: 16,
                      fontWeight: 700,
                      margin: 0,
                      color: "var(--foreground)",
                    }}
                  >
                    Campaign Vaults
                  </h3>
                  <span
                    style={{
                      fontSize: 11,
                      fontWeight: 700,
                      padding: "2px 8px",
                      borderRadius: 12,
                      background: "oklch(var(--primary-lch) / 15%)",
                      color: "var(--primary)",
                    }}
                  >
                    {campaigns.length}
                  </span>
                </div>
                <p
                  style={{
                    fontSize: 12,
                    color: "var(--muted-foreground)",
                    margin: "4px 0 0",
                  }}
                >
                  Select a live or historic campaign to inspect or pledge
                </p>
              </div>

              <button
                type="button"
                onClick={onClose}
                className="toast-close-btn"
                style={{ width: 34, height: 34 }}
                aria-label="Close drawer"
              >
                <X size={18} />
              </button>
            </div>

            {/* Campaign List */}
            <div className="campaign-drawer-body">
              {campaigns.length === 0 ? (
                <div
                  style={{
                    padding: "48px 16px",
                    textAlign: "center",
                    color: "var(--muted-foreground)",
                    fontSize: 13,
                  }}
                >
                  No campaigns deployed yet.
                </div>
              ) : (
                campaigns.map((c) => {
                  const isSelected =
                    c.campaignAddress.toLowerCase() === activeAddress.toLowerCase();

                  return (
                    <div
                      key={c.campaignAddress}
                      onClick={() => {
                        onSelect(c.campaignAddress);
                        onClose();
                      }}
                      className={`campaign-drawer-item ${isSelected ? "selected" : ""}`}
                    >
                      <div
                        style={{
                          display: "flex",
                          alignItems: "center",
                          justifyContent: "space-between",
                          gap: 8,
                          marginBottom: 6,
                        }}
                      >
                        <span
                          style={{
                            fontSize: 13,
                            fontWeight: 600,
                            color: isSelected
                              ? "var(--primary)"
                              : "var(--foreground)",
                          }}
                        >
                          {c.title}
                        </span>
                        {isSelected && (
                          <span
                            style={{
                              fontSize: 10,
                              fontWeight: 700,
                              textTransform: "uppercase",
                              padding: "2px 6px",
                              borderRadius: 4,
                              background: "var(--primary)",
                              color: "var(--primary-foreground)",
                              flexShrink: 0,
                            }}
                          >
                            Active
                          </span>
                        )}
                      </div>

                      {c.description && (
                        <p
                          style={{
                            fontSize: 12,
                            color: "var(--muted-foreground)",
                            margin: "0 0 10px 0",
                            lineHeight: 1.45,
                            overflow: "hidden",
                            display: "-webkit-box",
                            WebkitLineClamp: 2,
                            WebkitBoxOrient: "vertical",
                          }}
                        >
                          {c.description}
                        </p>
                      )}

                      <div
                        style={{
                          display: "flex",
                          alignItems: "center",
                          justifyContent: "space-between",
                          fontSize: 11,
                          color: "var(--muted-foreground)",
                          paddingTop: 8,
                          borderTop: "1px solid oklch(var(--border-lch) / 50%)",
                        }}
                      >
                        <span style={{ display: "inline-flex", alignItems: "center", gap: 4 }}>
                          <Target size={12} style={{ color: "var(--primary)" }} />
                          <span>Goal: <strong style={{ color: "var(--foreground)" }}>{formatEth(c.goal)} ETH</strong></span>
                        </span>

                        <span style={{ display: "inline-flex", alignItems: "center", gap: 4 }}>
                          <AlarmCheck size={12} />
                          <span>{c.durationDays} Days</span>
                        </span>
                      </div>
                    </div>
                  );
                })
              )}
            </div>

            {/* Footer Action */}
            <div className="campaign-drawer-footer">
              <button
                type="button"
                onClick={() => {
                  onClose();
                  onOpenCreateModal();
                }}
                className="primary-btn"
                style={{
                  width: "100%",
                  height: 42,
                  fontSize: 13,
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                  gap: 8,
                }}
              >
                <Add size={15} />
                <span>Launch New Campaign Vault</span>
              </button>
            </div>
          </motion.aside>
        </div>
      )}
    </AnimatePresence>
  );
}
