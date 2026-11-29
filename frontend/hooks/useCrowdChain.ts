/**
 * @file useCrowdChain.ts
 * @notice Primary Web3 state orchestrator managing multi-RPC failover,
 * wallet and network lifecycles, and on-chain contract transactions.
 */

"use client";

import { useState, useEffect, useCallback } from "react";
import { ethers } from "ethers";
import { CONTRACT_ADDRESS as DEFAULT_CONTRACT_ADDRESS, CONTRACT_ABI, FACTORY_ADDRESS, FACTORY_ABI } from "@/lib/contract";
import { useToast } from "@/components/Toast";
import { parseContractError } from "@/lib/errorParser";

export const SEPOLIA_CHAIN_ID = "0xaa36a7";
export const SEPOLIA_CHAIN_ID_DECIMAL = 11155111;

// Multi-RPC failover endpoints queried in sequential order
export const RPC_ENDPOINTS = [
  process.env.NEXT_PUBLIC_SEPOLIA_RPC_URL,
  "https://ethereum-sepolia-rpc.publicnode.com",
  "https://sepolia.gateway.tenderly.co",
  "https://1rpc.io/sepolia",
].filter(Boolean) as string[];

export interface CampaignSummary {
  campaignAddress: string;
  creator: string;
  title: string;
  description: string;
  goal: string;
  durationDays: number;
  createdAt: number;
}

export interface ActivityEvent {
  id: string;
  type: "contribution" | "withdrawal" | "refund";
  address: string;
  amount: string;
  totalRaised?: string;
  txHash: string;
  blockNumber: number;
}

export function formatEth(value: string | number, maxDecimals = 4): string {
  const num = typeof value === "string" ? parseFloat(value) : value;
  if (isNaN(num)) return "0";
  return num.toLocaleString(undefined, {
    minimumFractionDigits: 0,
    maximumFractionDigits: maxDecimals,
  });
}

export function formatCountdown(totalSeconds: number): string {
  if (totalSeconds <= 0) return "Ended";
  const days = Math.floor(totalSeconds / 86400);
  const hours = Math.floor((totalSeconds % 86400) / 3600);
  const minutes = Math.floor((totalSeconds % 3600) / 60);

  if (days > 0) return `${days}d ${hours}h left`;
  if (hours > 0) return `${hours}h ${minutes}m left`;
  return `${minutes}m left`;
}

