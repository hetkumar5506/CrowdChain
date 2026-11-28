"use client";

import { useState, useEffect, useCallback } from "react";
import { ethers } from "ethers";
import { CONTRACT_ADDRESS, CONTRACT_ABI } from "@/lib/contract";

const SEPOLIA_CHAIN_ID = "0xaa36a7"; // 11155111
const SEPOLIA_CHAIN_ID_DECIMAL = 11155111;
const FALLBACK_RPC = "https://rpc.sepolia.org";
const DEFAULT_RPC =
  process.env.NEXT_PUBLIC_SEPOLIA_RPC_URL || FALLBACK_RPC;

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

export default function Home() {
  const [signer, setSigner] = useState<ethers.JsonRpcSigner | null>(null);
  const [account, setAccount] = useState<string>("");
  const [isWrongNetwork, setIsWrongNetwork] = useState(false);

  // Campaign State
  const [raised, setRaised] = useState("0");
  const [goal, setGoal] = useState("0");
  const [percentage, setPercentage] = useState(0);
  const [isActive, setIsActive] = useState(true);
  const [goalReached, setGoalReached] = useState(false);
  const [timeLeft, setTimeLeft] = useState(0);
  const [campaignOwner, setCampaignOwner] = useState("");
  const [isOwner, setIsOwner] = useState(false);

  // User State
  const [myContribution, setMyContribution] = useState("0");
  const [contributionInput, setContributionInput] = useState("");

  // UI State
  const [dataLoading, setDataLoading] = useState(true);
  const [txLoading, setTxLoading] = useState(false);
  const [txStatus, setTxStatus] = useState<string | null>(null);
  const [txType, setTxType] = useState<"info" | "success" | "error" | null>(null);

  // Helper to obtain read-only contract instance with fallback RPC
  const getReadOnlyContract = useCallback(() => {
    if (!CONTRACT_ADDRESS) return null;
    try {
      const readProvider = new ethers.JsonRpcProvider(DEFAULT_RPC);
      return new ethers.Contract(CONTRACT_ADDRESS, CONTRACT_ABI, readProvider);
    } catch (e) {
      console.warn("Primary RPC provider failed, trying public fallback:", e);
      try {
        const fallbackProvider = new ethers.JsonRpcProvider(FALLBACK_RPC);
        return new ethers.Contract(CONTRACT_ADDRESS, CONTRACT_ABI, fallbackProvider);
      } catch (err) {
        console.error("All read providers failed:", err);
        return null;
      }
    }
  }, []);

  // Read public campaign data immediately without needing a wallet connected
  const loadPublicCampaignData = useCallback(async () => {
    const contract = getReadOnlyContract();
    if (!contract) {
      setDataLoading(false);
      return;
    }

    try {
      setDataLoading(true);
      const [progress, timeLeftBn, ownerAddr] = await Promise.all([
        contract.getProgress(),
        contract.getTimeLeft(),
        contract.owner(),
      ]);

      const raisedEther = ethers.formatEther(progress.raised);
      const goalEther = ethers.formatEther(progress.goal_);
      const pct = Number(progress.percentage);

      setRaised(raisedEther);
      setGoal(goalEther);
      setPercentage(pct);
      setIsActive(progress.isActive);
      setGoalReached(progress.goalReached);
      setTimeLeft(Number(timeLeftBn));
      setCampaignOwner(ownerAddr);
    } catch (err) {
      console.warn("Could not fetch public contract data:", err);
    } finally {
      setDataLoading(false);
    }
  }, [getReadOnlyContract]);

  // Load user-specific contribution & ownership
  const loadUserData = useCallback(
    async (userAddress: string) => {
      const contract = getReadOnlyContract();
      if (!contract) return;

      try {
        const [contrib, ownerAddr] = await Promise.all([
          contract.getContribution(userAddress),
          contract.owner(),
        ]);
        setMyContribution(ethers.formatEther(contrib));
        setIsOwner(ownerAddr.toLowerCase() === userAddress.toLowerCase());
      } catch (err) {
        console.error("Error reading user data:", err);
      }
    },
    [getReadOnlyContract]
  );

  // Check network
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

  // Connect MetaMask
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

  // Contribute
  const handleContribute = async () => {
    if (!signer || !account) {
      await connectWallet();
      return;
    }
    if (!CONTRACT_ADDRESS) {
      alert("Contract address not configured.");
      return;
    }
    const parsedAmount = parseFloat(contributionInput);
    if (!contributionInput || isNaN(parsedAmount) || parsedAmount <= 0) {
      alert("Please enter a valid ETH amount greater than 0.");
      return;
    }

    setTxLoading(true);
    setTxType("info");
    setTxStatus("Please confirm the contribution in your wallet...");

    try {
      const writableContract = new ethers.Contract(
        CONTRACT_ADDRESS,
        CONTRACT_ABI,
        signer
      );

      const tx = await writableContract.contribute({
        value: ethers.parseEther(contributionInput),
      });

      setTxStatus("Transaction submitted! Waiting for block confirmation...");
      await tx.wait();
      setTxType("success");
      setTxStatus("🎉 Contribution successful! Thank you.");
      setContributionInput("");

      await Promise.all([loadPublicCampaignData(), loadUserData(account)]);
    } catch (err: unknown) {
      console.error(err);
      setTxType("error");
      const message =
        (err as { reason?: string })?.reason ||
        (err instanceof Error ? err.message : "Transaction failed");
      setTxStatus(`❌ Error: ${message}`);
    } finally {
      setTxLoading(false);
    }
  };

  // Owner Withdraw
  const handleWithdraw = async () => {
    if (!signer || !account || !isOwner) return;

    setTxLoading(true);
    setTxType("info");
    setTxStatus("Please confirm the withdrawal in your wallet...");

    try {
      const writableContract = new ethers.Contract(
        CONTRACT_ADDRESS,
        CONTRACT_ABI,
        signer
      );
      const tx = await writableContract.withdraw();
      setTxStatus("Withdrawal submitted... waiting for confirmation.");
      await tx.wait();
      setTxType("success");
      setTxStatus("🎉 Funds successfully withdrawn to owner wallet!");

      await Promise.all([loadPublicCampaignData(), loadUserData(account)]);
    } catch (err: unknown) {
      console.error(err);
      setTxType("error");
      const message =
        (err as { reason?: string })?.reason ||
        (err instanceof Error ? err.message : "Withdraw failed");
      setTxStatus(`❌ Error: ${message}`);
    } finally {
      setTxLoading(false);
    }
  };

  // Initial read-only data fetch
  useEffect(() => {
    loadPublicCampaignData();
  }, [loadPublicCampaignData]);

  // Account & network listener
  useEffect(() => {
    if (typeof window === "undefined" || !window.ethereum) return;

    const handleAccountsChanged = (accounts: string[]) => {
      if (accounts.length > 0) {
        setAccount(accounts[0]);
        loadUserData(accounts[0]);
      } else {
        setAccount("");
        setSigner(null);
        setIsOwner(false);
        setMyContribution("0");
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

  // Background refresh every 20 seconds
  useEffect(() => {
    const timer = setInterval(() => {
      loadPublicCampaignData();
      if (account) loadUserData(account);
    }, 20000);
    return () => clearInterval(timer);
  }, [loadPublicCampaignData, loadUserData, account]);

  return (
    <main className="min-h-screen bg-gray-950 text-white p-6 sm:p-10 font-sans">
      <div className="max-w-2xl mx-auto space-y-8">
        {/* Top Navbar / Header */}
        <header className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 pb-6 border-b border-gray-800">
          <div>
            <h1 className="text-3xl font-extrabold tracking-tight">CrowdChain</h1>
            <p className="text-sm text-gray-400 mt-1">
              Decentralized Crowdfunding on Sepolia Testnet
            </p>
          </div>

          <div className="flex items-center gap-3">
            {account ? (
              <div className="flex items-center gap-2 bg-gray-900 border border-gray-800 px-3 py-1.5 rounded-lg text-sm">
                <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" aria-hidden="true" />
                <span className="font-mono text-gray-300">
                  {account.slice(0, 6)}...{account.slice(-4)}
                </span>
                {isOwner && (
                  <span className="ml-1 px-1.5 py-0.5 rounded text-[10px] bg-emerald-950 text-emerald-400 font-semibold border border-emerald-800">
                    Owner
                  </span>
                )}
              </div>
            ) : (
              <button
                onClick={connectWallet}
                className="bg-blue-600 hover:bg-blue-500 active:bg-blue-700 px-4 py-2 rounded-lg font-medium text-sm transition cursor-pointer shadow-md focus:outline-none focus:ring-2 focus:ring-blue-400 focus:ring-offset-2 focus:ring-offset-gray-950"
              >
                Connect Wallet
              </button>
            )}
          </div>
        </header>

        {/* Network Warning Banner */}
        {isWrongNetwork && (
          <div role="alert" className="flex items-center justify-between p-4 bg-amber-950/70 border border-amber-800 rounded-xl text-amber-200 text-sm">
            <span>You are connected to an unsupported network. Please switch to Sepolia.</span>
            <button
              onClick={switchNetwork}
              className="bg-amber-600 hover:bg-amber-500 text-white font-medium px-3 py-1 rounded text-xs ml-3 cursor-pointer"
            >
              Switch to Sepolia
            </button>
          </div>
        )}

        {/* Main Campaign Card (Visible without connecting) */}
        <section aria-labelledby="campaign-heading" className="bg-gray-900 border border-gray-800 rounded-2xl p-6 shadow-xl">
          <div className="flex items-center justify-between mb-4">
            <span id="campaign-heading" className="text-xs uppercase tracking-wider font-semibold text-gray-400">
              Live Campaign
            </span>
            <span
              className={`text-xs px-2.5 py-1 rounded-full font-medium ${
                isActive
                  ? "bg-emerald-950 text-emerald-400 border border-emerald-800"
                  : "bg-red-950 text-red-400 border border-red-800"
              }`}
            >
              {isActive ? "Active" : "Closed"}
            </span>
          </div>

          {/* Raised and Goal */}
          <div className="flex items-baseline justify-between mb-3">
            <div>
              <span className="text-4xl font-extrabold text-white">
                {dataLoading ? "..." : formatEth(raised)}
              </span>
              <span className="text-lg text-gray-400 ml-1.5 font-medium">
                ETH
              </span>
            </div>
            <div className="text-sm text-gray-400 text-right">
              Target: <span className="font-semibold text-gray-200">{formatEth(goal)} ETH</span>
            </div>
          </div>

          {/* Progress Bar */}
          <div 
            className="w-full bg-gray-800 rounded-full h-3.5 overflow-hidden" 
            role="progressbar" 
            aria-valuenow={Math.min(percentage, 100)} 
            aria-valuemin={0} 
            aria-valuemax={100}
            aria-label="Funding progress"
          >
            <div
              className={`h-full transition-all duration-700 ease-out rounded-full ${
                goalReached ? "bg-gradient-to-r from-emerald-500 to-green-400" : "bg-blue-500"
              }`}
              style={{ width: `${Math.min(percentage, 100)}%` }}
            />
          </div>

          {/* Stats Footer */}
          <div className="mt-4 grid grid-cols-3 gap-2 text-center text-xs text-gray-400 pt-3 border-t border-gray-800/80">
            <div>
              <span className="block text-gray-500 mb-0.5">Funded</span>
              <span className="font-bold text-gray-200 text-sm">{percentage.toFixed(1)}%</span>
            </div>
            <div>
              <span className="block text-gray-500 mb-0.5">Time Remaining</span>
              <span className="font-bold text-gray-200 text-sm">
                {formatCountdown(timeLeft)}
              </span>
            </div>
            <div>
              <span className="block text-gray-500 mb-0.5">Status</span>
              <span className="font-bold text-gray-200 text-sm">
                {goalReached ? "Goal Reached 🎉" : "Funding"}
              </span>
            </div>
          </div>
        </section>

        {/* User Contribution Summary Card (Shown when connected) */}
        {account && (
          <div className="bg-gray-900/70 border border-gray-800 rounded-xl p-4 flex items-center justify-between text-sm">
            <span className="text-gray-400">Your total contribution:</span>
            <span className="font-bold text-emerald-400 text-base">
              {formatEth(myContribution)} ETH
            </span>
          </div>
        )}

        {/* Action Section */}
        <section aria-label="Support this project" className="bg-gray-900 border border-gray-800 rounded-2xl p-6 shadow-xl space-y-4">
          <h2 className="text-lg font-bold">Support this Project</h2>

          {isActive ? (
            <div className="space-y-3">
              <label className="text-xs text-gray-400 block" htmlFor="contrib-amount">
                Contribution amount (in Sepolia ETH)
              </label>
              <div className="flex gap-3">
                <input
                  id="contrib-amount"
                  type="number"
                  step="0.001"
                  min="0.001"
                  placeholder="0.005"
                  value={contributionInput}
                  onChange={(e) => setContributionInput(e.target.value)}
                  disabled={txLoading}
                  className="flex-1 bg-gray-800/80 border border-gray-700 rounded-lg px-4 py-2.5 text-white placeholder-gray-500 focus:outline-none focus:border-blue-500 transition font-mono text-sm"
                />
                <button
                  disabled={txLoading}
                  onClick={handleContribute}
                  className="bg-emerald-600 hover:bg-emerald-500 active:bg-emerald-700 disabled:opacity-50 px-6 py-2.5 rounded-lg font-medium text-sm transition cursor-pointer flex items-center justify-center min-w-[120px] focus:outline-none focus:ring-2 focus:ring-emerald-400"
                >
                  {txLoading ? "Processing..." : account ? "Contribute" : "Connect & Contribute"}
                </button>
              </div>
            </div>
          ) : (
            <div className="p-4 bg-gray-800/50 rounded-lg text-sm text-gray-400 text-center">
              This campaign has ended and is no longer accepting contributions.
            </div>
          )}

          {/* Owner-Only Withdrawal */}
          {isOwner && (
            <div className="pt-4 border-t border-gray-800 space-y-2">
              <div className="flex items-center justify-between flex-wrap gap-2">
                <div>
                  <h3 className="font-semibold text-sm">Campaign Owner Actions</h3>
                  <p className="text-xs text-gray-400">
                    Withdraw raised funds once the goal is reached or deadline has passed.
                  </p>
                </div>
                <button
                  onClick={handleWithdraw}
                  disabled={txLoading || (!goalReached && isActive)}
                  className="bg-purple-600 hover:bg-purple-500 active:bg-purple-700 disabled:opacity-40 disabled:cursor-not-allowed px-4 py-2 rounded-lg text-xs font-semibold transition cursor-pointer"
                >
                  Withdraw Raised Funds
                </button>
              </div>
            </div>
          )}

          {/* Transaction status feedback */}
          {txStatus && (
            <div 
              role="status" 
              className={`mt-3 p-3 border rounded-lg text-xs ${
                txType === "success" 
                  ? "bg-emerald-950/60 border-emerald-800 text-emerald-200" 
                  : txType === "error" 
                  ? "bg-red-950/60 border-red-800 text-red-200" 
                  : "bg-gray-800 border-gray-700 text-gray-200"
              }`}
            >
              {txStatus}
            </div>
          )}
        </section>

        {/* Footer info & faucet links */}
        <footer className="text-xs text-gray-500 pt-6 border-t border-gray-800/70 space-y-2">
          <div className="flex justify-between items-center flex-wrap gap-2">
            <span>Contract Address:</span>
            <span className="font-mono text-gray-400">
              {CONTRACT_ADDRESS ? (
                <a
                  href={`https://sepolia.etherscan.io/address/${CONTRACT_ADDRESS}`}
                  target="_blank"
                  rel="noreferrer"
                  className="underline hover:text-gray-300"
                >
                  {CONTRACT_ADDRESS}
                </a>
              ) : (
                "Not deployed / configured yet"
              )}
            </span>
          </div>
          {campaignOwner && (
            <div className="flex justify-between items-center flex-wrap gap-2">
              <span>Beneficiary / Owner:</span>
              <span className="font-mono text-gray-400">{campaignOwner}</span>
            </div>
          )}
          <div className="pt-2">
            Need Sepolia ETH for testing? Get free faucet tokens at{" "}
            <a
              href="https://www.alchemy.com/faucets/ethereum-sepolia"
              target="_blank"
              rel="noreferrer"
              className="text-blue-400 hover:underline"
            >
              Alchemy Sepolia Faucet
            </a>{" "}
            or{" "}
            <a
              href="https://sepoliafaucet.com"
              target="_blank"
              rel="noreferrer"
              className="text-blue-400 hover:underline"
            >
              SepoliaFaucet.com
            </a>.
          </div>
        </footer>
      </div>
    </main>
  );
}
