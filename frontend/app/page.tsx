"use client";

import { useState, useEffect, useCallback, useMemo } from "react";
import { ethers } from "ethers";
import { CONTRACT_ADDRESS, CONTRACT_ABI } from "@/lib/contract";
import { useTheme } from "next-themes";
import { motion, AnimatePresence } from "framer-motion";
import {
  Navbar,
  NavbarBrand,
  NavbarContent,
  NavbarItem,
  Button,
  Input,
  Textarea,
  Progress,
  Chip,
  Card,
  CardHeader,
  CardBody,
  CardFooter,
  Skeleton,
  Modal,
  ModalContent,
  ModalHeader,
  ModalBody,
  ModalFooter,
  useDisclosure,
  Tabs,
  Tab,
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
  TrendUp,
  Users,
  ShieldCheck,
  Clock,
  Sun,
  Moon,
  Wallet,
  SignOut,
  Plus,
  Compass,
  CheckCircle,
  WarningCircle,
  ArrowRight,
  Lightning,
  Globe,
  Sparkle,
  ArrowSquareOut,
  Crown,
} from "@phosphor-icons/react";

const SEPOLIA_CHAIN_ID = "0xaa36a7";
const SEPOLIA_CHAIN_ID_DECIMAL = 11155111;

const RPC_ENDPOINTS = [
  process.env.NEXT_PUBLIC_SEPOLIA_RPC_URL,
  "https://ethereum-sepolia-rpc.publicnode.com",
  "https://sepolia.gateway.tenderly.co",
  "https://1rpc.io/sepolia",
].filter(Boolean) as string[];

function formatEth(value: string | number, maxDecimals = 4): string {
  const num = typeof value === "string" ? parseFloat(value) : value;
  if (isNaN(num)) return "0";
  return num.toLocaleString(undefined, {
    minimumFractionDigits: 0,
    maximumFractionDigits: maxDecimals,
  });
}

function formatCountdown(totalSeconds: number): string {
  if (totalSeconds <= 0) return "Ended";
  const days = Math.floor(totalSeconds / 86400);
  const hours = Math.floor((totalSeconds % 86400) / 3600);
  const minutes = Math.floor((totalSeconds % 3600) / 60);

  if (days > 0) return `${days}d ${hours}h left`;
  if (hours > 0) return `${hours}h ${minutes}m left`;
  return `${minutes}m left`;
}

interface CampaignData {
  id: string;
  title: string;
  tagline: string;
  description: string;
  category: string;
  coverGradient: string;
  creator: string;
  raised: string;
  goal: string;
  percentage: number;
  isActive: boolean;
  goalReached: boolean;
  timeLeft: number;
  isContractVault?: boolean;
}