export function useCrowdChain() {
  const toast = useToast();

  // Web3 State
  const [signer, setSigner] = useState<ethers.JsonRpcSigner | null>(null);
  const [account, setAccount] = useState<string>("");
  const [isWrongNetwork, setIsWrongNetwork] = useState(false);

  // Active Selected Campaign
  const [activeContractAddress, setActiveContractAddress] = useState<string>(DEFAULT_CONTRACT_ADDRESS || "");
  const [campaignTitle, setCampaignTitle] = useState<string>("CrowdChain Protocol Vault");
  const [campaignDescription, setCampaignDescription] = useState<string>("");

  // Factory State
  const [allCampaigns, setAllCampaigns] = useState<CampaignSummary[]>([]);
  const [factoryLoading, setFactoryLoading] = useState(false);

  // Contract On-Chain State
  const [contractRaised, setContractRaised] = useState("0");
  const [contractGoal, setContractGoal] = useState("0.05");
  const [contractPercentage, setContractPercentage] = useState(0);
  const [contractIsActive, setContractIsActive] = useState(true);
  const [contractGoalReached, setContractGoalReached] = useState(false);
  const [contractWithdrawn, setContractWithdrawn] = useState(false);
  const [contractTimeLeft, setContractTimeLeft] = useState(0);
  const [contractOwner, setContractOwner] = useState("");
  const [isOwner, setIsOwner] = useState(false);
  const [myContribution, setMyContribution] = useState("0");
  const [isRefundAvailable, setIsRefundAvailable] = useState(false);

  // Activity Feed
  const [activityEvents, setActivityEvents] = useState<ActivityEvent[]>([]);
  const [activityLoading, setActivityLoading] = useState(false);

  // Status, Loading & Transaction Feedback
  const [dataLoading, setDataLoading] = useState(true);
  const [txLoading, setTxLoading] = useState(false);
  const [txStatus, setTxStatus] = useState<string | null>(null);
  const [txType, setTxType] = useState<"info" | "success" | "error" | null>(null);
  const [txHash, setTxHash] = useState<string | null>(null);

  const isConfigured = Boolean(
    (FACTORY_ADDRESS && FACTORY_ADDRESS.startsWith("0x") && FACTORY_ADDRESS.length === 42) ||
    (DEFAULT_CONTRACT_ADDRESS && DEFAULT_CONTRACT_ADDRESS.startsWith("0x") && DEFAULT_CONTRACT_ADDRESS.length === 42) ||
    (activeContractAddress && activeContractAddress.startsWith("0x") && activeContractAddress.length === 42)
  );

  const getProvider = useCallback((): ethers.Provider => {
    if (typeof window !== "undefined" && window.ethereum) {
      try {
        return new ethers.BrowserProvider(window.ethereum);
      } catch {
        // Fallback
      }
    }
    return new ethers.JsonRpcProvider(RPC_ENDPOINTS[0]);
  }, []);

  // --- Campaign Data Loading ---
  // 1. Load Campaign Registry from Factory
  const loadFactoryCampaigns = useCallback(async () => {
    if (!FACTORY_ADDRESS || !FACTORY_ADDRESS.startsWith("0x")) return;
    setFactoryLoading(true);
    try {
      const provider = getProvider();
      const factory = new ethers.Contract(FACTORY_ADDRESS, FACTORY_ABI, provider);
      const list = await factory.getAllCampaigns();

      const formatted: CampaignSummary[] = list.map((item: any) => ({
        campaignAddress: item.campaignAddress,
        creator: item.creator,
        title: item.title,
        description: item.description,
        goal: ethers.formatEther(item.goal),
        durationDays: Number(item.durationDays),
        createdAt: Number(item.createdAt),
      }));

      setAllCampaigns(formatted);

      // Default to the original primary campaign (Genesis) so visitors see established history first
      if (!activeContractAddress && formatted.length > 0) {
        const genesisOrFirst = formatted[0];
        setActiveContractAddress(genesisOrFirst.campaignAddress);
        loadPublicCampaignData(genesisOrFirst.campaignAddress);
        loadActivityFeed(genesisOrFirst.campaignAddress);
      }
    } catch (e) {
      console.warn("Factory fetch error:", e);
    } finally {
      setFactoryLoading(false);
    }
  }, [getProvider, activeContractAddress]);

  // 2. Load Selected Campaign Data
  const loadPublicCampaignData = useCallback(async (targetAddress?: string) => {
    const addr = targetAddress || activeContractAddress;
    if (!addr || !addr.startsWith("0x")) {
      setDataLoading(false);
      return;
    }

    setDataLoading(true);

    for (const rpc of RPC_ENDPOINTS) {
      try {
        const provider = new ethers.JsonRpcProvider(rpc);
        const contract = new ethers.Contract(addr, CONTRACT_ABI, provider);

        const [progress, timeLeftBn, ownerAddr, isWithdrawn] = await Promise.all([
          contract.getProgress(),
          contract.getTimeLeft(),
          contract.owner(),
          contract.withdrawn(),
        ]);

        let titleStr = "CrowdChain Vault";
        let descStr = "";
        try {
          titleStr = await contract.title();
          descStr = await contract.description();
        } catch {}

        const raisedEther = ethers.formatEther(progress.raised);
        const goalEther = ethers.formatEther(progress.goal_);
        const pct = Number(progress.percentage);
        const timeLeftSec = Number(timeLeftBn);

        setCampaignTitle(titleStr);
        setCampaignDescription(descStr);
        setContractRaised(raisedEther);
        setContractGoal(goalEther);
        setContractPercentage(pct);
        setContractIsActive(progress.isActive);
        setContractGoalReached(progress.goalReached);
        setContractWithdrawn(Boolean(isWithdrawn));
        setContractTimeLeft(timeLeftSec);
        setContractOwner(ownerAddr);

        const refundOpen = timeLeftSec === 0 && !progress.goalReached;
        setIsRefundAvailable(refundOpen);

        setDataLoading(false);
        return;
      } catch (err) {
        console.warn(`RPC ${rpc} query:`, err);
      }
    }

    setDataLoading(false);
  }, [activeContractAddress]);

  // --- Event-Driven Activity Feed ---
  // Query on-chain events (ContributionReceived, FundsWithdrawn, RefundClaimed)
  const loadActivityFeed = useCallback(async (targetAddress?: string) => {
    const addr = targetAddress || activeContractAddress;
    if (!addr || !addr.startsWith("0x")) return;

    setActivityLoading(true);
    try {
      const provider = getProvider();
      const contract = new ethers.Contract(addr, CONTRACT_ABI, provider);

      // Query latest events (up to 5000 blocks to prevent RPC limit)
      const currentBlock = await provider.getBlockNumber();
      const fromBlock = Math.max(0, currentBlock - 5000);

      const [contribEvents, withdrawEvents, refundEvents] = await Promise.all([
        contract.queryFilter(contract.filters.ContributionReceived(), fromBlock).catch(() => []),
        contract.queryFilter(contract.filters.FundsWithdrawn(), fromBlock).catch(() => []),
        contract.queryFilter(contract.filters.RefundClaimed(), fromBlock).catch(() => []),
      ]);

      const events: ActivityEvent[] = [];

      for (const ev of contribEvents as any[]) {
        if (!ev.args) continue;
        events.push({
          id: `${ev.transactionHash}-${ev.index}`,
          type: "contribution",
          address: ev.args[0],
          amount: ethers.formatEther(ev.args[1]),
          totalRaised: ethers.formatEther(ev.args[2]),
          txHash: ev.transactionHash,
          blockNumber: ev.blockNumber,
        });
      }

      for (const ev of withdrawEvents as any[]) {
        if (!ev.args) continue;
        events.push({
          id: `${ev.transactionHash}-${ev.index}`,
          type: "withdrawal",
          address: ev.args[0],
          amount: ethers.formatEther(ev.args[1]),
          txHash: ev.transactionHash,
          blockNumber: ev.blockNumber,
        });
      }

      for (const ev of refundEvents as any[]) {
        if (!ev.args) continue;
        events.push({
          id: `${ev.transactionHash}-${ev.index}`,
          type: "refund",
          address: ev.args[0],
          amount: ethers.formatEther(ev.args[1]),
          txHash: ev.transactionHash,
          blockNumber: ev.blockNumber,
        });
      }

      // Sort newest first
      events.sort((a, b) => b.blockNumber - a.blockNumber);
      setActivityEvents(events.slice(0, 10)); // Top 10 recent
    } catch (err) {
      console.warn("Activity feed query error:", err);
    } finally {
      setActivityLoading(false);
    }
  }, [activeContractAddress, getProvider]);

  const loadUserData = useCallback(
    async (userAddress: string, targetAddress?: string) => {
      const addr = targetAddress || activeContractAddress;
      if (!addr) return;
      const provider = getProvider();
      const contract = new ethers.Contract(addr, CONTRACT_ABI, provider);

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
    [activeContractAddress, getProvider]
  );

  // --- Wallet & Network Lifecycle ---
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
    if (typeof window === "undefined" || !window.ethereum) return;
    try {
      await window.ethereum.request({
        method: "wallet_switchEthereumChain",
        params: [{ chainId: SEPOLIA_CHAIN_ID }],
      });
      setIsWrongNetwork(false);
    } catch (switchError: any) {
      if (switchError.code === 4902) {
        try {
          await window.ethereum.request({
            method: "wallet_addEthereumChain",
            params: [
              {
                chainId: SEPOLIA_CHAIN_ID,
                chainName: "Sepolia Test Network",
                nativeCurrency: { name: "SepoliaETH", symbol: "ETH", decimals: 18 },
                rpcUrls: [RPC_ENDPOINTS[0]],
                blockExplorerUrls: ["https://sepolia.etherscan.io"],
              },
            ],
          });
          setIsWrongNetwork(false);
        } catch (addError) {
          console.error("Failed to add Sepolia network:", addError);
        }
      }
    }
  };

  const connectWallet = async () => {
    if (typeof window === "undefined" || !window.ethereum) {
      toast.error("Please install MetaMask to interact with CrowdChain.", {
        title: "Wallet Not Found",
      });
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

      toast.success(`Connected as ${address.slice(0, 6)}...${address.slice(-4)}`, {
        title: "Wallet Connected",
      });

      await Promise.all([
        loadPublicCampaignData(),
        loadUserData(address),
        loadActivityFeed(),
      ]);
    } catch (err: unknown) {
      console.error("Connection failed:", err);
      const message = err instanceof Error ? err.message : "MetaMask connection failed";
      toast.error(message, { title: "Connection Failed" });
    }
  };

  const disconnectWallet = () => {
    setAccount("");
    setSigner(null);
    setIsOwner(false);
    setMyContribution("0");
    setTxStatus(null);
    setTxHash(null);
    toast.info("Wallet session disconnected.", { title: "Disconnected" });
  };

  // Switch between campaigns
  const selectCampaign = (campaignAddress: string) => {
    setActiveContractAddress(campaignAddress);
    loadPublicCampaignData(campaignAddress);
    loadActivityFeed(campaignAddress);
    if (account) {
      loadUserData(account, campaignAddress);
    }

    const matched = allCampaigns.find(
      (c) => c.campaignAddress.toLowerCase() === campaignAddress.toLowerCase()
    );
    if (matched) {
      toast.info(`Switched view to "${matched.title}" (${formatEth(matched.goal)} ETH)`, {
        title: "Campaign Selected",
      });
    }
  };

  // --- Contract Mutations (Create, Contribute, Withdraw, Refund) ---

  // Create Campaign via Factory
  const handleCreateCampaign = async (
    title: string,
    description: string,
    goalEth: string,
    durationDays: number
  ): Promise<boolean> => {
    let currentSigner = signer;
    let currentAccount = account;

    if (!currentSigner || !currentAccount) {
      if (typeof window === "undefined" || !window.ethereum) {
        toast.error("Please install MetaMask to create a campaign.", {
          title: "Wallet Not Found",
        });
        return false;
      }

      try {
        const browserProvider = new ethers.BrowserProvider(window.ethereum);
        await browserProvider.send("eth_requestAccounts", []);
        const onCorrectNetwork = await checkNetwork(browserProvider);

        if (!onCorrectNetwork) {
          await switchNetwork();
        }

        currentSigner = await browserProvider.getSigner();
        currentAccount = await currentSigner.getAddress();

        setSigner(currentSigner);
        setAccount(currentAccount);

        toast.success(`Connected as ${currentAccount.slice(0, 6)}...${currentAccount.slice(-4)}`, {
          title: "Wallet Connected",
        });
      } catch (connErr: any) {
        console.error("Connection failed before campaign creation:", connErr);
        toast.error("Please connect and authorize your wallet in MetaMask to create a campaign.", {
          title: "Wallet Authorization Required",
        });
        return false;
      }
    }

    if (!FACTORY_ADDRESS) {
      toast.error("Factory contract address not configured.", { title: "Error" });
      return false;
    }

    const parsedGoal = parseFloat(goalEth);
    if (isNaN(parsedGoal) || parsedGoal <= 0) {
      toast.error("Funding goal must be greater than 0 ETH.", { title: "Invalid Goal" });
      return false;
    }

    setTxLoading(true);
    const loadingId = toast.loading("Deploying new campaign instance via factory...", {
      title: "Creating Campaign",
    });

    try {
      const factory = new ethers.Contract(FACTORY_ADDRESS, FACTORY_ABI, currentSigner);
      const tx = await factory.createCampaign(
        title,
        description,
        ethers.parseEther(goalEth),
        durationDays
      );

      toast.dismiss(loadingId);
      const confirmId = toast.loading("Mining campaign deployment transaction...", {
        title: "Deploying Campaign",
        action: {
          label: "View on Etherscan",
          url: `https://sepolia.etherscan.io/tx/${tx.hash}`,
        },
      });

      const receipt = await tx.wait();
      toast.dismiss(confirmId);

      toast.success("New crowdfunding campaign successfully deployed!", {
        title: "Campaign Launched",
        action: {
          label: "View on Etherscan",
          url: `https://sepolia.etherscan.io/tx/${tx.hash}`,
        },
      });

      // Reload campaigns and switch to new one
      await loadFactoryCampaigns();
      return true;
    } catch (err: unknown) {
      console.error(err);
      toast.dismiss(loadingId);
      const parsed = parseContractError(err);
      toast.error(parsed.message, { title: parsed.title });
      return false;
    } finally {
      setTxLoading(false);
    }
  };

  const handleContribute = async (amount: string) => {
    if (!signer || !account) {
      await connectWallet();
      return;
    }
    const parsedAmount = parseFloat(amount);
    if (!amount || isNaN(parsedAmount) || parsedAmount <= 0) {
      toast.error("Please enter a valid ETH amount greater than 0.", { title: "Invalid Amount" });
      return;
    }

    setTxLoading(true);
    setTxType("info");
    setTxHash(null);
    setTxStatus("Please sign transaction in your MetaMask wallet...");

    const loadingId = toast.loading("Please sign transaction in MetaMask...", {
      title: "Signature Required",
    });

    try {
      const writableContract = new ethers.Contract(activeContractAddress, CONTRACT_ABI, signer);

      const tx = await writableContract.contribute({
        value: ethers.parseEther(amount),
      });

      setTxHash(tx.hash);
      setTxStatus("Transaction submitted to Sepolia mempool! Awaiting block confirmation...");
      toast.dismiss(loadingId);

      const confirmId = toast.loading(`Transaction ${tx.hash.slice(0, 8)}... broadcasted. Awaiting confirmation...`, {
        title: "Mining Transaction",
        action: {
          label: "View on Etherscan",
          url: `https://sepolia.etherscan.io/tx/${tx.hash}`,
        },
      });

      await tx.wait();
      toast.dismiss(confirmId);

      setTxType("success");
      setTxStatus(`Successfully contributed ${amount} ETH to the vault!`);
      toast.success(`Contributed ${amount} ETH successfully!`, {
        title: "Vault Contribution Confirmed",
        action: {
          label: "View on Etherscan",
          url: `https://sepolia.etherscan.io/tx/${tx.hash}`,
        },
      });

      await Promise.all([
        loadPublicCampaignData(),
        loadUserData(account),
        loadActivityFeed(),
      ]);
    } catch (err: unknown) {
      console.error(err);
      toast.dismiss(loadingId);
      setTxType("error");
      const parsed = parseContractError(err);
      setTxStatus(parsed.message);
      toast.error(parsed.message, { title: parsed.title });
    } finally {
      setTxLoading(false);
    }
  };

  const handleWithdraw = async () => {
    if (!signer || !account || !isOwner) return;

    setTxLoading(true);
    setTxType("info");
    setTxHash(null);
    setTxStatus("Confirm withdrawal transaction in your wallet...");

    const loadingId = toast.loading("Confirm withdrawal transaction in your wallet...", {
      title: "Disbursal Signature Required",
    });

    try {
      const writableContract = new ethers.Contract(activeContractAddress, CONTRACT_ABI, signer);
      const tx = await writableContract.withdraw();
      setTxHash(tx.hash);
      setTxStatus("Withdrawal submitted... awaiting confirmation.");
      toast.dismiss(loadingId);

      const confirmId = toast.loading("Withdrawal submitted... awaiting confirmation.", {
        title: "Mining Disbursal",
        action: {
          label: "View on Etherscan",
          url: `https://sepolia.etherscan.io/tx/${tx.hash}`,
        },
      });

      await tx.wait();
      toast.dismiss(confirmId);

      setTxType("success");
      setTxStatus("Raised vault funds successfully transferred to your owner wallet!");
      toast.success("Raised funds transferred to your wallet!", {
        title: "Withdrawal Confirmed",
        action: {
          label: "View on Etherscan",
          url: `https://sepolia.etherscan.io/tx/${tx.hash}`,
        },
      });

      await Promise.all([
        loadPublicCampaignData(),
        loadUserData(account),
        loadActivityFeed(),
      ]);
    } catch (err: unknown) {
      console.error(err);
      toast.dismiss(loadingId);
      setTxType("error");
      const parsed = parseContractError(err);
      setTxStatus(parsed.message);
      toast.error(parsed.message, { title: parsed.title });
    } finally {
      setTxLoading(false);
    }
  };

  const handleRefund = async () => {
    if (!signer || !account) {
      await connectWallet();
      return;
    }

    setTxLoading(true);
    setTxType("info");
    setTxHash(null);
    setTxStatus("Please sign refund transaction in your MetaMask wallet...");

    const loadingId = toast.loading("Please sign refund transaction in MetaMask...", {
      title: "Refund Signature Required",
    });

    try {
      const writableContract = new ethers.Contract(activeContractAddress, CONTRACT_ABI, signer);
      const tx = await writableContract.refund();
      setTxHash(tx.hash);
      setTxStatus("Refund transaction submitted... awaiting confirmation.");
      toast.dismiss(loadingId);

      const confirmId = toast.loading("Refund transaction submitted... awaiting confirmation.", {
        title: "Mining Refund",
        action: {
          label: "View on Etherscan",
          url: `https://sepolia.etherscan.io/tx/${tx.hash}`,
        },
      });

      await tx.wait();
      toast.dismiss(confirmId);

      setTxType("success");
      setTxStatus("100% of your contributed ETH has been refunded to your wallet!");
      toast.success("100% of your contributed ETH has been refunded!", {
        title: "Refund Processed",
        action: {
          label: "View on Etherscan",
          url: `https://sepolia.etherscan.io/tx/${tx.hash}`,
        },
      });

      await Promise.all([
        loadPublicCampaignData(),
        loadUserData(account),
        loadActivityFeed(),
      ]);
    } catch (err: unknown) {
      console.error(err);
      toast.dismiss(loadingId);
      setTxType("error");
      const parsed = parseContractError(err);
      setTxStatus(parsed.message);
      toast.error(parsed.message, { title: parsed.title });
    } finally {
      setTxLoading(false);
    }
  };

  useEffect(() => {
    loadFactoryCampaigns();
    loadPublicCampaignData();
    loadActivityFeed();
  }, [loadFactoryCampaigns, loadPublicCampaignData, loadActivityFeed]);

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

  return {
    account,
    signer,
    isWrongNetwork,
    isConfigured,
    activeContractAddress,
    campaignTitle,
    campaignDescription,
    allCampaigns,
    factoryLoading,
    contractRaised,
    contractGoal,
    contractPercentage,
    contractGoalReached,
    contractIsActive,
    contractWithdrawn,
    contractTimeLeft,
    contractOwner,
    isOwner,
    myContribution,
    isRefundAvailable,
    activityEvents,
    activityLoading,
    dataLoading,
    txLoading,
    txStatus,
    txType,
    txHash,
    connectWallet,
    disconnectWallet,
    switchNetwork,
    selectCampaign,
    handleCreateCampaign,
    handleContribute,
    handleWithdraw,
    handleRefund,
    refreshData: () => {
      loadPublicCampaignData();
      loadActivityFeed();
      if (account) loadUserData(account);
    },
  };
}
