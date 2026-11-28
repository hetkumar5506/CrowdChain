"use client";

import { useState, useEffect, useCallback, useMemo } from "react";
import { ethers } from "ethers";
import { CONTRACT_ADDRESS, CONTRACT_ABI } from "@/lib/contract";

export const SEPOLIA_CHAIN_ID = "0xaa36a7";
export const SEPOLIA_CHAIN_ID_DECIMAL = 11155111;

export const RPC_ENDPOINTS = [
  process.env.NEXT_PUBLIC_SEPOLIA_RPC_URL,
  "https://ethereum-sepolia-rpc.publicnode.com",
  "https://sepolia.gateway.tenderly.co",
  "https://1rpc.io/sepolia",
].filter(Boolean) as string[];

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

export interface CampaignData {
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

export function useCrowdChain() {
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
  const [contractTimeLeft, setContractTimeLeft] = useState(2592000); // 30 days
  const [contractOwner, setContractOwner] = useState("");
  const [isOwner, setIsOwner] = useState(false);
  const [myContribution, setMyContribution] = useState("0");

  // Status & Loading
  const [dataLoading, setDataLoading] = useState(true);
  const [txLoading, setTxLoading] = useState(false);
  const [txStatus, setTxStatus] = useState<string | null>(null);
  const [txType, setTxType] = useState<"info" | "success" | "error" | null>(null);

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
        console.warn(`RPC ${rpc} error:`, err);
      }
    }

    // Browser provider fallback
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
      const message = err instanceof Error ? err.message : "MetaMask connection failed";
      alert(message);
    }
  };

  const disconnectWallet = () => {
    setAccount("");
    setSigner(null);
    setIsOwner(false);
    setMyContribution("0");
  };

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
      const writableContract = new ethers.Contract(CONTRACT_ADDRESS, CONTRACT_ABI, signer);

      const tx = await writableContract.contribute({
        value: ethers.parseEther(amount),
      });

      setTxStatus("Transaction submitted to Sepolia mempool! Awaiting block confirmation...");
      await tx.wait();
      setTxType("success");
      setTxStatus(`Successfully contributed ${amount} ETH to the vault!`);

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

  const handleWithdraw = async () => {
    if (!signer || !account || !isOwner) return;

    setTxLoading(true);
    setTxType("info");
    setTxStatus("Confirm withdrawal transaction in your wallet...");

    try {
      const writableContract = new ethers.Contract(CONTRACT_ADDRESS, CONTRACT_ABI, signer);
      const tx = await writableContract.withdraw();
      setTxStatus("Withdrawal submitted... awaiting block confirmation.");
      await tx.wait();
      setTxType("success");
      setTxStatus("Raised vault funds successfully transferred to your owner wallet!");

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

  // Initial fetch
  useEffect(() => {
    loadPublicCampaignData();
  }, [loadPublicCampaignData]);

  // MetaMask event listeners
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

  // Multi-campaign data with the active live contract vault
  const campaigns: CampaignData[] = useMemo(() => {
    return [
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
  }, [
    contractOwner,
    contractRaised,
    contractGoal,
    contractPercentage,
    contractIsActive,
    contractGoalReached,
    contractTimeLeft,
  ]);

  const totalRaisedCombined = useMemo(() => {
    const contractNum = parseFloat(contractRaised) || 0;
    return (contractNum + 0.018 + 0.045).toFixed(3);
  }, [contractRaised]);

  return {
    account,
    signer,
    isWrongNetwork,
    contractRaised,
    contractGoal,
    contractPercentage,
    contractIsActive,
    contractGoalReached,
    contractTimeLeft,
    contractOwner,
    isOwner,
    myContribution,
    dataLoading,
    txLoading,
    txStatus,
    txType,
    campaigns,
    totalRaisedCombined,
    connectWallet,
    disconnectWallet,
    switchNetwork,
    handleContribute,
    handleWithdraw,
    loadPublicCampaignData,
  };
}