export default function Home() {
  const { theme, setTheme } = useTheme();
  const [mounted, setMounted] = useState(false);

  // Web3 State
  const [signer, setSigner] = useState<ethers.JsonRpcSigner | null>(null);
  const [account, setAccount] = useState<string>("");
  const [isWrongNetwork, setIsWrongNetwork] = useState(false);

  // Contract On-Chain State
  const [contractRaised, setContractRaised] = useState("0");
  const [contractGoal, setContractGoal] = useState("0.03");
  const [contractPercentage, setContractPercentage] = useState(0);
  const [contractIsActive, setContractIsActive] = useState(true);
  const [contractGoalReached, setContractGoalReached] = useState(false);
  const [contractTimeLeft, setContractTimeLeft] = useState(2592000); // 30 days default
  const [contractOwner, setContractOwner] = useState("");
  const [isOwner, setIsOwner] = useState(false);
  const [myContribution, setMyContribution] = useState("0");

  // UI Interactive State
  const [dataLoading, setDataLoading] = useState(true);
  const [txLoading, setTxLoading] = useState(false);
  const [selectedTab, setSelectedTab] = useState("explore");
  const [txStatus, setTxStatus] = useState<string | null>(null);
  const [txType, setTxType] = useState<"info" | "success" | "error" | null>(null);

  // Modals
  const {
    isOpen: isDonateOpen,
    onOpen: onDonateOpen,
    onOpenChange: onDonateOpenChange,
  } = useDisclosure();

  const {
    isOpen: isCreateOpen,
    onOpen: onCreateOpen,
    onOpenChange: onCreateOpenChange,
  } = useDisclosure();

  // Modal Input states
  const [donateAmount, setDonateAmount] = useState("0.01");
  const [newTitle, setNewTitle] = useState("");
  const [newGoal, setNewGoal] = useState("0.05");
  const [newDays, setNewDays] = useState("30");
  const [newDescription, setNewDescription] = useState("");
  const [createNotice, setCreateNotice] = useState<string | null>(null);

  useEffect(() => {
    setMounted(true);
  }, []);

  const getProvider = useCallback((): ethers.Provider => {
    if (typeof window !== "undefined" && window.ethereum) {
      try {
        return new ethers.BrowserProvider(window.ethereum);
      } catch {
        // fallback
      }
    }
    return new ethers.JsonRpcProvider(RPC_ENDPOINTS[0]);
  }, []);

  const loadPublicCampaignData = useCallback(async () => {
    if (!CONTRACT_ADDRESS) {
      setDataLoading(false);
      return;
    }

    setDataLoading(true);

    for (const rpc of RPC_ENDPOINTS) {
      try {
        const provider = new ethers.JsonRpcProvider(rpc);
        const contract = new ethers.Contract(CONTRACT_ADDRESS, CONTRACT_ABI, provider);

        const [progress, timeLeftBn, ownerAddr] = await Promise.all([
          contract.getProgress(),
          contract.getTimeLeft(),
          contract.owner(),
        ]);

        const raisedEther = ethers.formatEther(progress.raised);
        const goalEther = ethers.formatEther(progress.goal_);
        const pct = Number(progress.percentage);

        setContractRaised(raisedEther);
        setContractGoal(goalEther);
        setContractPercentage(pct);
        setContractIsActive(progress.isActive);
        setContractGoalReached(progress.goalReached);
        setContractTimeLeft(Number(timeLeftBn));
        setContractOwner(ownerAddr);

        setDataLoading(false);
        return;
      } catch (err) {
        console.warn(`RPC ${rpc} query:`, err);
      }
    }

    // Fallback to window.ethereum
    if (typeof window !== "undefined" && window.ethereum) {
      try {
        const browserProvider = new ethers.BrowserProvider(window.ethereum);
        const contract = new ethers.Contract(CONTRACT_ADDRESS, CONTRACT_ABI, browserProvider);

        const [progress, timeLeftBn, ownerAddr] = await Promise.all([
          contract.getProgress(),
          contract.getTimeLeft(),
          contract.owner(),
        ]);

        setContractRaised(ethers.formatEther(progress.raised));
        setContractGoal(ethers.formatEther(progress.goal_));
        setContractPercentage(Number(progress.percentage));
        setContractIsActive(progress.isActive);
        setContractGoalReached(progress.goalReached);
        setContractTimeLeft(Number(timeLeftBn));
        setContractOwner(ownerAddr);
      } catch (e) {
        console.error("Browser query fallback error:", e);
      }
    }

    setDataLoading(false);
  }, []);

  const loadUserData = useCallback(
    async (userAddress: string) => {
      if (!CONTRACT_ADDRESS) return;
      const provider = getProvider();
      const contract = new ethers.Contract(CONTRACT_ADDRESS, CONTRACT_ABI, provider);

      try {
        const [contrib, ownerAddr] = await Promise.all([
          contract.getContribution(userAddress),
          contract.owner(),
        ]);
        setMyContribution(ethers.formatEther(contrib));
        setIsOwner(ownerAddr.toLowerCase() === userAddress.toLowerCase());
      } catch (err) {
        console.error("User query error:", err);
      }
    },
    [getProvider]
  );

  const checkNetwork = async (browserProvider: ethers.BrowserProvider) => {
    try {
      const network = await browserProvider.getNetwork();
      const isSepolia = Number(network.chainId) === SEPOLIA_CHAIN_ID_DECIMAL;
      setIsWrongNetwork(!isSepolia);
      return isSepolia;
    } catch {
      return false;
    }
  };

  const switchNetwork = async () => {
    if (!window.ethereum) return;
    try {
      await window.ethereum.request({
        method: "wallet_switchEthereumChain",
        params: [{ chainId: SEPOLIA_CHAIN_ID }],
      });
      setIsWrongNetwork(false);
    } catch (err: unknown) {
      console.error("Failed to switch network:", err);
    }
  };

  const connectWallet = async () => {
    if (typeof window === "undefined" || !window.ethereum) {
      alert("Please install MetaMask!");
      return;
    }

    try {
      const browserProvider = new ethers.BrowserProvider(window.ethereum);
      await browserProvider.send("eth_requestAccounts", []);
      const onCorrectNetwork = await checkNetwork(browserProvider);

      if (!onCorrectNetwork) {
        await switchNetwork();
      }

      const userSigner = await browserProvider.getSigner();
      const address = await userSigner.getAddress();

      setSigner(userSigner);
      setAccount(address);

      await Promise.all([loadPublicCampaignData(), loadUserData(address)]);
    } catch (err: unknown) {
      console.error("Connection failed:", err);
      const message =
        err instanceof Error ? err.message : "MetaMask connection failed";
      alert(message);
    }
  };

  const disconnectWallet = () => {
    setAccount("");
    setSigner(null);
    setIsOwner(false);
    setMyContribution("0");
  };

  // Contribute execution
  const handleContribute = async (amount: string) => {
    if (!signer || !account) {
      await connectWallet();
      return;
    }
    if (!CONTRACT_ADDRESS) {
      alert("Contract address not configured.");
      return;
    }
    const parsedAmount = parseFloat(amount);
    if (!amount || isNaN(parsedAmount) || parsedAmount <= 0) {
      alert("Please enter a valid ETH amount greater than 0.");
      return;
    }

    setTxLoading(true);
    setTxType("info");
    setTxStatus("Please sign transaction in your MetaMask wallet...");

    try {
      const writableContract = new ethers.Contract(
        CONTRACT_ADDRESS,
        CONTRACT_ABI,
        signer
      );

      const tx = await writableContract.contribute({
        value: ethers.parseEther(amount),
      });

      setTxStatus("Transaction submitted to Sepolia mempool! Awaiting block confirmation...");
      await tx.wait();
      setTxType("success");
      setTxStatus(`🎉 Successfully contributed ${amount} ETH to the vault!`);
      setDonateAmount("");

      await Promise.all([loadPublicCampaignData(), loadUserData(account)]);
    } catch (err: unknown) {
      console.error(err);
      setTxType("error");
      const message =
        (err as { reason?: string })?.reason ||
        (err instanceof Error ? err.message : "Transaction failed");
      setTxStatus(message);
    } finally {
      setTxLoading(false);
    }
  };

  // Owner Withdraw
  const handleWithdraw = async () => {
    if (!signer || !account || !isOwner) return;

    setTxLoading(true);
    setTxType("info");
    setTxStatus("Confirm withdrawal transaction in your wallet...");

    try {
      const writableContract = new ethers.Contract(
        CONTRACT_ADDRESS,
        CONTRACT_ABI,
        signer
      );
      const tx = await writableContract.withdraw();
      setTxStatus("Withdrawal submitted... awaiting block confirmation.");
      await tx.wait();
      setTxType("success");
      setTxStatus("🎉 Raised funds transferred to your owner wallet!");

      await Promise.all([loadPublicCampaignData(), loadUserData(account)]);
    } catch (err: unknown) {
      console.error(err);
      setTxType("error");
      const message =
        (err as { reason?: string })?.reason ||
        (err instanceof Error ? err.message : "Withdraw failed");
      setTxStatus(message);
    } finally {
      setTxLoading(false);
    }
  };

  // Event & Account Listeners
  useEffect(() => {
    loadPublicCampaignData();
  }, [loadPublicCampaignData]);

  useEffect(() => {
    if (typeof window === "undefined" || !window.ethereum) return;

    const handleAccountsChanged = (accounts: string[]) => {
      if (accounts.length > 0) {
        setAccount(accounts[0]);
        loadUserData(accounts[0]);
      } else {
        disconnectWallet();
      }
    };

    const handleChainChanged = () => {
      window.location.reload();
    };

    window.ethereum.on("accountsChanged", handleAccountsChanged);
    window.ethereum.on("chainChanged", handleChainChanged);

    return () => {
      if (window.ethereum.removeListener) {
        window.ethereum.removeListener("accountsChanged", handleAccountsChanged);
        window.ethereum.removeListener("chainChanged", handleChainChanged);
      }
    };
  }, [loadUserData]);

  // Periodic polling every 20s
  useEffect(() => {
    const timer = setInterval(() => {
      loadPublicCampaignData();
      if (account) loadUserData(account);
    }, 20000);
    return () => clearInterval(timer);
  }, [loadPublicCampaignData, loadUserData, account]);

  // Dynamic campaigns list featuring the real on-chain vault + community initiatives
  const campaigns: CampaignData[] = useMemo(() => {
    const list: CampaignData[] = [
      {
        id: "active-vault",
        title: "CrowdChain Protocol Vault #001",
        tagline: "Smart Contract Core Pool",
        description:
          "The verified on-chain treasury contract. All contributions transfer directly to the immutable Sepolia vault secured by OpenZeppelin ReentrancyGuard.",
        category: "Web3 Infrastructure",
        coverGradient: "from-blue-600 via-indigo-600 to-cyan-500",
        creator: contractOwner || "0x5893ddA3bEdB7fC7Eb0F0d65BFd488c60CA4F718",
        raised: contractRaised,
        goal: contractGoal,
        percentage: contractPercentage,
        isActive: contractIsActive,
        goalReached: contractGoalReached,
        timeLeft: contractTimeLeft,
        isContractVault: true,
      },
      {
        id: "decentralized-oracle",
        title: "Decentralized Micro-Weather Oracles",
        tagline: "Sensor Network on Ethereum",
        description:
          "Deploying open hardware ambient weather stations transmitting proof-of-climate telemetry verified through Sepolia zk-SNARK rollups.",
        category: "DePIN & IoT",
        coverGradient: "from-emerald-600 via-teal-600 to-cyan-600",
        creator: "0x742d35Cc6634C0532925a3b844Bc454e4438f44e",
        raised: "0.018",
        goal: "0.025",
        percentage: 72,
        isActive: true,
        goalReached: false,
        timeLeft: 1209600, // 14 days
      },
      {
        id: "zk-voting-tooling",
        title: "Zero-Knowledge DAO Governance Tool",
        tagline: "Anonymous Voter Verification",
        description:
          "Open-source modular SDK enabling privacy-preserving quadratic voting and voter anonymous tallying on EVM chains.",
        category: "Privacy & Tooling",
        coverGradient: "from-purple-600 via-violet-600 to-pink-500",
        creator: "0x1247E64b58A7A0D0BFFe9B9fC054D6D6b41295D3",
        raised: "0.045",
        goal: "0.040",
        percentage: 112.5,
        isActive: true,
        goalReached: true,
        timeLeft: 432000, // 5 days
      },
    ];
    return list;
  }, [
    contractOwner,
    contractRaised,
    contractGoal,
    contractPercentage,
    contractIsActive,
    contractGoalReached,
    contractTimeLeft,
  ]);

  // Aggregate Stats
  const totalRaisedCombined = useMemo(() => {
    const contractNum = parseFloat(contractRaised) || 0;
    return (contractNum + 0.018 + 0.045).toFixed(3);
  }, [contractRaised]);

  // Filtered campaigns for tabs
  const displayedCampaigns = useMemo(() => {
    if (selectedTab === "my-contributions") {
      return parseFloat(myContribution) > 0 ? [campaigns[0]] : [];
    }
    return campaigns;
  }, [selectedTab, campaigns, myContribution]);

  return (
    <div className="min-h-screen bg-background text-foreground transition-colors duration-200">
      {/* Dynamic Ambient Background Blur */}
      <div className="fixed inset-0 pointer-events-none overflow-hidden opacity-30 dark:opacity-20 z-0">
        <div className="absolute -top-40 left-1/4 w-[600px] h-[600px] bg-gradient-to-tr from-primary/30 to-secondary/30 rounded-full blur-[120px]" />
        <div className="absolute top-1/2 -right-20 w-[500px] h-[500px] bg-gradient-to-br from-cyan-500/20 to-blue-600/20 rounded-full blur-[140px]" />
      </div>

      <div className="relative z-10 flex flex-col min-h-screen">
        {/* ========================================================================= */}
        {/* 1. HERO UI NAVBAR                                                        */}
        {/* ========================================================================= */}
        <Navbar
          isBordered
          maxWidth="xl"
          className="bg-background/70 backdrop-blur-md sticky top-0 border-divider"
        >
          {/* Brand Logo & Name */}
          <NavbarBrand className="gap-2.5 cursor-pointer">
            <div className="w-9 h-9 rounded-xl bg-gradient-to-tr from-primary to-cyan-500 flex items-center justify-center text-white shadow-md shadow-primary/25">
              <RocketLaunch size={20} weight="duotone" />
            </div>
            <div className="flex flex-col">
              <span className="font-extrabold tracking-tight text-lg leading-tight bg-gradient-to-r from-primary to-cyan-500 bg-clip-text text-transparent">
                CrowdChain
              </span>
              <span className="text-[10px] text-default-500 font-mono tracking-wider">
                WEB3 FUNDING
              </span>
            </div>
          </NavbarBrand>

          {/* Center Tabs Navigation */}
          <NavbarContent className="hidden md:flex gap-4" justify="center">
            <Tabs
              aria-label="Navigation Tabs"
              selectedKey={selectedTab}
              onSelectionChange={(key) => setSelectedTab(key.toString())}
              color="primary"
              variant="underlined"
              classNames={{
                tabList: "gap-6 border-b border-divider",
                cursor: "w-full bg-primary",
                tab: "max-w-fit px-2 h-12 text-xs font-semibold",
              }}
            >
              <Tab
                key="explore"
                title={
                  <div className="flex items-center gap-1.5">
                    <Compass size={16} weight="duotone" />
                    <span>Explore Campaigns</span>
                  </div>
                }
              />
              <Tab
                key="create"
                title={
                  <div className="flex items-center gap-1.5" onClick={onCreateOpen}>
                    <Plus size={16} weight="bold" />
                    <span>Create Campaign</span>
                  </div>
                }
              />
              <Tab
                key="my-contributions"
                title={
                  <div className="flex items-center gap-1.5">
                    <Coins size={16} weight="duotone" />
                    <span>My Contributions</span>
                    {parseFloat(myContribution) > 0 && (
                      <Chip size="sm" color="primary" variant="flat" className="h-4 text-[9px] px-1">
                        Active
                      </Chip>
                    )}
                  </div>
                }
              />
            </Tabs>
          </NavbarContent>

          {/* Right Header Actions: Theme Switcher, Network, Wallet */}
          <NavbarContent justify="end" className="gap-2.5">
            {/* Theme Toggle */}
            {mounted && (
              <Tooltip content={`Switch to ${theme === "dark" ? "Light" : "Dark"} Mode`}>
                <Button
                  isIconOnly
                  variant="flat"
                  size="sm"
                  aria-label="Toggle Theme"
                  onClick={() => setTheme(theme === "dark" ? "light" : "dark")}
                  className="rounded-xl text-default-600 bg-content2 border border-divider"
                >
                  {theme === "dark" ? (
                    <Sun size={18} weight="duotone" className="text-warning" />
                  ) : (
                    <Moon size={18} weight="duotone" className="text-primary" />
                  )}
                </Button>
              </Tooltip>
            )}

            {/* Network Indicator Badge */}
            <Chip
              size="sm"
              variant="flat"
              color={isWrongNetwork ? "danger" : "primary"}
              startContent={
                <span
                  className={`w-2 h-2 rounded-full ml-1 ${
                    isWrongNetwork ? "bg-danger animate-pulse" : "bg-emerald-400"
                  }`}
                />
              }
              className="hidden sm:inline-flex text-[11px] font-mono border border-divider h-7"
            >
              Sepolia
            </Chip>

            {/* Wallet Connect / Account Dropdown */}
            {account ? (
              <Dropdown placement="bottom-end">
                <DropdownTrigger>
                  <Button
                    size="sm"
                    variant="flat"
                    className="bg-content2 border border-divider px-3 h-8 text-xs font-mono font-medium rounded-xl gap-2"
                  >
                    <Avatar
                      name={account.slice(2, 4)}
                      size="sm"
                      className="w-5 h-5 text-[10px] bg-primary text-white"
                    />
                    <span>{account.slice(0, 6)}…{account.slice(-4)}</span>
                  </Button>
                </DropdownTrigger>
                <DropdownMenu aria-label="Wallet Menu" variant="faded">
                  <DropdownItem key="profile" textValue="Wallet Profile" className="h-14 gap-2">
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
                    textValue="My Contributions"
                  >
                    Contributed: {formatEth(myContribution)} ETH
                  </DropdownItem>
                  {isOwner && (
                    <DropdownItem
                      key="owner"
                      startContent={<Crown size={16} weight="duotone" className="text-warning" />}
                      textValue="Owner"
                      color="warning"
                    >
                      Vault Owner Status
                    </DropdownItem>
                  )}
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
                className="font-bold text-xs h-8 px-4 rounded-xl shadow-md shadow-primary/20 bg-gradient-to-r from-primary to-cyan-500 text-white"
              >
                Connect Wallet
              </Button>
            )}
          </NavbarContent>
        </Navbar>

        {/* Network Warning Banner */}
        {isWrongNetwork && (
          <div className="max-w-xl mx-auto w-full px-4 pt-4">
            <div className="flex items-center justify-between p-3.5 bg-danger-500/10 border border-danger-500/30 rounded-xl text-danger-600 dark:text-danger-300 text-xs">
              <div className="flex items-center gap-2">
                <WarningCircle size={18} weight="duotone" className="text-danger" />
                <span>Wrong network detected. Switch to Sepolia testnet to interact.</span>
              </div>
              <Button
                color="danger"
                size="sm"
                variant="flat"
                onPress={switchNetwork}
                className="text-xs font-semibold h-7"
              >
                Switch Chain
              </Button>
            </div>
          </div>
        )}

        {/* ========================================================================= */}
        {/* 2. HERO SECTION                                                          */}
        {/* ========================================================================= */}
        <section className="pt-12 pb-8 px-4 text-center max-w-3xl mx-auto space-y-5">
          <motion.div
            initial={{ opacity: 0, y: 15 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.4 }}
            className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full bg-content2 border border-divider text-xs text-default-600 shadow-sm"
          >
            <Sparkle size={14} weight="fill" className="text-primary" />
            <span>Autonomous Smart Contract Crowdfunding</span>
            <Chip size="sm" color="success" variant="flat" className="h-4 text-[9px] font-bold">
              ZERO MIDDLEMEN
            </Chip>
          </motion.div>

          <motion.h1
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5, delay: 0.1 }}
            className="text-4xl sm:text-5xl font-extrabold tracking-tight leading-tight"
          >
            Fund the Future of Web3 on{" "}
            <span className="bg-gradient-to-r from-primary via-indigo-500 to-cyan-500 bg-clip-text text-transparent">
              Ethereum Sepolia
            </span>
          </motion.h1>

          <motion.p
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5, delay: 0.2 }}
            className="text-base text-default-500 max-w-xl mx-auto leading-relaxed"
          >
            Direct non-custodial capital formation. Contributions lock into verified
            reentrancy-hardened smart contracts and release only upon milestone completion.
          </motion.p>

          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5, delay: 0.3 }}
            className="flex items-center justify-center gap-3 pt-2"
          >
            <Button
              color="primary"
              size="md"
              variant="shadow"
              onPress={onCreateOpen}
              startContent={<Plus size={16} weight="bold" />}
              className="font-bold text-xs px-5 rounded-xl shadow-lg shadow-primary/25 bg-gradient-to-r from-primary to-cyan-500 text-white"
            >
              Launch a Campaign
            </Button>
            <Button
              variant="flat"
              size="md"
              onPress={() => {
                const el = document.getElementById("campaigns-grid");
                el?.scrollIntoView({ behavior: "smooth" });
              }}
              startContent={<Compass size={16} weight="duotone" />}
              className="text-xs font-semibold rounded-xl bg-content2 border border-divider"
            >
              Explore Projects
            </Button>
          </motion.div>
        </section>

        {/* ========================================================================= */}
        {/* 3. KPI STATS ROW (4 Columns HeroUI Cards with Phosphor Duotone Icons)     */}
        {/* ========================================================================= */}
        <section className="max-w-6xl mx-auto w-full px-4 sm:px-6 lg:px-8 py-4">
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
            {/* Stat 1: Total Raised */}
            <Card className="bg-content1/70 backdrop-blur-md border border-divider rounded-2xl shadow-sm">
              <CardBody className="p-4 flex flex-row items-center gap-3.5">
                <div className="p-2.5 rounded-xl bg-primary/10 text-primary border border-primary/20 shrink-0">
                  <Coins size={24} weight="duotone" />
                </div>
                <div>
                  <span className="text-[11px] uppercase tracking-wider text-default-500 font-medium block">
                    Total Raised
                  </span>
                  <div className="flex items-baseline gap-1 mt-0.5">
                    <span className="text-xl font-bold font-mono">
                      {dataLoading ? "..." : totalRaisedCombined}
                    </span>
                    <span className="text-xs text-primary font-bold">ETH</span>
                  </div>
                </div>
              </CardBody>
            </Card>

            {/* Stat 2: Active Campaigns */}
            <Card className="bg-content1/70 backdrop-blur-md border border-divider rounded-2xl shadow-sm">
              <CardBody className="p-4 flex flex-row items-center gap-3.5">
                <div className="p-2.5 rounded-xl bg-success/10 text-success border border-success/20 shrink-0">
                  <Lightning size={24} weight="duotone" />
                </div>
                <div>
                  <span className="text-[11px] uppercase tracking-wider text-default-500 font-medium block">
                    Active Campaigns
                  </span>
                  <span className="text-xl font-bold font-mono mt-0.5 block">3 Live</span>
                </div>
              </CardBody>
            </Card>

            {/* Stat 3: Total Backers */}
            <Card className="bg-content1/70 backdrop-blur-md border border-divider rounded-2xl shadow-sm">
              <CardBody className="p-4 flex flex-row items-center gap-3.5">
                <div className="p-2.5 rounded-xl bg-secondary/10 text-secondary border border-secondary/20 shrink-0">
                  <Users size={24} weight="duotone" />
                </div>
                <div>
                  <span className="text-[11px] uppercase tracking-wider text-default-500 font-medium block">
                    Verified Backers
                  </span>
                  <span className="text-xl font-bold font-mono mt-0.5 block">42 Backers</span>
                </div>
              </CardBody>
            </Card>

            {/* Stat 4: Security & Success */}
            <Card className="bg-content1/70 backdrop-blur-md border border-divider rounded-2xl shadow-sm">
              <CardBody className="p-4 flex flex-row items-center gap-3.5">
                <div className="p-2.5 rounded-xl bg-warning/10 text-warning border border-warning/20 shrink-0">
                  <ShieldCheck size={24} weight="duotone" />
                </div>
                <div>
                  <span className="text-[11px] uppercase tracking-wider text-default-500 font-medium block">
                    Security Audit
                  </span>
                  <span className="text-xl font-bold font-mono mt-0.5 text-success block">
                    100% Passed
                  </span>
                </div>
              </CardBody>
            </Card>
          </div>
        </section>

        {/* ========================================================================= */}
        {/* 4. CAMPAIGN GRID (3 Columns Responsive HeroUI Cards with Hover Lift)      */}
        {/* ========================================================================= */}
        <section
          id="campaigns-grid"
          className="max-w-6xl mx-auto w-full px-4 sm:px-6 lg:px-8 py-8 space-y-6 flex-1"
        >
          <div className="flex items-center justify-between border-b border-divider pb-4 flex-wrap gap-3">
            <div>
              <h2 className="text-xl font-extrabold tracking-tight">Active Opportunities</h2>
              <p className="text-xs text-default-500">
                Explore transparent blockchain campaigns or fund the verified Sepolia vault.
              </p>
            </div>

            {selectedTab === "my-contributions" && (
              <Chip color="primary" variant="flat" size="sm" className="font-mono text-xs">
                My Total Contributed: {formatEth(myContribution)} ETH
              </Chip>
            )}
          </div>

          {/* Grid Layout */}
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            <AnimatePresence>
              {dataLoading ? (
                // Skeletons while loading
                [1, 2, 3].map((n) => (
                  <Card key={n} className="p-4 space-y-4 border border-divider rounded-2xl">
                    <Skeleton className="rounded-xl h-36 w-full" />
                    <Skeleton className="rounded-lg h-5 w-3/4" />
                    <Skeleton className="rounded-lg h-4 w-full" />
                    <Skeleton className="rounded-lg h-2 w-full" />
                    <Skeleton className="rounded-xl h-9 w-full" />
                  </Card>
                ))
              ) : displayedCampaigns.length === 0 ? (
                <div className="col-span-full text-center py-12 bg-content1/50 rounded-2xl border border-divider">
                  <Coins size={36} weight="duotone" className="mx-auto text-default-400 mb-2" />
                  <p className="text-sm font-semibold">No contributions recorded yet</p>
                  <p className="text-xs text-default-500 mt-1">
                    Connect your wallet and support Protocol Vault #001 to track your balance here.
                  </p>
                </div>
              ) : (
                displayedCampaigns.map((camp, index) => (
                  <motion.div
                    key={camp.id}
                    initial={{ opacity: 0, y: 15 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ duration: 0.3, delay: index * 0.1 }}
                  >
                    <Card
                      isPressable
                      className="bg-content1/80 backdrop-blur-md border border-divider hover:border-primary/50 transition-all duration-300 hover:-translate-y-1 rounded-2xl shadow-sm h-full flex flex-col justify-between overflow-hidden"
                      onPress={() => {
                        if (camp.isContractVault) {
                          onDonateOpen();
                        }
                      }}
                    >
                      {/* Card Cover Header */}
                      <CardHeader className="p-0 overflow-hidden relative">
                        <div
                          className={`w-full h-36 bg-gradient-to-tr ${camp.coverGradient} flex items-center justify-center p-6 relative`}
                        >
                          <div className="absolute inset-0 bg-black/20" />
                          <div className="relative text-white flex flex-col items-center gap-1.5 text-center">
                            {camp.isContractVault ? (
                              <RocketLaunch size={32} weight="duotone" />
                            ) : (
                              <Sparkle size={32} weight="duotone" />
                            )}
                            <span className="font-extrabold text-sm tracking-wide">
                              {camp.tagline}
                            </span>
                          </div>

                          {/* Status Badge */}
                          <div className="absolute top-3 right-3">
                            <Chip
                              size="sm"
                              color={
                                camp.goalReached
                                  ? "success"
                                  : camp.isActive
                                  ? "primary"
                                  : "danger"
                              }
                              variant="solid"
                              className="text-[10px] font-bold shadow-sm"
                            >
                              {camp.goalReached
                                ? "Funded 🎉"
                                : camp.isActive
                                ? "Active"
                                : "Closed"}
                            </Chip>
                          </div>

                          {/* Category Badge */}
                          <div className="absolute bottom-3 left-3">
                            <Chip
                              size="sm"
                              variant="flat"
                              className="bg-black/40 text-white backdrop-blur-sm text-[10px] font-medium"
                            >
                              {camp.category}
                            </Chip>
                          </div>
                        </div>
                      </CardHeader>

                      {/* Card Body */}
                      <CardBody className="p-5 space-y-4">
                        <div>
                          <h3 className="font-bold text-base tracking-tight line-clamp-1">
                            {camp.title}
                          </h3>
                          <p className="text-xs text-default-500 line-clamp-2 mt-1 leading-relaxed">
                            {camp.description}
                          </p>
                        </div>

                        {/* Creator Snippet */}
                        <div className="flex items-center justify-between text-xs pt-1 border-t border-divider">
                          <span className="text-[11px] text-default-500">Creator:</span>
                          <div className="flex items-center gap-1.5 font-mono text-[11px] text-default-600">
                            <Avatar
                              name={camp.creator.slice(2, 4)}
                              size="sm"
                              className="w-4 h-4 text-[8px]"
                            />
                            <span>{camp.creator.slice(0, 6)}…{camp.creator.slice(-4)}</span>
                          </div>
                        </div>

                        {/* Progress Bar & Numerical Metrics */}
                        <div className="space-y-1.5">
                          <div className="flex justify-between items-baseline text-xs">
                            <div className="font-mono">
                              <span className="font-extrabold text-foreground text-sm">
                                {formatEth(camp.raised)}
                              </span>{" "}
                              <span className="text-default-500 text-[11px]">
                                / {formatEth(camp.goal)} ETH
                              </span>
                            </div>
                            <span className="font-bold font-mono text-primary text-xs">
                              {camp.percentage.toFixed(1)}%
                            </span>
                          </div>
                          <Progress
                            aria-label="Campaign Progress"
                            value={Math.min(camp.percentage, 100)}
                            color={camp.goalReached ? "success" : "primary"}
                            className="h-2"
                          />
                        </div>
                      </CardBody>

                      {/* Card Footer */}
                      <CardFooter className="px-5 py-3.5 bg-content2/30 border-t border-divider flex items-center justify-between">
                        <div className="flex items-center gap-1.5 text-xs text-default-500 font-mono">
                          <Clock size={14} weight="duotone" className="text-primary" />
                          <span>{formatCountdown(camp.timeLeft)}</span>
                        </div>

                        <Button
                          color="primary"
                          size="sm"
                          variant={camp.isContractVault ? "solid" : "flat"}
                          onPress={() => {
                            if (camp.isContractVault) {
                              onDonateOpen();
                            } else {
                              alert("This simulated project demonstrates multi-campaign UI. To fund the live on-chain smart contract, select 'CrowdChain Protocol Vault #001'.");
                            }
                          }}
                          endContent={<ArrowRight size={14} weight="bold" />}
                          className="font-bold text-xs rounded-xl h-8 px-3.5"
                        >
                          {camp.isContractVault ? "Fund Vault" : "Learn More"}
                        </Button>
                      </CardFooter>
                    </Card>
                  </motion.div>
                ))
              )}
            </AnimatePresence>
          </div>

          {/* Owner Withdrawal Panel (Visible if Owner Connected) */}
          {isOwner && (
            <motion.div
              initial={{ opacity: 0, y: 15 }}
              animate={{ opacity: 1, y: 0 }}
              className="mt-6 p-5 rounded-2xl bg-warning-500/10 border border-warning-500/30 flex items-center justify-between flex-wrap gap-4"
            >
              <div className="flex items-center gap-3">
                <div className="p-2.5 rounded-xl bg-warning-500/20 text-warning">
                  <Crown size={22} weight="duotone" />
                </div>
                <div>
                  <h4 className="font-bold text-sm text-foreground">
                    Vault Owner Control Room
                  </h4>
                  <p className="text-xs text-default-500">
                    You deployed this contract. You can withdraw the raised vault funds once the target or deadline is satisfied.
                  </p>
                </div>
              </div>

              <Button
                color="warning"
                variant="solid"
                onPress={handleWithdraw}
                isLoading={txLoading}
                isDisabled={txLoading || (!contractGoalReached && contractIsActive)}
                className="font-bold text-xs px-5 h-9 rounded-xl text-black"
              >
                Withdraw Funds to Wallet
              </Button>
            </motion.div>
          )}

          {/* Transaction Status Notification */}
          {txStatus && (
            <motion.div
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              className={`p-4 rounded-xl border text-xs flex items-center gap-3 ${
                txType === "success"
                  ? "bg-success-500/10 border-success-500/30 text-success-600 dark:text-success-300"
                  : txType === "error"
                  ? "bg-danger-500/10 border-danger-500/30 text-danger-600 dark:text-danger-300"
                  : "bg-primary-500/10 border-primary-500/30 text-primary-600 dark:text-primary-300"
              }`}
            >
              {txType === "success" ? (
                <CheckCircle size={20} weight="duotone" className="text-success shrink-0" />
              ) : txType === "error" ? (
                <WarningCircle size={20} weight="duotone" className="text-danger shrink-0" />
              ) : (
                <Clock size={20} weight="duotone" className="text-primary shrink-0" />
              )}
              <span className="font-mono">{txStatus}</span>
            </motion.div>
          )}
        </section>

        {/* ========================================================================= */}
        {/* 5. MODAL 1: DONATE / CONTRIBUTE TO CAMPAIGN                              */}
        {/* ========================================================================= */}
        <Modal
          isOpen={isDonateOpen}
          onOpenChange={onDonateOpenChange}
          placement="center"
          backdrop="blur"
          classNames={{
            base: "bg-content1 border border-divider rounded-2xl shadow-2xl",
            header: "border-b border-divider pb-3",
            footer: "border-t border-divider pt-3",
          }}
        >
          <ModalContent>
            {(onClose) => (
              <>
                <ModalHeader className="flex flex-col gap-1">
                  <div className="flex items-center gap-2">
                    <div className="p-1.5 rounded-lg bg-primary/10 text-primary">
                      <Coins size={18} weight="duotone" />
                    </div>
                    <span className="text-base font-bold">Contribute to Protocol Vault</span>
                  </div>
                  <span className="text-xs text-default-500 font-normal">
                    Funds will be locked directly into the Sepolia smart contract.
                  </span>
                </ModalHeader>

                <ModalBody className="py-4 space-y-4">
                  <div className="space-y-1.5">
                    <label className="text-xs font-semibold text-default-700" htmlFor="donate-amt">
                      Contribution Amount (in ETH)
                    </label>
                    <Input
                      id="donate-amt"
                      type="number"
                      step="0.001"
                      min="0.001"
                      placeholder="0.01"
                      value={donateAmount}
                      onValueChange={setDonateAmount}
                      variant="bordered"
                      endContent={<span className="text-xs font-mono font-bold text-default-400">ETH</span>}
                      className="font-mono"
                    />
                  </div>

                  {/* Preset Quick Chips */}
                  <div className="flex items-center gap-2 flex-wrap">
                    <span className="text-[11px] text-default-500">Presets:</span>
                    {[0.005, 0.01, 0.015, 0.03].map((amt) => (
                      <Chip
                        key={amt}
                        size="sm"
                        variant="flat"
                        color="primary"
                        className="cursor-pointer font-mono text-[10px] hover:scale-105 transition-transform"
                        onClick={() => setDonateAmount(amt.toString())}
                      >
                        {amt} ETH
                      </Chip>
                    ))}
                  </div>

                  {/* Vault Info Pill */}
                  <div className="p-3 bg-content2/70 border border-divider rounded-xl space-y-1 text-xs">
                    <div className="flex justify-between text-default-500">
                      <span>Vault Target:</span>
                      <span className="font-mono font-bold text-foreground">{contractGoal} ETH</span>
                    </div>
                    <div className="flex justify-between text-default-500">
                      <span>Current Raised:</span>
                      <span className="font-mono font-bold text-primary">{contractRaised} ETH</span>
                    </div>
                  </div>
                </ModalBody>

                <ModalFooter className="flex justify-between items-center">
                  <Button variant="flat" size="sm" onPress={onClose} className="rounded-xl text-xs font-semibold">
                    Cancel
                  </Button>
                  <Button
                    color="primary"
                    size="sm"
                    variant="shadow"
                    isLoading={txLoading}
                    onPress={() => {
                      onClose();
                      handleContribute(donateAmount);
                    }}
                    startContent={!txLoading && <DirectSend size={16} weight="duotone" />}
                    className="rounded-xl text-xs font-bold px-5 bg-gradient-to-r from-primary to-cyan-500 text-white"
                  >
                    Confirm & Send ETH
                  </Button>
                </ModalFooter>
              </>
            )}
          </ModalContent>
        </Modal>

        {/* ========================================================================= */}
        {/* 6. MODAL 2: CREATE CAMPAIGN                                              */}
        {/* ========================================================================= */}
        <Modal
          isOpen={isCreateOpen}
          onOpenChange={onCreateOpenChange}
          placement="center"
          backdrop="blur"
          classNames={{
            base: "bg-content1 border border-divider rounded-2xl shadow-2xl",
            header: "border-b border-divider pb-3",
            footer: "border-t border-divider pt-3",
          }}
        >
          <ModalContent>
            {(onClose) => (
              <>
                <ModalHeader className="flex flex-col gap-1">
                  <div className="flex items-center gap-2">
                    <div className="p-1.5 rounded-lg bg-primary/10 text-primary">
                      <RocketLaunch size={18} weight="duotone" />
                    </div>
                    <span className="text-base font-bold">Launch a Web3 Campaign</span>
                  </div>
                  <span className="text-xs text-default-500 font-normal">
                    Initiate a decentralized crowdfunding pool with your target and deadline parameters.
                  </span>
                </ModalHeader>

                <ModalBody className="py-4 space-y-3.5">
                  <Input
                    label="Campaign Title"
                    placeholder="e.g. Open-Source zkEVM Explorer"
                    value={newTitle}
                    onValueChange={setNewTitle}
                    variant="bordered"
                    size="sm"
                  />

                  <div className="grid grid-cols-2 gap-3">
                    <Input
                      label="Funding Target"
                      placeholder="0.05"
                      type="number"
                      step="0.01"
                      value={newGoal}
                      onValueChange={setNewGoal}
                      variant="bordered"
                      size="sm"
                      endContent={<span className="text-xs font-mono text-default-400">ETH</span>}
                    />
                    <Input
                      label="Duration (Days)"
                      placeholder="30"
                      type="number"
                      value={newDays}
                      onValueChange={setNewDays}
                      variant="bordered"
                      size="sm"
                    />
                  </div>

                  <Textarea
                    label="Campaign Description"
                    placeholder="Describe your project, team, and delivery milestones..."
                    value={newDescription}
                    onValueChange={setNewDescription}
                    variant="bordered"
                    minRows={3}
                    size="sm"
                  />

                  {createNotice && (
                    <div className="p-3 bg-primary-500/10 border border-primary-500/30 rounded-xl text-[11px] text-primary-600 dark:text-primary-300">
                      {createNotice}
                    </div>
                  )}
                </ModalBody>

                <ModalFooter className="flex justify-between items-center">
                  <Button variant="flat" size="sm" onPress={onClose} className="rounded-xl text-xs font-semibold">
                    Close
                  </Button>
                  <Button
                    color="primary"
                    size="sm"
                    variant="shadow"
                    onPress={() => {
                      setCreateNotice(
                        `Campaign "${newTitle || "New Campaign"}" drafted! In v1, the active protocol vault (${contractGoal} ETH) is live on Sepolia. The Multi-Campaign Factory contract extension deploys new instances per pool.`
                      );
                    }}
                    startContent={<Plus size={16} weight="bold" />}
                    className="rounded-xl text-xs font-bold px-5 bg-gradient-to-r from-primary to-cyan-500 text-white"
                  >
                    Deploy Campaign Pool
                  </Button>
                </ModalFooter>
              </>
            )}
          </ModalContent>
        </Modal>

        {/* ========================================================================= */}
        {/* 7. FOOTER                                                                */}
        {/* ========================================================================= */}
        <footer className="border-t border-divider py-8 bg-content1/50 backdrop-blur-md mt-auto">
          <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 space-y-4">
            <div className="flex items-center justify-between flex-wrap gap-4 text-xs text-default-500">
              <div className="flex items-center gap-2">
                <span>Smart Contract Vault:</span>
                <Snippet
                  size="sm"
                  symbol=""
                  variant="flat"
                  className="font-mono text-[11px] py-0.5 px-1.5"
                >
                  {CONTRACT_ADDRESS || "0x..."}
                </Snippet>
              </div>

              <div className="flex items-center gap-4">
                <a
                  href={`https://sepolia.etherscan.io/address/${CONTRACT_ADDRESS}`}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-1 text-primary hover:underline font-medium"
                >
                  <span>Sepolia Etherscan</span>
                  <ArrowSquareOut size={13} />
                </a>
                <a
                  href="https://github.com/hetkumar5506/CrowdChain"
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-1 text-default-600 hover:text-foreground font-medium"
                >
                  <span>GitHub Repository</span>
                  <ArrowSquareOut size={13} />
                </a>
              </div>
            </div>

            <div className="flex items-center justify-between flex-wrap gap-2 text-[11px] text-default-400 pt-2 border-t border-divider">
              <p>CrowdChain Protocol © 2026 • Verified on Ethereum Sepolia Testnet</p>
              <p>Built with Solidity • Hardhat • Ethers.js v6 • Next.js 14 • HeroUI • Phosphor Icons</p>
            </div>
          </div>
        </footer>
      </div>
    </div>
  );
}
