"use client";

import { useState, useEffect } from "react";
import { useTheme } from "next-themes";
import {
  Navbar,
  NavbarBrand,
  NavbarContent,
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
  Sun,
  Moon,
  Wallet,
  SignOut,
  Crown,
  ArrowSquareOut,
} from "@phosphor-icons/react";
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

  useEffect(() => {
    setMounted(true);
  }, []);

  return (
    <Navbar
      isBordered
      maxWidth="lg"
      className="bg-background/80 backdrop-blur-md sticky top-0 border-b border-default-200/50 dark:border-default-100/30 z-40"
    >
      {/* Brand & Network */}
      <NavbarBrand className="gap-2.5">
        <span className="font-semibold tracking-tight text-base text-foreground">
          CrowdChain
        </span>
        <Chip
          size="sm"
          variant="flat"
          color={isWrongNetwork ? "danger" : "default"}
          onClick={isWrongNetwork ? switchNetwork : undefined}
          className={`h-5 text-xs font-sans px-1.5 ${
            isWrongNetwork ? "cursor-pointer" : "text-default-500"
          }`}
        >
          {isWrongNetwork ? "Switch to Sepolia" : "Sepolia"}
        </Chip>
      </NavbarBrand>

      {/* Right Controls */}
      <NavbarContent justify="end" className="gap-2">
        {/* Theme Toggle */}
        {mounted && (
          <Tooltip content={`Switch to ${theme === "dark" ? "Light" : "Dark"} Mode`}>
            <Button
              isIconOnly
              variant="light"
              size="sm"
              aria-label="Toggle Theme"
              onClick={() => setTheme(theme === "dark" ? "light" : "dark")}
              className="text-default-500 hover:text-foreground rounded-lg h-8 w-8 min-w-8"
            >
              {theme === "dark" ? (
                <Sun size={17} weight="regular" />
              ) : (
                <Moon size={17} weight="regular" />
              )}
            </Button>
          </Tooltip>
        )}

        {/* Wallet Dropdown or Connect */}
        {account ? (
          <Dropdown placement="bottom-end">
            <DropdownTrigger>
              <Button
                size="sm"
                variant="flat"
                className="bg-default-100/70 border border-default-200/50 dark:border-default-100/30 px-2.5 h-8 text-xs font-mono font-medium rounded-lg gap-2"
              >
                <Avatar
                  name={account.slice(2, 4)}
                  size="sm"
                  className="w-4 h-4 text-[9px] bg-primary/20 text-primary font-sans"
                />
                <span>{account.slice(0, 6)}…{account.slice(-4)}</span>
              </Button>
            </DropdownTrigger>
            <DropdownMenu aria-label="Wallet Menu" variant="faded">
              <DropdownItem key="profile" textValue="Wallet Profile" className="h-14 gap-1">
                <p className="text-xs text-default-400 font-sans">Connected Wallet</p>
                <Snippet
                  size="sm"
                  symbol=""
                  variant="flat"
                  className="text-xs font-mono py-0 px-0 bg-transparent text-foreground"
                >
                  {account}
                </Snippet>
              </DropdownItem>
              <DropdownItem key="contrib" textValue="Contributions">
                <div className="flex justify-between items-center text-xs font-sans">
                  <span className="text-default-500">Contributed:</span>
                  <span className="font-semibold tabular-nums">{formatEth(myContribution)} ETH</span>
                </div>
              </DropdownItem>
              <DropdownItem
                key="owner"
                startContent={<Crown size={15} weight="regular" className="text-warning" />}
                textValue="Owner"
                className={isOwner ? "" : "hidden"}
              >
                <span className="text-xs font-sans">Contract Owner</span>
              </DropdownItem>
              <DropdownItem
                key="explorer"
                startContent={<ArrowSquareOut size={15} weight="regular" className="text-default-400" />}
                textValue="Etherscan"
                onPress={() => window.open(`https://sepolia.etherscan.io/address/${account}`, "_blank")}
              >
                <span className="text-xs font-sans">View on Etherscan</span>
              </DropdownItem>
              <DropdownItem
                key="disconnect"
                color="danger"
                startContent={<SignOut size={15} weight="regular" />}
                onPress={disconnectWallet}
                textValue="Disconnect"
              >
                <span className="text-xs font-sans">Disconnect</span>
              </DropdownItem>
            </DropdownMenu>
          </Dropdown>
        ) : (
          <Button
            color="primary"
            size="sm"
            onPress={connectWallet}
            startContent={<Wallet size={16} weight="regular" />}
            className="font-medium text-xs h-8 px-3.5 rounded-lg bg-foreground text-background shadow-none"
          >
            Connect Wallet
          </Button>
        )}
      </NavbarContent>
    </Navbar>
  );
}
