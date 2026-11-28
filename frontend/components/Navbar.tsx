"use client";

import { useState, useEffect } from "react";
import { useTheme } from "next-themes";
import { Sun, Moon, Wallet, Logout, Link } from "reicon-react";
import { formatEth } from "@/hooks/useCrowdChain";

interface AppNavbarProps {
  account: string;
  isWrongNetwork: boolean;
  myContribution: string;
  isOwner: boolean;
  connectWallet: () => void;
  disconnectWallet: () => void;
  switchNetwork: () => void;
}

export function AppNavbar({
  account,
  isWrongNetwork,
  myContribution,
  isOwner,
  connectWallet,
  disconnectWallet,
  switchNetwork,
}: AppNavbarProps) {
  const { theme, setTheme } = useTheme();
  const [mounted, setMounted] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);

  useEffect(() => {
    setMounted(true);
  }, []);

  return (
    <header className="sticky top-0 z-40 w-full border-b border-zinc-200 dark:border-zinc-800/80 bg-white/80 dark:bg-[#09090b]/80 backdrop-blur-md">
      <div className="max-w-lg mx-auto px-4 h-14 flex items-center justify-between">
        {/* Brand & Network Pill */}
        <div className="flex items-center gap-2.5">
          <span className="font-semibold tracking-tight text-base text-zinc-900 dark:text-zinc-50">
            CrowdChain
          </span>
          <span
            onClick={isWrongNetwork ? switchNetwork : undefined}
            className={`inline-flex items-center px-2 py-0.5 rounded-full text-xs font-sans transition-colors ${
              isWrongNetwork
                ? "bg-red-500/10 text-red-600 dark:text-red-400 cursor-pointer hover:bg-red-500/20"
                : "bg-zinc-100 dark:bg-zinc-800 text-zinc-600 dark:text-zinc-400"
            }`}
          >
            {isWrongNetwork ? "Switch to Sepolia" : "Sepolia"}
          </span>
        </div>

        {/* Right Actions */}
        <div className="flex items-center gap-2">
          {/* Theme Toggle Button */}
          {mounted && (
            <button
              type="button"
              aria-label="Toggle Theme"
              onClick={() => setTheme(theme === "dark" ? "light" : "dark")}
              className="p-1.5 rounded-lg text-zinc-500 hover:text-zinc-900 dark:text-zinc-400 dark:hover:text-zinc-100 hover:bg-zinc-100 dark:hover:bg-zinc-800 transition-colors"
            >
              {theme === "dark" ? (
                <Sun size={17} className="text-zinc-300" />
              ) : (
                <Moon size={17} className="text-zinc-600" />
              )}
            </button>
          )}

          {/* Wallet Button */}
          {account ? (
            <div className="relative">
              <button
                type="button"
                onClick={() => setMenuOpen(!menuOpen)}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-mono rounded-lg border border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-zinc-900 text-zinc-800 dark:text-zinc-200 hover:bg-zinc-100 dark:hover:bg-zinc-800/80 transition-colors"
              >
                <span className="w-2 h-2 rounded-full bg-emerald-500" />
                <span>{account.slice(0, 6)}…{account.slice(-4)}</span>
              </button>

              {menuOpen && (
                <>
                  <div
                    className="fixed inset-0 z-40"
                    onClick={() => setMenuOpen(false)}
                  />
                  <div className="absolute right-0 mt-2 w-64 p-3 rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-[#111113] shadow-lg z-50 text-xs space-y-3">
                    <div>
                      <span className="text-zinc-400 text-[11px] block">Connected Account</span>
                      <p className="font-mono text-zinc-800 dark:text-zinc-200 break-all select-all mt-0.5">
                        {account}
                      </p>
                    </div>

                    <div className="flex justify-between py-1.5 border-t border-zinc-100 dark:border-zinc-800/80">
                      <span className="text-zinc-500">Your Contribution</span>
                      <span className="font-semibold tabular-nums text-zinc-900 dark:text-zinc-100">
                        {formatEth(myContribution)} ETH
                      </span>
                    </div>

                    {isOwner && (
                      <div className="py-1 px-2 rounded bg-amber-500/10 text-amber-600 dark:text-amber-400 font-medium">
                        Contract Owner
                      </div>
                    )}

                    <div className="pt-2 border-t border-zinc-100 dark:border-zinc-800/80 flex flex-col gap-1">
                      <a
                        href={`https://sepolia.etherscan.io/address/${account}`}
                        target="_blank"
                        rel="noreferrer"
                        className="inline-flex items-center gap-1.5 text-zinc-600 dark:text-zinc-400 hover:text-zinc-900 dark:hover:text-zinc-200 py-1"
                      >
                        <Link size={14} />
                        <span>View on Sepolia Etherscan</span>
                      </a>
                      <button
                        type="button"
                        onClick={() => {
                          setMenuOpen(false);
                          disconnectWallet();
                        }}
                        className="inline-flex items-center gap-1.5 text-red-600 dark:text-red-400 hover:underline py-1 text-left"
                      >
                        <Logout size={14} />
                        <span>Disconnect Wallet</span>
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
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-lg bg-zinc-900 dark:bg-zinc-100 text-white dark:text-zinc-900 hover:opacity-90 transition-opacity"
            >
              <Wallet size={15} />
              <span>Connect Wallet</span>
            </button>
          )}
        </div>
      </div>
    </header>
  );
}
