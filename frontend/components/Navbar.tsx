"use client";

import { useState, useEffect } from "react";
import { useTheme } from "next-themes";
import {
  Navbar,
  NavbarBrand,
  NavbarContent,
  NavbarItem,
  Button,
  Chip,
  Dropdown,
  DropdownTrigger,
  DropdownMenu,
  DropdownItem,
  Avatar,
  Snippet,
  Tooltip,
} from "@heroui/react";
import {
  RocketLaunch,
  Coins,
  Sun,
  Moon,
  Wallet,
  SignOut,
  Crown,
  ArrowSquareOut,
  Compass,
  Plus,
} from "@phosphor-icons/react";
import { formatEth } from "@/hooks/useCrowdChain";

interface AppNavbarProps {
  account: string;
  isWrongNetwork: boolean;
  myContribution: string;
  isOwner: boolean;
  selectedTab: string;
  onSelectTab: (tab: string) => void;
  onOpenCreate: () => void;
  connectWallet: () => void;
  disconnectWallet: () => void;
  switchNetwork: () => void;
}

export function AppNavbar({
  account,
  isWrongNetwork,
  myContribution,
  isOwner,
  selectedTab,
  onSelectTab,
  onOpenCreate,
  connectWallet,
  disconnectWallet,
  switchNetwork,
}: AppNavbarProps) {
  const { theme, setTheme } = useTheme();
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
  }, []);

  return (
    <Navbar
      isBordered
      maxWidth="xl"
      className="bg-background/80 backdrop-blur-xl sticky top-0 border-b border-divider z-40 transition-colors"
    >
      {/* Brand */}
      <NavbarBrand className="gap-3 cursor-pointer">
        <div className="w-10 h-10 rounded-2xl bg-gradient-to-tr from-primary to-cyan-500 flex items-center justify-center text-white shadow-md shadow-primary/25 ring-1 ring-white/20">
          <RocketLaunch size={22} weight="duotone" />
        </div>
        <div className="flex flex-col">
          <div className="flex items-center gap-1.5">
            <span className="font-extrabold tracking-tight text-lg leading-tight bg-gradient-to-r from-primary via-indigo-400 to-cyan-400 bg-clip-text text-transparent">
              CrowdChain
            </span>
            <Chip size="sm" variant="flat" color="primary" className="h-4 text-[9px] font-mono px-1">
              v1.0
            </Chip>
          </div>
          <span className="text-[10px] text-default-400 font-mono tracking-wider">
            DECENTRALIZED VAULT
          </span>
        </div>
      </NavbarBrand>

      {/* Center Nav Links */}
      <NavbarContent className="hidden md:flex gap-1" justify="center">
        <NavbarItem>
          <Button
            size="sm"
            variant={selectedTab === "explore" ? "flat" : "light"}
            color={selectedTab === "explore" ? "primary" : "default"}
            onPress={() => onSelectTab("explore")}
            startContent={<Compass size={16} weight="duotone" />}
            className="font-medium text-xs rounded-xl"
          >
            Explore Projects
          </Button>
        </NavbarItem>
        <NavbarItem>
          <Button
            size="sm"
            variant="light"
            onPress={onOpenCreate}
            startContent={<Plus size={16} weight="bold" className="text-primary" />}
            className="font-medium text-xs rounded-xl"
          >
            Create Campaign
          </Button>
        </NavbarItem>
        <NavbarItem>
          <Button
            size="sm"
            variant={selectedTab === "my-contributions" ? "flat" : "light"}
            color={selectedTab === "my-contributions" ? "primary" : "default"}
            onPress={() => onSelectTab("my-contributions")}
            startContent={<Coins size={16} weight="duotone" />}
            className="font-medium text-xs rounded-xl"
          >
            My Contributions
            {parseFloat(myContribution) > 0 && (
              <Chip size="sm" color="primary" variant="flat" className="h-4 text-[9px] ml-1 px-1">
                {formatEth(myContribution)} ETH
              </Chip>
            )}
          </Button>
        </NavbarItem>
      </NavbarContent>

      {/* Right Controls */}
      <NavbarContent justify="end" className="gap-2.5">
        {/* Theme Switcher Button with Phosphor Icons */}
        {mounted && (
          <Tooltip content={`Switch to ${theme === "dark" ? "Light" : "Dark"} Mode`}>
            <Button
              isIconOnly
              variant="flat"
              size="sm"
              aria-label="Toggle Theme"
              onClick={() => setTheme(theme === "dark" ? "light" : "dark")}
              className="rounded-xl text-default-600 bg-content2/80 hover:bg-content2 border border-divider shadow-xs transition-transform active:scale-95"
            >
              {theme === "dark" ? (
                <Sun size={18} weight="duotone" className="text-warning" />
              ) : (
                <Moon size={18} weight="duotone" className="text-primary" />
              )}
            </Button>
          </Tooltip>
        )}

        {/* Network Badge */}
        <Chip
          size="sm"
          variant="flat"
          color={isWrongNetwork ? "danger" : "success"}
          onClick={isWrongNetwork ? switchNetwork : undefined}
          startContent={
            <span
              className={`w-2 h-2 rounded-full ml-1.5 ${
                isWrongNetwork ? "bg-danger animate-ping" : "bg-success"
              }`}
            />
          }
          className={`hidden sm:inline-flex text-[11px] font-mono border border-divider h-8 px-2 ${
            isWrongNetwork ? "cursor-pointer hover:opacity-80" : ""
          }`}
        >
          {isWrongNetwork ? "Switch to Sepolia" : "Sepolia"}
        </Chip>

        {/* Wallet Dropdown / Connect */}
        {account ? (
          <Dropdown placement="bottom-end">
            <DropdownTrigger>
              <Button
                size="sm"
                variant="flat"
                className="bg-content2/90 border border-divider px-3 h-8 text-xs font-mono font-medium rounded-xl gap-2 hover:border-primary/40 transition-colors shadow-xs"
              >
                <Avatar
                  name={account.slice(2, 4)}
                  size="sm"
                  className="w-5 h-5 text-[9px] bg-primary text-white ring-1 ring-primary/40"
                />
                <span className="font-semibold">{account.slice(0, 6)}…{account.slice(-4)}</span>
              </Button>
            </DropdownTrigger>
            <DropdownMenu aria-label="Wallet Menu" variant="faded">
              <DropdownItem key="profile" textValue="Wallet Profile" className="h-16 gap-2">
                <p className="font-semibold text-xs text-default-500">Connected Wallet</p>
                <Snippet
                  size="sm"
                  symbol=""
                  variant="flat"
                  className="text-[11px] font-mono py-0.5 px-1 bg-transparent"
                >
                  {account}
                </Snippet>
              </DropdownItem>
              <DropdownItem
                key="contrib"
                startContent={<Coins size={16} weight="duotone" className="text-primary" />}
                textValue="Contributions"
              >
                Contributed: <span className="font-mono font-bold">{formatEth(myContribution)} ETH</span>
              </DropdownItem>
              <DropdownItem
                key="owner"
                startContent={<Crown size={16} weight="duotone" className="text-warning" />}
                textValue="Owner"
                color="warning"
                className={isOwner ? "" : "hidden"}
              >
                Vault Owner Status
              </DropdownItem>
              <DropdownItem
                key="explorer"
                startContent={<ArrowSquareOut size={16} weight="duotone" className="text-default-500" />}
                textValue="Etherscan"
                onPress={() => window.open(`https://sepolia.etherscan.io/address/${account}`, "_blank")}
              >
                View on Sepolia Etherscan
              </DropdownItem>
              <DropdownItem
                key="disconnect"
                color="danger"
                startContent={<SignOut size={16} weight="bold" />}
                onPress={disconnectWallet}
                textValue="Disconnect"
              >
                Disconnect Wallet
              </DropdownItem>
            </DropdownMenu>
          </Dropdown>
        ) : (
          <Button
            color="primary"
            size="sm"
            variant="shadow"
            onPress={connectWallet}
            startContent={<Wallet size={16} weight="duotone" />}
            className="font-bold text-xs h-8 px-4 rounded-xl shadow-md shadow-primary/20 bg-gradient-to-r from-primary to-cyan-500 text-white transition-all hover:scale-[1.02] active:scale-95"
          >
            Connect Wallet
          </Button>
        )}
      </NavbarContent>
    </Navbar>
  );
}
