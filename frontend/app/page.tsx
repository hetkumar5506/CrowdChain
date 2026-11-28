"use client";

import { useState, useEffect, useCallback } from "react";
import { ethers } from "ethers";
import { CONTRACT_ADDRESS, CONTRACT_ABI } from "@/lib/contract";
import {
  Ethereum,
  EmptyWallet,
  Clock,
  ShieldCheck,
  DirectSend,
  AlertCircle,
  CheckCircle,
  Link2,
  Crown,
} from "reicon-react";

const SEPOLIA_CHAIN_ID = "0xaa36a7";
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

  const getReadOnlyContract = useCallback(() => {
    if (!CONTRACT_ADDRESS) return null;
    try {
      const readProvider = new ethers.JsonRpcProvider(DEFAULT_RPC);
      return new ethers.Contract(CONTRACT_ADDRESS, CONTRACT_ABI, readProvider);
    } catch {
      try {
        const fallbackProvider = new ethers.JsonRpcProvider(FALLBACK_RPC);
        return new ethers.Contract(CONTRACT_ADDRESS, CONTRACT_ABI, fallbackProvider);
      } catch {
        return null;
      }
    }
  }, []);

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

      setRaised(ethers.formatEther(progress.raised));
      setGoal(ethers.formatEther(progress.goal_));
      setPercentage(Number(progress.percentage));
      setIsActive(progress.isActive);
      setGoalReached(progress.goalReached);
      setTimeLeft(Number(timeLeftBn));
      setCampaignOwner(ownerAddr);
    } catch (err) {
      console.warn("Public query warning:", err);
    } finally {
      setDataLoading(false);
    }
  }, [getReadOnlyContract]);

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
    setTxStatus("Please sign transaction in MetaMask...");

    try {
      const writableContract = new ethers.Contract(
        CONTRACT_ADDRESS,
        CONTRACT_ABI,
        signer
      );

      const tx = await writableContract.contribute({
        value: ethers.parseEther(contributionInput),
      });

      setTxStatus("Broadcasting to Sepolia... waiting for confirmation.");
      await tx.wait();
      setTxType("success");
      setTxStatus("Contribution confirmed on-chain.");
      setContributionInput("");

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
    setTxStatus("Confirm withdrawal in your wallet...");

    try {
      const writableContract = new ethers.Contract(
        CONTRACT_ADDRESS,
        CONTRACT_ABI,
        signer
      );
      const tx = await writableContract.withdraw();
      setTxStatus("Withdrawal submitted... awaiting confirmation.");
      await tx.wait();
      setTxType("success");
      setTxStatus("Funds released to owner address.");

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

  useEffect(() => {
    const timer = setInterval(() => {
      loadPublicCampaignData();
      if (account) loadUserData(account);
    }, 20000);
    return () => clearInterval(timer);
  }, [loadPublicCampaignData, loadUserData, account]);

  return (
    <div className="min-h-screen bg-[#07090e] text-[#f1f3f7] selection:bg-[#38bdf8]/30 selection:text-white font-sans antialiased overflow-x-clip">
      {/* Precision Frame Container */}
      <div className="max-w-4xl mx-auto px-4 sm:px-6 py-10 space-y-8">
        
        {/* Header Bar */}
        <header className="flex items-center justify-between border-b border-[#182030] pb-6">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-md bg-[#0e1626] border border-[#23314d] flex items-center justify-center text-[#38bdf8]">
              <Ethereum size={20} />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <span className="font-mono text-sm font-bold tracking-tight text-white uppercase">
                  CrowdChain
                </span>
                <span className="text-[11px] font-mono text-[#38bdf8] bg-[#38bdf8]/10 border border-[#38bdf8]/20 px-1.5 py-0.5 rounded">
                  Sepolia
                </span>
              </div>
              <p className="text-xs text-[#70809b]">Trustless Crowdfunding Smart Contract</p>
            </div>
          </div>

          <div className="flex items-center gap-3">
            {account ? (
              <div className="flex items-center gap-2 bg-[#0d1424] border border-[#1f2c47] px-3 py-1.5 rounded-md font-mono text-xs">
                <span className="w-2 h-2 rounded-full bg-[#10b981]" />
                <span className="text-[#cbd5e1]">{account.slice(0, 6)}…{account.slice(-4)}</span>
                {isOwner && (
                  <span className="inline-flex items-center gap-1 text-[10px] text-[#fbbf24] bg-[#fbbf24]/10 border border-[#fbbf24]/20 px-1.5 py-0.2 rounded font-semibold uppercase">
                    <Crown size={10} /> Owner
                  </span>
                )}
              </div>
            ) : (
              <button
                onClick={connectWallet}
                className="inline-flex items-center gap-2 bg-[#38bdf8] hover:bg-[#0ea5e9] text-[#07090e] px-4 py-2 rounded-md font-medium text-xs tracking-wide transition-colors cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#38bdf8]"
              >
                <EmptyWallet size={15} />
                Connect Wallet
              </button>
            )}
          </div>
        </header>

        {/* Network Error Alert */}
        {isWrongNetwork && (
          <div role="alert" className="flex items-center justify-between p-4 bg-red-950/40 border border-red-800/60 rounded-md text-xs text-red-200 font-sans">
            <div className="flex items-center gap-2">
              <AlertCircle size={16} className="text-red-400 shrink-0" />
              <span>Wallet is on an unsupported network. Switch to Sepolia testnet to interact.</span>
            </div>
            <button
              onClick={switchNetwork}
              className="bg-red-600 hover:bg-red-500 text-white font-semibold px-3 py-1 rounded text-xs cursor-pointer ml-3 shrink-0"
            >
              Switch Chain
            </button>
          </div>
        )}

        {/* Hero Section: The Offer & Live Numbers (Hallmark Single Signature Focus) */}
        <section className="bg-[#0b111e] border border-[#1b253b] rounded-lg p-6 sm:p-8 space-y-6">
          <div className="flex items-center justify-between text-xs">
            <span className="text-xs text-[#70809b] font-mono uppercase tracking-wider">
              Live Contract Vault
            </span>
            <span className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded text-[11px] font-mono uppercase font-semibold border ${
              isActive 
                ? "bg-emerald-500/10 text-emerald-400 border-emerald-500/20"
                : "bg-red-500/10 text-red-400 border-red-500/20"
            }`}>
              <span className={`w-1.5 h-1.5 rounded-full ${isActive ? "bg-emerald-400" : "bg-red-400"}`} />
              {isActive ? "Accepting ETH" : "Closed"}
            </span>
          </div>

          {/* Raised Display */}
          <div className="space-y-1">
            <span className="text-xs text-[#70809b] font-sans block">Total Raised to Date</span>
            <div className="flex items-baseline gap-3 flex-wrap">
              <span className="text-5xl sm:text-6xl font-extrabold font-mono tracking-tight text-white">
                {dataLoading ? "..." : formatEth(raised)}
              </span>
              <span className="text-2xl font-bold font-mono text-[#38bdf8]">ETH</span>
              <span className="text-xs text-[#70809b] ml-auto font-mono">
                Target: <strong className="text-white">{formatEth(goal)} ETH</strong>
              </span>
            </div>
          </div>

          {/* Progress Indicator */}
          <div className="space-y-2">
            <div 
              role="progressbar" 
              aria-valuenow={Math.min(percentage, 100)} 
              aria-valuemin={0} 
              aria-valuemax={100}
              className="w-full bg-[#141d30] h-3 rounded-full overflow-hidden p-0.5 border border-[#202d4a]"
            >
              <div
                className="h-full bg-[#38bdf8] rounded-full transition-[width] duration-500 ease-out"
                style={{ width: `${Math.min(percentage, 100)}%` }}
              />
            </div>
            <div className="flex justify-between text-xs font-mono text-[#70809b]">
              <span>{percentage.toFixed(1)}% reached</span>
              <span>{goalReached ? "Goal reached" : `${(100 - Math.min(percentage, 100)).toFixed(1)}% remaining`}</span>
            </div>
          </div>

          {/* Verified Technical Facts Strip */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-2 text-xs">
            <div className="bg-[#0e1626] border border-[#1b2742] p-3.5 rounded-md">
              <div className="flex items-center gap-1.5 text-[#70809b] mb-1">
                <Clock size={14} className="text-[#38bdf8]" />
                <span className="text-[11px] font-sans">Deadline</span>
              </div>
              <span className="font-mono text-white font-semibold">
                {formatCountdown(timeLeft)}
              </span>
            </div>

            <div className="bg-[#0e1626] border border-[#1b2742] p-3.5 rounded-md">
              <div className="flex items-center gap-1.5 text-[#70809b] mb-1">
                <ShieldCheck size={14} className="text-emerald-400" />
                <span className="text-[11px] font-sans">Security Guard</span>
              </div>
              <span className="font-mono text-emerald-400 font-semibold">
                OpenZeppelin NonReentrant
              </span>
            </div>

            <div className="bg-[#0e1626] border border-[#1b2742] p-3.5 rounded-md">
              <div className="flex items-center gap-1.5 text-[#70809b] mb-1">
                <Ethereum size={14} className="text-[#38bdf8]" />
                <span className="text-[11px] font-sans">Your Contribution</span>
              </div>
              <span className="font-mono text-white font-semibold">
                {account ? `${formatEth(myContribution)} ETH` : "Connect wallet"}
              </span>
            </div>
          </div>
        </section>

        {/* Action Panel: Contribute & Withdraw */}
        <section className="bg-[#0b111e] border border-[#1b253b] rounded-lg p-6 sm:p-8 space-y-5">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="text-base font-bold text-white tracking-tight">Contribute to Campaign</h2>
              <p className="text-xs text-[#70809b] mt-0.5">ETH is locked directly in the Sepolia contract address.</p>
            </div>
          </div>

          {isActive ? (
            <div className="space-y-3">
              <div className="flex gap-2.5">
                <div className="relative flex-1">
                  <input
                    type="number"
                    step="0.001"
                    min="0.001"
                    placeholder="0.005"
                    value={contributionInput}
                    onChange={(e) => setContributionInput(e.target.value)}
                    disabled={txLoading}
                    className="w-full bg-[#0e1626] border border-[#22304d] rounded-md px-3.5 py-2.5 text-white font-mono text-sm focus:outline-none focus:border-[#38bdf8] transition-colors"
                  />
                  <span className="absolute right-3.5 top-1/2 -translate-y-1/2 text-xs font-mono text-[#70809b] pointer-events-none">
                    ETH
                  </span>
                </div>

                <button
                  disabled={txLoading}
                  onClick={handleContribute}
                  className="bg-[#38bdf8] hover:bg-[#0ea5e9] text-[#07090e] font-semibold text-xs px-5 py-2.5 rounded-md transition-colors cursor-pointer disabled:opacity-50 inline-flex items-center gap-1.5 shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#38bdf8]"
                >
                  <DirectSend size={15} />
                  {txLoading ? "Processing..." : account ? "Contribute ETH" : "Connect & Contribute"}
                </button>
              </div>

              {/* Quick Select Presets */}
              <div className="flex items-center gap-2 text-xs text-[#70809b]">
                <span className="text-[11px]">Quick presets:</span>
                {[0.001, 0.002, 0.005, 0.01].map((amt) => (
                  <button
                    key={amt}
                    type="button"
                    onClick={() => setContributionInput(amt.toString())}
                    className="py-1 px-2.5 bg-[#0e1626] hover:bg-[#142036] border border-[#1f2c46] hover:border-[#38bdf8]/40 rounded text-xs font-mono text-[#cbd5e1] transition-colors cursor-pointer"
                  >
                    {amt} ETH
                  </button>
                ))}
              </div>
            </div>
          ) : (
            <div className="p-4 bg-[#0e1626] border border-[#1b253b] rounded-md text-xs text-[#70809b] text-center font-mono">
              Campaign ended. No new contributions accepted.
            </div>
          )}

          {/* Owner Control Strip */}
          {isOwner && (
            <div className="pt-4 border-t border-[#182030] flex items-center justify-between flex-wrap gap-3">
              <div>
                <span className="text-xs font-bold text-white block">Owner Withdrawal</span>
                <p className="text-[11px] text-[#70809b]">Permitted once target is reached or duration has elapsed.</p>
              </div>
              <button
                onClick={handleWithdraw}
                disabled={txLoading || (!goalReached && isActive)}
                className="bg-[#7c3aed] hover:bg-[#6d28d9] disabled:opacity-30 disabled:cursor-not-allowed text-white text-xs font-semibold px-4 py-2 rounded-md transition-colors cursor-pointer"
              >
                Withdraw Raised Funds
              </button>
            </div>
          )}

          {/* Transaction Status Box */}
          {txStatus && (
            <div 
              role="status"
              className={`p-3 rounded-md border text-xs flex items-center gap-2.5 ${
                txType === "success"
                  ? "bg-emerald-950/40 border-emerald-800 text-emerald-200"
                  : txType === "error"
                  ? "bg-red-950/40 border-red-800 text-red-200"
                  : "bg-[#0e1626] border-[#22304d] text-[#cbd5e1]"
              }`}
            >
              {txType === "success" ? (
                <CheckCircle size={16} className="text-emerald-400 shrink-0" />
              ) : txType === "error" ? (
                <AlertCircle size={16} className="text-red-400 shrink-0" />
              ) : (
                <Clock size={16} className="text-[#38bdf8] shrink-0" />
              )}
              <span className="font-mono">{txStatus}</span>
            </div>
          )}
        </section>

        {/* Footer Technical Metadata */}
        <footer className="border-t border-[#182030] pt-6 text-xs text-[#70809b] space-y-2">
          <div className="flex items-center justify-between flex-wrap gap-2">
            <span>Contract Address:</span>
            <a
              href={`https://sepolia.etherscan.io/address/${CONTRACT_ADDRESS}`}
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-1.5 font-mono text-[#cbd5e1] hover:text-[#38bdf8] transition-colors"
            >
              <span>{CONTRACT_ADDRESS || "0x..."}</span>
              <Link2 size={12} />
            </a>
          </div>

          {campaignOwner && (
            <div className="flex items-center justify-between flex-wrap gap-2">
              <span>Creator / Owner:</span>
              <span className="font-mono text-[#cbd5e1]">{campaignOwner}</span>
            </div>
          )}
        </footer>

      </div>
    </div>
  );
}
