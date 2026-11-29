"use client";

import React, { useState } from "react";
import { Sun, Moon, Wallet, Logout, Link } from "reicon-react";
import { formatEth } from "@/hooks/useCrowdChain";

interface HeaderProps {
  account: string;
  myContribution: string;
  isDark: boolean;
  toggleTheme: () => void;
  connectWallet: () => void;
  disconnectWallet: () => void;
}

export function Header({
  account,
  myContribution,
  isDark,
  toggleTheme,
  connectWallet,
  disconnectWallet,
}: HeaderProps) {
  const [menuOpen, setMenuOpen] = useState(false);

  return (
    <header className="site-head">
      <div>
        <div className="brand-row">
          <h1 className="wordmark">CrowdChain</h1>
          <span className="brand-tag">Sepolia</span>
        </div>
        <p className="tagline">Decentralized Verifiable Crowdfunding Protocol</p>
      </div>

      <div className="head-actions">
        <button
          type="button"
          onClick={toggleTheme}
          aria-label="Toggle theme"
          className="icon-btn"
        >
          {isDark ? <Sun size={15} /> : <Moon size={15} />}
        </button>

        {account ? (
          <div style={{ position: "relative" }}>
            <button
              type="button"
              onClick={() => setMenuOpen(!menuOpen)}
              className="wallet-btn"
            >
              <span
                style={{
                  width: 7,
                  height: 7,
                  borderRadius: "50%",
                  background: "var(--primary)",
                }}
              />
              <span className="font-mono-addr">
                {account.slice(0, 6)}…{account.slice(-4)}
              </span>
            </button>

            {menuOpen && (
              <>
                <div
                  style={{ position: "fixed", inset: 0, zIndex: 40 }}
                  onClick={() => setMenuOpen(false)}
                />
                <div
                  style={{
                    position: "absolute",
                    right: 0,
                    marginTop: 8,
                    width: "min(280px, calc(100vw - 32px))",
                    padding: 14,
                    borderRadius: "var(--radius)",
                    border: "1px solid var(--border)",
                    background: "var(--card)",
                    zIndex: 50,
                    fontSize: 12,
                    boxShadow: "0 10px 25px -5px oklch(0 0 0 / 25%)",
                  }}
                >
                  <div style={{ marginBottom: 10 }}>
                    <span style={{ color: "var(--muted-foreground)", fontSize: 11 }}>
                      Connected Wallet
                    </span>
                    <p
                      className="font-mono-addr"
                      style={{
                        wordBreak: "break-all",
                        userSelect: "all",
                        marginTop: 2,
                        color: "var(--foreground)",
                      }}
                    >
                      {account}
                    </p>
                  </div>

                  <div
                    style={{
                      display: "flex",
                      justifyContent: "space-between",
                      padding: "8px 0",
                      borderTop: "1px solid var(--border)",
                    }}
                  >
                    <span style={{ color: "var(--muted-foreground)" }}>Contributed:</span>
                    <span
                      style={{
                        fontWeight: 600,
                        fontVariantNumeric: "tabular-nums",
                        color: "var(--foreground)",
                      }}
                    >
                      {formatEth(myContribution)} ETH
                    </span>
                  </div>

                  <div
                    style={{
                      paddingTop: 8,
                      borderTop: "1px solid var(--border)",
                      display: "flex",
                      flexDirection: "column",
                      gap: 6,
                    }}
                  >
                    <a
                      href={`https://sepolia.etherscan.io/address/${account}`}
                      target="_blank"
                      rel="noreferrer"
                      style={{
                        display: "inline-flex",
                        alignItems: "center",
                        gap: 6,
                        color: "var(--muted-foreground)",
                        textDecoration: "none",
                      }}
                    >
                      <Link size={13} />
                      <span>View on Etherscan</span>
                    </a>
                    <button
                      type="button"
                      onClick={() => {
                        setMenuOpen(false);
                        disconnectWallet();
                      }}
                      style={{
                        background: "none",
                        border: "none",
                        padding: 0,
                        display: "inline-flex",
                        alignItems: "center",
                        gap: 6,
                        color: "var(--destructive)",
                        cursor: "pointer",
                        fontSize: 12,
                      }}
                    >
                      <Logout size={13} />
                      <span>Disconnect</span>
                    </button>
                  </div>
                </div>
              </>
            )}
          </div>
        ) : (
          <button
            type="button"
            onClick={connectWallet}
            className="wallet-btn wallet-btn-primary"
          >
            <Wallet size={15} />
            <span>Connect Wallet</span>
          </button>
        )}
      </div>
    </header>
  );
}
