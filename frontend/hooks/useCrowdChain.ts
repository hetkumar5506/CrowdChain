"use client";

import { useState, useEffect, useCallback } from "react";
import { ethers } from "ethers";
import { CONTRACT_ADDRESS, CONTRACT_ABI } from "@/lib/contract";
import { useToast } from "@/components/Toast";
import { parseContractError } from "@/lib/errorParser";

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

export function useCrowdChain() {
  const toast = useToast();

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
  const [contractWithdrawn, setContractWithdrawn] = useState(false);
  const [contractTimeLeft, setContractTimeLeft] = useState(0);
  const [contractOwner, setContractOwner] = useState("");
  const [isOwner, setIsOwner] = useState(false);
  const [myContribution, setMyContribution] = useState("0");
  const [isRefundAvailable, setIsRefundAvailable] = useState(false);

  // Status, Loading & Transaction Feedback
  const [dataLoading, setDataLoading] = useState(true);
  const [txLoading, setTxLoading] = useState(false);
  const [txStatus, setTxStatus] = useState<string | null>(null);
  const [txType, setTxType] = useState<"info" | "success" | "error" | null>(null);
  const [txHash, setTxHash] = useState<string | null>(null);

  const isConfigured = Boolean(
    CONTRACT_ADDRESS && CONTRACT_ADDRESS.startsWith("0x") && CONTRACT_ADDRESS.length === 42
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

  const loadPublicCampaignData = useCallback(async () => {
    if (!isConfigured) {
      setDataLoading(false);
      return;
    }

    setDataLoading(true);

    for (const rpc of RPC_ENDPOINTS) {
      try {
        const provider = new ethers.JsonRpcProvider(rpc);
        const contract = new ethers.Contract(CONTRACT_ADDRESS, CONTRACT_ABI, provider);

        const [progress, timeLeftBn, ownerAddr, isWithdrawn] = await Promise.all([
          contract.getProgress(),
          contract.getTimeLeft(),
          contract.owner(),
          contract.withdrawn(),
        ]);

        const raisedEther = ethers.formatEther(progress.raised);
        const goalEther = ethers.formatEther(progress.goal_);
        const pct = Number(progress.percentage);
        const timeLeftSec = Number(timeLeftBn);

        setContractRaised(raisedEther);
        setContractGoal(goalEther);
        setContractPercentage(pct);
        setContractIsActive(progress.isActive);
        setContractGoalReached(progress.goalReached);
        setContractWithdrawn(Boolean(isWithdrawn));
        setContractTimeLeft(timeLeftSec);
        setContractOwner(ownerAddr);

        // Check if refund condition is met
        const refundOpen = timeLeftSec === 0 && !progress.goalReached;
        setIsRefundAvailable(refundOpen);

        setDataLoading(false);
        return;
      } catch (err) {
        console.warn(`RPC ${rpc} query:`, err);
      }
    }

    // Fallback to browser provider
    if (typeof window !== "undefined" && window.ethereum) {
      try {
        const browserProvider = new ethers.BrowserProvider(window.ethereum);
        const contract = new ethers.Contract(CONTRACT_ADDRESS, CONTRACT_ABI, browserProvider);

        const [progress, timeLeftBn, ownerAddr, isWithdrawn] = await Promise.all([
          contract.getProgress(),
          contract.getTimeLeft(),
          contract.owner(),
          contract.withdrawn(),
        ]);

        const timeLeftSec = Number(timeLeftBn);
        setContractRaised(ethers.formatEther(progress.raised));
        setContractGoal(ethers.formatEther(progress.goal_));
        setContractPercentage(Number(progress.percentage));
        setContractIsActive(progress.isActive);
        setContractGoalReached(progress.goalReached);
        setContractWithdrawn(Boolean(isWithdrawn));
        setContractTimeLeft(timeLeftSec);
        setContractOwner(ownerAddr);
        setIsRefundAvailable(timeLeftSec === 0 && !progress.goalReached);
      } catch (e) {
        console.error("Browser fallback error:", e);
      }
    }

    setDataLoading(false);
  }, [isConfigured]);

  const loadUserData = useCallback(
    async (userAddress: string) => {
      if (!isConfigured) return;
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
    [getProvider, isConfigured]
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

      await Promise.all([loadPublicCampaignData(), loadUserData(address)]);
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

  const handleContribute = async (amount: string) => {
    if (!signer || !account) {
      await connectWallet();
      return;
    }
    if (!isConfigured) {
      toast.error("Contract address is not configured in environment.", { title: "Configuration Error" });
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
      const writableContract = new ethers.Contract(CONTRACT_ADDRESS, CONTRACT_ABI, signer);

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

      await Promise.all([loadPublicCampaignData(), loadUserData(account)]);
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
      const writableContract = new ethers.Contract(CONTRACT_ADDRESS, CONTRACT_ABI, signer);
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

      await Promise.all([loadPublicCampaignData(), loadUserData(account)]);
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
      const writableContract = new ethers.Contract(CONTRACT_ADDRESS, CONTRACT_ABI, signer);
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

      await Promise.all([loadPublicCampaignData(), loadUserData(account)]);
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

  useEffect(() => {
    const timer = setInterval(() => {
      loadPublicCampaignData();
      if (account) loadUserData(account);
    }, 20000);
    return () => clearInterval(timer);
  }, [loadPublicCampaignData, loadUserData, account]);

  return {
    account,
    signer,
    isConfigured,
    isWrongNetwork,
    contractRaised,
    contractGoal,
    contractPercentage,
    contractIsActive,
    contractGoalReached,
    contractTimeLeft,
    contractOwner,
    contractWithdrawn,
    isOwner,
    myContribution,
    isRefundAvailable,
    dataLoading,
    txLoading,
    txStatus,
    txType,
    txHash,
    connectWallet,
    disconnectWallet,
    switchNetwork,
    handleContribute,
    handleWithdraw,
    handleRefund,
  };
}
