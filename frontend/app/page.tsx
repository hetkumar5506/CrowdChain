"use client";

import { useState, useEffect, useCallback } from "react";
import { ethers } from "ethers";
import { CONTRACT_ADDRESS, CONTRACT_ABI } from "@/lib/contract";
import {
  Card,
  CardHeader,
  CardTitle,
  CardDescription,
  CardContent,
} from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import { Separator } from "@/components/ui/separator";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import {
  Wallet,
  TrendingUp,
  Clock,
  CheckCircle2,
  AlertCircle,
  ExternalLink,
  ShieldCheck,
  Coins,
  ArrowRight,
  Sparkles,
} from "lucide-react";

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

      setTxStatus("Transaction submitted! Waiting for block confirmation...");
      await tx.wait();
      setTxType("success");
      setTxStatus("🎉 Contribution recorded on Sepolia blockchain!");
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
      setTxStatus("🎉 Funds successfully transferred to your owner wallet!");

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
    <div className="min-h-screen bg-gradient-to-b from-gray-950 via-gray-900 to-black text-gray-100 antialiased py-8 px-4 sm:px-6 lg:px-8">
      <div className="max-w-3xl mx-auto space-y-6">
        {/* Navigation Bar */}
        <header className="flex items-center justify-between p-4 bg-gray-900/60 backdrop-blur-md border border-gray-800 rounded-2xl shadow-lg">
          <div className="flex items-center gap-3">
            <div className="p-2.5 rounded-xl bg-blue-600/10 border border-blue-500/20 text-blue-400">
              <Sparkles className="w-5 h-5" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h1 className="text-xl font-bold tracking-tight text-white">CrowdChain</h1>
                <Badge variant="outline" className="border-blue-500/30 text-blue-400 text-[10px] font-mono">
                  Sepolia
                </Badge>
              </div>
              <p className="text-xs text-gray-400">Decentralized Trustless Crowdfunding</p>
            </div>
          </div>

          <div>
            {account ? (
              <div className="flex items-center gap-2 bg-gray-800/80 border border-gray-700/60 px-3 py-1.5 rounded-xl text-xs">
                <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
                <span className="font-mono text-gray-200">
                  {account.slice(0, 6)}...{account.slice(-4)}
                </span>
                {isOwner && (
                  <Badge variant="secondary" className="bg-emerald-950 text-emerald-400 border border-emerald-800 text-[10px] px-1.5 py-0">
                    Owner
                  </Badge>
                )}
              </div>
            ) : (
              <Button
                onClick={connectWallet}
                className="bg-blue-600 hover:bg-blue-500 text-white shadow-md shadow-blue-600/20 rounded-xl text-xs font-semibold gap-2"
              >
                <Wallet className="w-3.5 h-3.5" />
                Connect Wallet
              </Button>
            )}
          </div>
        </header>

        {/* Network Error Alert */}
        {isWrongNetwork && (
          <Alert variant="destructive" className="bg-amber-950/70 border-amber-800 text-amber-200">
            <AlertCircle className="h-4 w-4 text-amber-400" />
            <AlertTitle className="text-amber-300 font-semibold">Wrong Network Detected</AlertTitle>
            <AlertDescription className="flex items-center justify-between text-xs mt-1">
              <span>Please switch your wallet network to Ethereum Sepolia to interact.</span>
              <Button
                variant="outline"
                size="sm"
                onClick={switchNetwork}
                className="border-amber-600 bg-amber-900/60 hover:bg-amber-800 text-white text-xs ml-4"
              >
                Switch to Sepolia
              </Button>
            </AlertDescription>
          </Alert>
        )}

        {/* Main Campaign Hero Card */}
        <Card className="bg-gray-900/80 border-gray-800/80 backdrop-blur shadow-2xl rounded-2xl overflow-hidden">
          <CardHeader className="pb-4">
            <div className="flex items-center justify-between">
              <Badge variant="outline" className="border-gray-700 text-gray-400 font-normal text-xs uppercase tracking-wider">
                Active Campaign
              </Badge>
              <Badge
                className={
                  isActive
                    ? "bg-emerald-500/10 text-emerald-400 border-emerald-500/20"
                    : "bg-red-500/10 text-red-400 border-red-500/20"
                }
              >
                {isActive ? "Funding Open" : "Completed"}
              </Badge>
            </div>
            <CardTitle className="text-2xl font-extrabold text-white pt-2">
              CrowdChain Community Fund
            </CardTitle>
            <CardDescription className="text-gray-400 text-xs">
              Direct smart-contract contribution with transparent on-chain accounting and guaranteed release rules.
            </CardDescription>
          </CardHeader>

          <CardContent className="space-y-6">
            {/* Amount Stats */}
            <div className="flex items-baseline justify-between p-4 bg-gray-950/60 border border-gray-800/60 rounded-xl">
              <div>
                <span className="text-xs text-gray-400 font-medium block">Total Raised</span>
                <div className="flex items-baseline gap-1.5 mt-0.5">
                  <span className="text-3xl font-extrabold text-white">
                    {dataLoading ? "..." : formatEth(raised)}
                  </span>
                  <span className="text-sm font-semibold text-blue-400">ETH</span>
                </div>
              </div>
              <div className="text-right">
                <span className="text-xs text-gray-400 font-medium block">Target Goal</span>
                <span className="text-lg font-bold text-gray-200 mt-0.5 block">
                  {formatEth(goal)} ETH
                </span>
              </div>
            </div>

            {/* Progress Bar Component */}
            <div className="space-y-2">
              <div className="flex justify-between text-xs text-gray-400">
                <span className="flex items-center gap-1 font-medium">
                  <TrendingUp className="w-3.5 h-3.5 text-blue-400" />
                  Progress
                </span>
                <span className="font-bold text-gray-200">{percentage.toFixed(1)}%</span>
              </div>
              <Progress
                value={Math.min(percentage, 100)}
                className="h-3 bg-gray-800"
              />
            </div>

            {/* Metric Pills */}
            <div className="grid grid-cols-3 gap-3 pt-2">
              <div className="p-3 bg-gray-950/40 border border-gray-800/60 rounded-xl text-center">
                <Clock className="w-4 h-4 mx-auto mb-1 text-gray-400" />
                <span className="text-[11px] text-gray-400 block">Remaining</span>
                <span className="text-xs font-semibold text-gray-200">
                  {formatCountdown(timeLeft)}
                </span>
              </div>
              <div className="p-3 bg-gray-950/40 border border-gray-800/60 rounded-xl text-center">
                <ShieldCheck className="w-4 h-4 mx-auto mb-1 text-gray-400" />
                <span className="text-[11px] text-gray-400 block">Security</span>
                <span className="text-xs font-semibold text-emerald-400">ReentrancyGuard</span>
              </div>
              <div className="p-3 bg-gray-950/40 border border-gray-800/60 rounded-xl text-center">
                <Coins className="w-4 h-4 mx-auto mb-1 text-gray-400" />
                <span className="text-[11px] text-gray-400 block">Target Status</span>
                <span className="text-xs font-semibold text-gray-200">
                  {goalReached ? "Goal Met 🎉" : "In Progress"}
                </span>
              </div>
            </div>

            {/* Personal Contribution Banner */}
            {account && (
              <div className="flex items-center justify-between p-3.5 bg-blue-950/20 border border-blue-800/30 rounded-xl text-xs">
                <span className="text-gray-300">Your total contributions:</span>
                <Badge variant="outline" className="border-blue-500/40 text-blue-300 font-mono text-xs">
                  {formatEth(myContribution)} ETH
                </Badge>
              </div>
            )}
          </CardContent>
        </Card>

        {/* Contribution Action Card */}
        <Card className="bg-gray-900/80 border-gray-800/80 backdrop-blur shadow-2xl rounded-2xl">
          <CardHeader className="pb-3">
            <CardTitle className="text-lg font-bold text-white flex items-center gap-2">
              <Coins className="w-4 h-4 text-emerald-400" />
              Contribute Sepolia ETH
            </CardTitle>
            <CardDescription className="text-xs text-gray-400">
              Funds will be sent directly to the verified smart contract address.
            </CardDescription>
          </CardHeader>

          <CardContent className="space-y-4">
            {isActive ? (
              <div className="space-y-3">
                <div className="flex gap-2">
                  <div className="relative flex-1">
                    <Input
                      type="number"
                      step="0.001"
                      min="0.001"
                      placeholder="0.005"
                      value={contributionInput}
                      onChange={(e) => setContributionInput(e.target.value)}
                      disabled={txLoading}
                      className="bg-gray-950/80 border-gray-700 text-white font-mono placeholder:text-gray-600 focus-visible:ring-emerald-500 pr-12 rounded-xl"
                    />
                    <span className="absolute right-3.5 top-1/2 -translate-y-1/2 text-xs font-semibold text-gray-500 pointer-events-none">
                      ETH
                    </span>
                  </div>

                  <Button
                    onClick={handleContribute}
                    disabled={txLoading}
                    className="bg-emerald-600 hover:bg-emerald-500 text-white font-semibold rounded-xl px-5 text-xs shadow-lg shadow-emerald-600/20 gap-1.5"
                  >
                    {txLoading ? (
                      "Processing..."
                    ) : account ? (
                      <>
                        Contribute <ArrowRight className="w-3.5 h-3.5" />
                      </>
                    ) : (
                      "Connect & Contribute"
                    )}
                  </Button>
                </div>

                {/* Quick Presets */}
                <div className="flex items-center gap-2 text-xs text-gray-400">
                  <span className="text-[11px]">Quick select:</span>
                  {[0.001, 0.002, 0.005, 0.01].map((amt) => (
                    <Button
                      key={amt}
                      variant="outline"
                      size="sm"
                      onClick={() => setContributionInput(amt.toString())}
                      className="h-6 px-2 text-[10px] bg-gray-950/60 border-gray-800 hover:border-gray-700 text-gray-300 rounded-lg"
                    >
                      {amt} ETH
                    </Button>
                  ))}
                </div>
              </div>
            ) : (
              <div className="p-4 bg-gray-950 border border-gray-800 rounded-xl text-center text-xs text-gray-400">
                This campaign has concluded and is no longer accepting contributions.
              </div>
            )}

            {/* Owner Withdraw Action */}
            {isOwner && (
              <div className="pt-4 mt-2 border-t border-gray-800/80">
                <div className="flex items-center justify-between flex-wrap gap-3">
                  <div>
                    <h3 className="text-xs font-bold text-white flex items-center gap-1.5">
                      <ShieldCheck className="w-3.5 h-3.5 text-purple-400" />
                      Owner Control Panel
                    </h3>
                    <p className="text-[11px] text-gray-400 mt-0.5">
                      Release all raised funds to your owner wallet when target or deadline is met.
                    </p>
                  </div>
                  <Button
                    onClick={handleWithdraw}
                    disabled={txLoading || (!goalReached && isActive)}
                    className="bg-purple-600 hover:bg-purple-500 text-white font-semibold text-xs rounded-xl shadow-md shadow-purple-600/20"
                  >
                    Withdraw Funds
                  </Button>
                </div>
              </div>
            )}

            {/* Transaction Alert / Status */}
            {txStatus && (
              <Alert
                className={`mt-4 rounded-xl border ${
                  txType === "success"
                    ? "bg-emerald-950/50 border-emerald-800 text-emerald-200"
                    : txType === "error"
                    ? "bg-red-950/50 border-red-800 text-red-200"
                    : "bg-blue-950/50 border-blue-800 text-blue-200"
                }`}
              >
                {txType === "success" ? (
                  <CheckCircle2 className="h-4 w-4 text-emerald-400" />
                ) : txType === "error" ? (
                  <AlertCircle className="h-4 w-4 text-red-400" />
                ) : (
                  <Clock className="h-4 w-4 text-blue-400" />
                )}
                <AlertTitle className="text-xs font-semibold">Transaction Status</AlertTitle>
                <AlertDescription className="text-xs mt-0.5">{txStatus}</AlertDescription>
              </Alert>
            )}
          </CardContent>
        </Card>

        {/* Footer Meta & Explorer Links */}
        <footer className="text-xs text-gray-500 space-y-2.5 pt-2">
          <Separator className="bg-gray-800/60" />
          <div className="flex items-center justify-between flex-wrap gap-2 pt-2">
            <span>Verified Smart Contract:</span>
            <a
              href={`https://sepolia.etherscan.io/address/${CONTRACT_ADDRESS}`}
              target="_blank"
              rel="noreferrer"
              className="font-mono text-gray-300 hover:text-white flex items-center gap-1 transition"
            >
              {CONTRACT_ADDRESS ? `${CONTRACT_ADDRESS.slice(0, 10)}...${CONTRACT_ADDRESS.slice(-8)}` : "Not Configured"}
              <ExternalLink className="w-3 h-3 text-gray-400" />
            </a>
          </div>

          {campaignOwner && (
            <div className="flex items-center justify-between flex-wrap gap-2">
              <span>Beneficiary / Creator:</span>
              <span className="font-mono text-gray-400">
                {campaignOwner.slice(0, 10)}...{campaignOwner.slice(-8)}
              </span>
            </div>
          )}

          <div className="text-[11px] text-gray-500 pt-1">
            Need Sepolia ETH? Request from{" "}
            <a
              href="https://www.alchemy.com/faucets/ethereum-sepolia"
              target="_blank"
              rel="noreferrer"
              className="text-blue-400 hover:underline"
            >
              Alchemy Faucet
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
    </div>
  );
}
