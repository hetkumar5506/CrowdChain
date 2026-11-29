"use client";

import React, { useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Add, X } from "reicon-react";

interface CreateCampaignModalProps {
  isOpen: boolean;
  onClose: () => void;
  onCreate: (title: string, description: string, goalEth: string, durationDays: number) => Promise<void>;
  txLoading: boolean;
}

export function CreateCampaignModal({
  isOpen,
  onClose,
  onCreate,
  txLoading,
}: CreateCampaignModalProps) {
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [goal, setGoal] = useState("0.05");
  const [durationDays, setDurationDays] = useState(30);

  if (!isOpen) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim() || !goal) return;
    await onCreate(title.trim(), description.trim(), goal, durationDays);
    onClose();
  };

  return (
    <AnimatePresence>
      <div
        style={{
          position: "fixed",
          inset: 0,
          zIndex: 100,
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          padding: 16,
          backgroundColor: "oklch(0 0 0 / 60%)",
          backdropFilter: "blur(6px)",
        }}
        onClick={onClose}
      >
        <motion.div
          initial={{ opacity: 0, scale: 0.95, y: 10 }}
          animate={{ opacity: 1, scale: 1, y: 0 }}
          exit={{ opacity: 0, scale: 0.95, y: 10 }}
          transition={{ duration: 0.15 }}
          onClick={(e) => e.stopPropagation()}
          className="card"
          style={{
            maxWidth: 480,
            width: "100%",
            maxHeight: "90vh",
            overflowY: "auto",
            padding: "20px 20px 24px",
            boxShadow: "0 20px 25px -5px oklch(0 0 0 / 30%)",
          }}
        >
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 18 }}>
            <div>
              <h3 style={{ fontSize: 16, fontWeight: 700, margin: 0, color: "var(--foreground)" }}>
                Launch Crowdfunding Campaign
              </h3>
              <p style={{ fontSize: 12, color: "var(--muted-foreground)", margin: "4px 0 0" }}>
                Deploys an autonomous escrow vault on Sepolia via factory protocol.
              </p>
            </div>
            <button
              type="button"
              onClick={onClose}
              className="toast-close-btn"
              style={{ width: 28, height: 28 }}
            >
              <X size={15} />
            </button>
          </div>

          <form onSubmit={handleSubmit} style={{ display: "flex", flexDirection: "column", gap: 14 }}>
            <div>
              <label style={{ display: "block", fontSize: 12, fontWeight: 600, color: "var(--foreground)", marginBottom: 6 }}>
                Campaign Title
              </label>
              <input
                type="text"
                required
                placeholder="e.g. Clean Energy Microgrid"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                className="text-input"
                style={{ height: 38, padding: "0 12px" }}
              />
            </div>

            <div>
              <label style={{ display: "block", fontSize: 12, fontWeight: 600, color: "var(--foreground)", marginBottom: 6 }}>
                Description
              </label>
              <textarea
                rows={3}
                placeholder="Brief summary of your campaign mission and deliverable..."
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                className="text-input"
                style={{
                  height: "auto",
                  padding: "10px 12px",
                  resize: "vertical",
                  fontFamily: "var(--body)",
                  lineHeight: 1.5,
                }}
              />
            </div>

            <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 12 }}>
              <div>
                <label style={{ display: "block", fontSize: 12, fontWeight: 600, color: "var(--foreground)", marginBottom: 6 }}>
                  Funding Goal (ETH)
                </label>
                <div className="input-container">
                  <input
                    type="number"
                    step="0.005"
                    min="0.001"
                    required
                    placeholder="0.05"
                    value={goal}
                    onChange={(e) => setGoal(e.target.value)}
                    className="text-input"
                    style={{ height: 38 }}
                  />
                  <span className="input-badge" style={{ fontSize: 10 }}>ETH</span>
                </div>
              </div>

              <div>
                <label style={{ display: "block", fontSize: 12, fontWeight: 600, color: "var(--foreground)", marginBottom: 6 }}>
                  Duration (Days)
                </label>
                <input
                  type="number"
                  min="1"
                  max="365"
                  required
                  value={durationDays}
                  onChange={(e) => setDurationDays(parseInt(e.target.value) || 30)}
                  className="text-input"
                  style={{ height: 38, padding: "0 12px" }}
                />
              </div>
            </div>

            <div style={{ display: "flex", justifyContent: "flex-end", gap: 10, marginTop: 10 }}>
              <button
                type="button"
                onClick={onClose}
                className="preset-chip"
                style={{ padding: "8px 16px", fontSize: 12 }}
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={txLoading}
                className="primary-btn"
                style={{ height: 38, padding: "0 18px", fontSize: 12 }}
              >
                <Add size={14} />
                <span>{txLoading ? "Deploying..." : "Launch Campaign"}</span>
              </button>
            </div>
          </form>
        </motion.div>
      </div>
    </AnimatePresence>
  );
}
