"use client";

import React from "react";
import { Link, CheckCircle, MoneyWithdraw, AlarmCheck } from "reicon-react";
import { ActivityEvent, formatEth } from "@/hooks/useCrowdChain";

interface ActivityFeedProps {
  events: ActivityEvent[];
  loading: boolean;
  campaignAddress: string;
}

// --- ActivityFeed Component ---
// Live event feed querying on-chain logs (contributions, withdrawals, refunds)
// directly from Sepolia with clickable block explorer transaction links.
export function ActivityFeed({ events, loading, campaignAddress }: ActivityFeedProps) {
  return (
    <section className="card" style={{ marginTop: 24, padding: "20px 24px" }}>
      <div className="activity-feed-header" style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", gap: 12, marginBottom: 14, flexWrap: "wrap" }}>
        <div>
          <h3
            style={{
              fontFamily: "var(--font-display), var(--body)",
              fontSize: 15,
              fontWeight: 600,
              margin: 0,
              color: "var(--foreground)",
            }}
          >
            Live On-Chain Activity Feed
          </h3>
          <p style={{ fontSize: 12, color: "var(--muted-foreground)", margin: "3px 0 0" }}>
            Real-time verified smart contract events indexed directly from Sepolia mempools.
          </p>
        </div>

        {campaignAddress && (
          <a
            href={`https://sepolia.etherscan.io/address/${campaignAddress}#events`}
            target="_blank"
            rel="noreferrer"
            style={{
              fontSize: 11,
              fontWeight: 600,
              color: "var(--primary)",
              textDecoration: "underline",
              display: "inline-flex",
              alignItems: "center",
              gap: 4,
              flexShrink: 0,
            }}
          >
            <span>All Contract Events</span>
            <Link size={11} />
          </a>
        )}
      </div>

      {loading && events.length === 0 ? (
        <div style={{ padding: "16px 0", textAlign: "center", fontSize: 12, color: "var(--muted-foreground)" }}>
          Streaming on-chain events...
        </div>
      ) : events.length === 0 ? (
        <div
          style={{
            padding: "20px",
            textAlign: "center",
            fontSize: 12,
            color: "var(--muted-foreground)",
            borderRadius: "var(--radius)",
            background: "var(--muted)",
          }}
        >
          No contributions recorded yet for this vault. Be the first backer!
        </div>
      ) : (
        <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
          {events.map((ev) => (
            <div
              key={ev.id}
              className="activity-event-row"
              style={{
                display: "flex",
                alignItems: "center",
                justifyContent: "space-between",
                padding: "10px 12px",
                borderRadius: "var(--radius)",
                background: "var(--card)",
                border: "1px solid var(--border)",
                fontSize: 12,
                gap: 8,
                flexWrap: "wrap",
              }}
            >
              <div style={{ display: "flex", alignItems: "center", gap: 10, minWidth: 0, flex: 1 }}>
                {ev.type === "contribution" ? (
                  <span style={{ color: "var(--primary)" }}>
                    <CheckCircle size={15} />
                  </span>
                ) : ev.type === "withdrawal" ? (
                  <span style={{ color: "var(--warning)" }}>
                    <MoneyWithdraw size={15} />
                  </span>
                ) : (
                  <span style={{ color: "var(--muted-foreground)" }}>
                    <AlarmCheck size={15} />
                  </span>
                )}

                <div>
                  <span style={{ fontWeight: 600, color: "var(--foreground)" }}>
                    {ev.type === "contribution"
                      ? "Pledged "
                      : ev.type === "withdrawal"
                      ? "Disbursed "
                      : "Refunded "}
                    <strong>{formatEth(ev.amount)} ETH</strong>
                  </span>
                  <span style={{ color: "var(--muted-foreground)", marginLeft: 6 }}>
                    by{" "}
                    <span className="font-mono-addr">
                      {ev.address.slice(0, 6)}…{ev.address.slice(-4)}
                    </span>
                  </span>
                </div>
              </div>

              <div style={{ display: "flex", alignItems: "center", gap: 12, flexShrink: 0 }}>
                <span style={{ fontSize: 11, color: "var(--muted-foreground)" }}>
                  Block #{ev.blockNumber}
                </span>
                <a
                  href={`https://sepolia.etherscan.io/tx/${ev.txHash}`}
                  target="_blank"
                  rel="noreferrer"
                  style={{
                    color: "var(--muted-foreground)",
                    display: "inline-flex",
                    alignItems: "center",
                    gap: 3,
                    fontSize: 11,
                  }}
                  title="View transaction on Etherscan"
                >
                  <span>Tx</span>
                  <Link size={10} />
                </a>
              </div>
            </div>
          ))}
        </div>
      )}
    </section>
  );
}
