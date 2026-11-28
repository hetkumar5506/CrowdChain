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
  Flash,
  Crown,
  Global,
  Money,
} from "reicon-react";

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
    setTxStatus("Please confirm the transaction in MetaMask...");

    try {
      const writableContract = new ethers.Contract(
        CONTRACT_ADDRESS,
        CONTRACT_ABI,
        signer
      );

      const tx = await writableContract.contribute({
        value: ethers.parseEther(contributionInput),
      });

      setTxStatus("Transaction broadcasting to Sepolia... awaiting confirmation.");
      await tx.wait();
      setTxType("success");
      setTxStatus("🎉 Contribution confirmed on-chain!");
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
      setTxStatus("🎉 Funds transferred to your owner wallet!");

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
    <div className="min-h-screen bg-[#07090e] text-[#f1f3f7] selection:bg-amber-500/30 selection:text-amber-200 antialiased font-mono">
      {/* Subtle Grid Background */}
      <div 
        className="fixed inset-0 pointer-events-none opacity-20"
        style={{
          backgroundImage: `radial-gradient(circle at 1px 1px, #1e293b 1px, transparent 0)`,
          backgroundSize: "24px 24px",
        }}
      />

      <div className="relative max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-6">
        {/* Navigation Bar / Terminal Header */}
        <header className="flex items-center justify-between border-b border-[#1b2234] pb-5">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-lg bg-[#0e1422] border border-[#232e48] flex items-center justify-center text-amber-400 shadow-inner">
              <Ethereum size={22} />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <span className="text-base font-bold tracking-tight text-white uppercase">
                  CrowdChain
                </span>
                <span className="px-1.5 py-0.5 rounded text-[10px] bg-amber-400/10 text-amber-300 border border-amber-400/20 font-bold">
                  v1.0 • Sepolia
                </span>
              </div>
              <p className="text-[11px] text-[#6b7b98] font-sans">
                Trustless On-Chain Funding Protocol
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            {account ? (
              <div className="flex items-center gap-2.5 bg-[#0e1422] border border-[#232e48] px-3.5 py-2 rounded-lg text-xs">
                <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
                <span className="font-mono text-gray-300">
                  {account.slice(0, 6)}…{account.slice(-4)}
                </span>
                {isOwner && (
                  <span className="inline-flex items-center gap-1 text-[10px] text-amber-300 bg-amber-400/10 border border-amber-400/20 px-1.5 py-0.5 rounded font-semibold uppercase">
                    <Crown size={11} /> Owner
                  </span>
                )}
              </div>
            ) : (
              <button
                onClick={connectWallet}
                className="inline-flex items-center gap-2 bg-[#f1f3f7] hover:bg-white text-[#07090e] px-4 py-2 rounded-lg font-bold text-xs uppercase tracking-wider transition cursor-pointer active:scale-95 shadow-sm"
              >
                <EmptyWallet size={16} />
                Connect Wallet
              </button>
            )}
          </div>
        </header>

        {/* Network Warning Banner */}
        {isWrongNetwork && (
          <div className="flex items-center justify-between p-3.5 bg-red-950/40 border border-red-800/60 rounded-xl text-red-200 text-xs">
            <div className="flex items-center gap-2">
              <AlertCircle size={18} className="text-red-400 shrink-0" />
              <span>Wallet connected to an unsupported network. Please switch to Sepolia testnet.</span>
            </div>
            <button
              onClick={switchNetwork}
              className="bg-red-600 hover:bg-red-500 text-white font-bold px-3 py-1.5 rounded-lg text-[11px] cursor-pointer"
            >
              Switch Chain
            </button>
          </div>
        )}

        {/* Main Protocol Dashboard */}
        <div className="grid grid-cols-1 md:grid-cols-12 gap-5">
          {/* Main Campaign Panel (8 Cols) */}
          <div className="md:col-span-8 bg-[#0c101a] border border-[#1b2234] rounded-2xl p-6 space-y-6 shadow-xl relative overflow-hidden">
            {/* Top Status Strip */}
            <div className="flex items-center justify-between text-xs">
              <div className="flex items-center gap-2 text-[#7f8fa4]">
                <Flash size={14} className="text-amber-400" />
                <span className="text-[11px] uppercase tracking-wider">Active Pool #001</span>
              </div>
              <span className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-semibold border ${
                isActive 
                  ? "bg-emerald-400/10 text-emerald-400 border-emerald-400/20"
                  : "bg-red-400/10 text-red-400 border-red-400/20"
              }`}>
                <span className={`w-1.5 h-1.5 rounded-full ${isActive ? "bg-emerald-400" : "bg-red-400"}`} />
                {isActive ? "ACCEPTING CONTRIBUTIONS" : "POOL CLOSED"}
              </span>
            </div>

            {/* Raised Numbers */}
            <div className="space-y-1">
              <span className="text-xs text-[#6b7b98] uppercase tracking-wider block font-sans">
                Total Value Locked
              </span>
              <div className="flex items-baseline gap-2.5">
                <span className="text-4xl sm:text-5xl font-extrabold tracking-tight text-white font-mono">
                  {dataLoading ? "..." : formatEth(raised)}
                </span>
                <span className="text-xl font-bold text-amber-400">ETH</span>
                <span className="text-sm text-[#6b7b98] ml-auto font-sans">
                  Target: <strong className="text-white font-mono">{formatEth(goal)} ETH</strong>
                </span>
              </div>
            </div>

            {/* Custom Technical Progress Bar */}
            <div className="space-y-2">
              <div className="w-full bg-[#161d2d] h-3 rounded-full overflow-hidden p-0.5 border border-[#222c42]">
                <div
                  className="h-full bg-gradient-to-r from-amber-500 via-amber-400 to-emerald-400 rounded-full transition-all duration-700 ease-out"
                  style={{ width: `${Math.min(percentage, 100)}%` }}
                />
              </div>
              <div className="flex justify-between text-[11px] text-[#6b7b98] font-sans">
                <span>{percentage.toFixed(1)}% funded</span>
                <span>{goalReached ? "Goal reached (100%+)" : `${(100 - Math.min(percentage, 100)).toFixed(1)}% to completion`}</span>
              </div>
            </div>

            {/* 3 Metric Tiles */}
            <div className="grid grid-cols-3 gap-3 pt-2">
              <div className="bg-[#111726] border border-[#1b2438] p-3.5 rounded-xl text-center">
                <Clock size={16} className="mx-auto text-amber-400 mb-1" />
                <span className="text-[10px] text-[#6b7b98] uppercase block">Countdown</span>
                <span className="text-xs font-bold text-gray-200 mt-0.5 block font-mono">
                  {formatCountdown(timeLeft)}
                </span>
              </div>

              <div className="bg-[#111726] border border-[#1b2438] p-3.5 rounded-xl text-center">
                <ShieldCheck size={16} className="mx-auto text-emerald-400 mb-1" />
                <span className="text-[10px] text-[#6b7b98] uppercase block">Audit Guard</span>
                <span className="text-xs font-bold text-emerald-400 mt-0.5 block font-mono">
                  NonReentrant
                </span>
              </div>

              <div className="bg-[#111726] border border-[#1b2438] p-3.5 rounded-xl text-center">
                <Global size={16} className="mx-auto text-blue-400 mb-1" />
                <span className="text-[10px] text-[#6b7b98] uppercase block">Consensus</span>
                <span className="text-xs font-bold text-gray-200 mt-0.5 block font-mono">
                  11155111
                </span>
              </div>
            </div>

            {/* Contributor Balance Tile */}
            {account && (
              <div className="flex items-center justify-between p-3.5 bg-[#101728] border border-[#1d273d] rounded-xl text-xs">
                <span className="text-[#8e9cb2] font-sans">Your wallet contribution:</span>
                <span className="font-bold text-amber-300 font-mono text-sm">
                  {formatEth(myContribution)} ETH
                </span>
              </div>
            )}
          </div>

          {/* Action Terminal Sidebar (4 Cols) */}
          <div className="md:col-span-4 space-y-4">
            <div className="bg-[#0c101a] border border-[#1b2234] rounded-2xl p-5 space-y-4 shadow-xl">
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold uppercase tracking-wider text-white">
                  Send Contribution
                </span>
                <Money size={16} className="text-amber-400" />
              </div>

              {isActive ? (
                <div className="space-y-3">
                  <div className="space-y-1.5">
                    <label className="text-[11px] text-[#6b7b98] block font-sans" htmlFor="eth-input">
                      Amount in Sepolia ETH
                    </label>
                    <div className="relative">
                      <input
                        id="eth-input"
                        type="number"
                        step="0.001"
                        min="0.001"
                        placeholder="0.005"
                        value={contributionInput}
                        onChange={(e) => setContributionInput(e.target.value)}
                        disabled={txLoading}
                        className="w-full bg-[#111726] border border-[#232e48] rounded-xl px-3.5 py-2.5 text-white font-mono text-sm focus:outline-none focus:border-amber-400 transition"
                      />
                      <span className="absolute right-3 top-1/2 -translate-y-1/2 text-xs font-bold text-[#6b7b98]">
                        ETH
                      </span>
                    </div>
                  </div>

                  {/* Preset quick buttons */}
                  <div className="grid grid-cols-4 gap-1.5">
                    {[0.001, 0.002, 0.005, 0.01].map((amt) => (
                      <button
                        key={amt}
                        type="button"
                        onClick={() => setContributionInput(amt.toString())}
                        className="py-1 px-1 bg-[#141b2c] hover:bg-[#1e273e] border border-[#232e48] rounded text-[10px] text-gray-300 transition font-mono cursor-pointer"
                      >
                        {amt}
                      </button>
                    ))}
                  </div>

                  <button
                    disabled={txLoading}
                    onClick={handleContribute}
                    className="w-full mt-2 inline-flex items-center justify-center gap-2 bg-gradient-to-r from-amber-500 to-amber-600 hover:from-amber-400 hover:to-amber-500 text-black font-bold py-2.5 px-4 rounded-xl text-xs uppercase tracking-wider shadow-lg shadow-amber-500/10 transition cursor-pointer disabled:opacity-50"
                  >
                    <DirectSend size={15} />
                    {txLoading ? "Processing..." : account ? "Contribute" : "Connect & Sign"}
                  </button>
                </div>
              ) : (
                <div className="p-3 bg-[#111726] border border-[#1e273e] rounded-xl text-center text-xs text-[#6b7b98]">
                  Pool completed.
                </div>
              )}

              {/* Owner Action Block */}
              {isOwner && (
                <div className="pt-3 border-t border-[#1b2234] space-y-2">
                  <div className="flex items-center gap-1.5 text-xs text-purple-300 font-bold uppercase">
                    <Crown size={13} />
                    Owner Controls
                  </div>
                  <p className="text-[10px] text-[#6b7b98] leading-relaxed font-sans">
                    Release pool funds to the creator wallet when target or deadline criteria are satisfied.
                  </p>
                  <button
                    onClick={handleWithdraw}
                    disabled={txLoading || (!goalReached && isActive)}
                    className="w-full bg-purple-600 hover:bg-purple-500 disabled:opacity-30 disabled:cursor-not-allowed text-white font-bold py-2 px-3 rounded-xl text-xs uppercase tracking-wider transition cursor-pointer"
                  >
                    Withdraw Funds
                  </button>
                </div>
              )}
            </div>

            {/* Transaction Status Box */}
            {txStatus && (
              <div className={`p-3.5 rounded-xl border text-xs leading-relaxed flex items-start gap-2.5 ${
                txType === "success"
                  ? "bg-emerald-950/40 border-emerald-800 text-emerald-200"
                  : txType === "error"
                  ? "bg-red-950/40 border-red-800 text-red-200"
                  : "bg-blue-950/40 border-blue-800 text-blue-200"
              }`}>
                {txType === "success" ? (
                  <CheckCircle size={16} className="text-emerald-400 shrink-0 mt-0.5" />
                ) : txType === "error" ? (
                  <AlertCircle size={16} className="text-red-400 shrink-0 mt-0.5" />
                ) : (
                  <Flash size={16} className="text-amber-400 shrink-0 mt-0.5 animate-spin" />
                )}
                <div>
                  <span className="font-bold block uppercase text-[10px] tracking-wider mb-0.5">
                    {txType === "success" ? "Confirmed" : txType === "error" ? "Reverted" : "Broadcasting"}
                  </span>
                  <span>{txStatus}</span>
                </div>
              </div>
            )}
          </div>
        </div>

        {/* Footer Technical Metadata */}
        <footer className="border-t border-[#1b2234] pt-5 text-[11px] text-[#55637d] space-y-2">
          <div className="flex items-center justify-between flex-wrap gap-2">
            <span className="font-sans">Smart Contract (Etherscan Verified):</span>
            <a
              href={`https://sepolia.etherscan.io/address/${CONTRACT_ADDRESS}`}
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-1.5 text-gray-400 hover:text-amber-400 transition"
            >
              <span>{CONTRACT_ADDRESS || "0x..."}</span>
              <Link2 size={12} />
            </a>
          </div>

          {campaignOwner && (
            <div className="flex items-center justify-between flex-wrap gap-2">
              <span className="font-sans">Contract Creator / Beneficiary:</span>
              <span className="text-gray-400">{campaignOwner}</span>
            </div>
          )}

          <div className="text-[10px] text-[#424e65] pt-1 font-sans">
            Free Sepolia testnet ETH faucets available at{" "}
            <a
              href="https://www.alchemy.com/faucets/ethereum-sepolia"
              target="_blank"
              rel="noreferrer"
              className="text-amber-400/80 hover:underline"
            >
              Alchemy Faucet
            </a>{" "}
            and{" "}
            <a
              href="https://sepoliafaucet.com"
              target="_blank"
              rel="noreferrer"
              className="text-amber-400/80 hover:underline"
            >
              SepoliaFaucet
            </a>.
          </div>
        </footer>
      </div>
    </div>
  );
}
