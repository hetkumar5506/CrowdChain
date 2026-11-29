"use client";

import React, { useState, useEffect, useRef } from "react";
import { Sun, Moon, Logout, Link, Wallet, Copy, Check } from "reicon-react";
import { formatEth } from "@/hooks/useCrowdChain";
import { WalletAvatar } from "./WalletAvatar";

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
  const [copied, setCopied] = useState(false);
  const dropdownRef = useRef<HTMLDivElement>(null);

  // Close dropdown on outside click or Escape key
  useEffect(() => {
    const handleOutsideClick = (e: MouseEvent) => {
      if (dropdownRef.current && !dropdownRef.current.contains(e.target as Node)) {
        setMenuOpen(false);
      }
    };

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setMenuOpen(false);
      }
    };

    if (menuOpen) {
      document.addEventListener("mousedown", handleOutsideClick);
      document.addEventListener("keydown", handleKeyDown);
    }

    return () => {
      document.removeEventListener("mousedown", handleOutsideClick);
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, [menuOpen]);

  const handleCopyAddress = async () => {
    if (!account) return;
    try {
      await navigator.clipboard.writeText(account);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch (err) {
      console.warn("Copy error:", err);
    }
  };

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
        {/* Dark/Light Theme Toggle */}
        <button
          type="button"
          onClick={toggleTheme}
          aria-label="Toggle theme"
          className="icon-btn"
        >
          {isDark ? <Sun size={15} /> : <Moon size={15} />}
        </button>

        {account ? (
          <div ref={dropdownRef} style={{ position: "relative" }}>
            {/* Connected Trigger Button: 36x36 Rounded-Square Avatar with Active Status Dot */}
            <button
              type="button"
              onClick={() => setMenuOpen(!menuOpen)}
              className="wallet-avatar-btn"
              aria-label="Open wallet menu"
              aria-expanded={menuOpen}
              title={`Connected: ${account}`}
            >
              <WalletAvatar address={account} size={34} />
              <span className="wallet-avatar-status" />
            </button>

            {/* NavUser-Inspired Dropdown Popover Card */}
            {menuOpen && (
              <div className="navuser-popover">
                {/* Section 1: Header (Avatar, Address, Network) */}
                <div className="navuser-header">
                  <WalletAvatar address={account} size={32} />
                  <div style={{ flex: 1, minWidth: 0 }}>
                    <div style={{ display: "flex", alignItems: "center", gap: 6 }}>
                      <span className="navuser-address font-mono-addr">
                        {account.slice(0, 6)}…{account.slice(-4)}
                      </span>
                      <span className="navuser-badge">Sepolia</span>
                    </div>
                    <span className="navuser-subtitle">Ethereum Testnet</span>
                  </div>
                </div>

                <div className="navuser-divider" />

                {/* Section 2: Wallet Details */}
                <div className="navuser-section">
                  <div className="navuser-row">
                    <span className="navuser-row-label">Contributed</span>
                    <span className="navuser-row-value">
                      {formatEth(myContribution)} ETH
                    </span>
                  </div>

                  <button
                    type="button"
                    onClick={handleCopyAddress}
                    className="navuser-action-btn"
                  >
                    <span className="navuser-action-icon">
                      {copied ? <Check size={14} style={{ color: "var(--primary)" }} /> : <Copy size={14} />}
                    </span>
                    <span style={{ color: copied ? "var(--primary)" : "var(--foreground)" }}>
                      {copied ? "Address Copied!" : "Copy Address"}
                    </span>
                  </button>
                </div>

                <div className="navuser-divider" />

                {/* Section 3: External Links & Session Actions */}
                <div className="navuser-section">
                  <a
                    href={`https://sepolia.etherscan.io/address/${account}`}
                    target="_blank"
                    rel="noreferrer"
                    className="navuser-action-btn"
                    onClick={() => setMenuOpen(false)}
                  >
                    <span className="navuser-action-icon">
                      <Link size={14} />
                    </span>
                    <span>View on Etherscan</span>
                  </a>

                  <button
                    type="button"
                    onClick={() => {
                      setMenuOpen(false);
                      disconnectWallet();
                    }}
                    className="navuser-action-btn navuser-disconnect"
                  >
                    <span className="navuser-action-icon">
                      <Logout size={14} />
                    </span>
                    <span>Disconnect</span>
                  </button>
                </div>
              </div>
            )}
          </div>
        ) : (
          /* Disconnected Trigger Button: Clean Rounded-Square */
          <button
            type="button"
            onClick={connectWallet}
            className="wallet-btn wallet-btn-primary"
            style={{ borderRadius: "var(--radius)" }}
          >
            <Wallet size={15} />
            <span>Connect Wallet</span>
          </button>
        )}
      </div>
    </header>
  );
}
