"use client";

import { useState, useEffect, useCallback } from "react";
import { ethers } from "ethers";
import { CONTRACT_ADDRESS, CONTRACT_ABI } from "@/lib/contract";
import { useTheme } from "next-themes";
import {
  Card,
  CardHeader,
  CardBody,
  CardFooter,
  Button,
  Input,
  Progress,
  Chip,
  Divider,
  Snippet,
  Tooltip,
} from "@heroui/react";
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
  Flash,
  Global,
} from "reicon-react";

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

export default function Home() {
  const { theme, setTheme } = useTheme();
  const [mounted, setMounted] = useState(false);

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

        setRaised(raisedEther);
        setGoal(goalEther);
        setPercentage(pct);
        setIsActive(progress.isActive);
        setGoalReached(progress.goalReached);
        setTimeLeft(Number(timeLeftBn));
        setCampaignOwner(ownerAddr);

        setDataLoading(false);
        return;
      } catch (err) {
        console.warn(`RPC ${rpc} error:`, err);
      }
    }

    if (typeof window !== "undefined" && window.ethereum) {
      try {
        const browserProvider = new ethers.BrowserProvider(window.ethereum);
        const contract = new ethers.Contract(CONTRACT_ADDRESS, CONTRACT_ABI, browserProvider);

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
      } catch (e) {
        console.error("Browser fallback error:", e);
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
        console.error("User data error:", err);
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

      setTxStatus("Broadcasting to Sepolia... awaiting block confirmation.");
      await tx.wait();
      setTxType("success");
      setTxStatus("Contribution confirmed on-chain! 🎉");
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
    setTxStatus("Confirm withdrawal in MetaMask...");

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
      setTxStatus("Funds released to owner address! 🎉");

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

  const toggleTheme = () => {
    setTheme(theme === "light" ? "dark" : "light");
  };

  return (
    <div className="min-h-screen transition-colors duration-200">
      <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-6">

        {/* HeroUI Header Navigation */}
        <header className="flex items-center justify-between p-4 bg-content1/80 backdrop-blur-md border border-divider rounded-2xl shadow-sm">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-primary/10 border border-primary/20 flex items-center justify-center text-primary">
              <Ethereum size={22} />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <span className="font-bold tracking-tight text-lg">CrowdChain</span>
                <Chip size="sm" color="primary" variant="flat" className="font-mono text-[10px]">
                  Sepolia
                </Chip>
              </div>
              <p className="text-xs text-default-500">Autonomous Ethereum Crowdfunding Protocol</p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            {/* Theme Toggle Button */}
            {mounted && (
              <Button
                isIconOnly
                variant="flat"
                size="sm"
                aria-label="Toggle Theme"
                onClick={toggleTheme}
                className="text-default-600 rounded-xl"
              >
                {theme === "light" ? "🌙" : "☀️"}
              </Button>
            )}

            {account ? (
              <div className="flex items-center gap-2 bg-content2 border border-divider px-3 py-1.5 rounded-xl text-xs font-mono">
                <span className="w-2 h-2 rounded-full bg-success animate-pulse" />
                <span>{account.slice(0, 6)}…{account.slice(-4)}</span>
                {isOwner && (
                  <Chip size="sm" color="warning" variant="flat" startContent={<Crown size={12} />} className="text-[10px] h-5">
                    Owner
                  </Chip>
                )}
              </div>
            ) : (
              <Button
                color="primary"
                size="sm"
                variant="shadow"
                onPress={connectWallet}
                startContent={<EmptyWallet size={16} />}
                className="font-semibold rounded-xl text-xs"
              >
                Connect Wallet
              </Button>
            )}
          </div>
        </header>

        {/* Network Warning Banner */}
        {isWrongNetwork && (
          <div className="flex items-center justify-between p-4 bg-danger-50 border border-danger-200 dark:bg-danger-950/40 dark:border-danger-800 rounded-xl text-danger-700 dark:text-danger-200 text-xs">
            <div className="flex items-center gap-2">
              <AlertCircle size={18} className="text-danger shrink-0" />
              <span>Wallet connected to an unsupported network. Please switch to Ethereum Sepolia.</span>
            </div>
            <Button
              color="danger"
              size="sm"
              onPress={switchNetwork}
              className="text-xs font-semibold"
            >
              Switch Chain
            </Button>
          </div>
        )}

        {/* Main Campaign Hero Card (HeroUI Card) */}
        <Card className="border border-divider shadow-md bg-content1 backdrop-blur-md rounded-2xl overflow-hidden">
          <CardHeader className="flex justify-between items-center pb-2 px-6 pt-6">
            <div className="flex items-center gap-2">
              <Flash size={16} className="text-primary" />
              <span className="text-xs font-semibold uppercase tracking-wider text-default-500">
                Verified Smart Contract Vault
              </span>
            </div>
            <Chip
              color={isActive ? "success" : "danger"}
              variant="flat"
              size="sm"
              className="font-semibold text-xs"
            >
              {isActive ? "Funding Active" : "Campaign Closed"}
            </Chip>
          </CardHeader>

          <CardBody className="px-6 py-4 space-y-6">
            {/* Raised Display */}
            <div className="p-5 bg-content2/60 border border-divider rounded-xl flex items-baseline justify-between flex-wrap gap-4">
              <div>
                <span className="text-xs text-default-500 uppercase tracking-wider block font-medium">
                  Total Value Raised
                </span>
                <div className="flex items-baseline gap-2 mt-1">
                  <span className="text-4xl sm:text-5xl font-extrabold font-mono tracking-tight text-foreground">
                    {dataLoading ? "..." : formatEth(raised)}
                  </span>
                  <span className="text-xl font-bold text-primary font-mono">ETH</span>
                </div>
              </div>
              <div className="text-right">
                <span className="text-xs text-default-500 uppercase tracking-wider block font-medium">
                  Target Goal
                </span>
                <span className="text-xl font-bold font-mono text-foreground mt-1 block">
                  {dataLoading ? "..." : `${formatEth(goal)} ETH`}
                </span>
              </div>
            </div>

            {/* HeroUI Progress Bar */}
            <div className="space-y-2">
              <div className="flex justify-between text-xs text-default-600 font-medium">
                <span>Funding Progress</span>
                <span className="font-bold font-mono">{percentage.toFixed(1)}%</span>
              </div>
              <Progress
                aria-label="Crowdfunding progress"
                value={Math.min(percentage, 100)}
                color={goalReached ? "success" : "primary"}
                className="h-3"
              />
              <div className="flex justify-between text-[11px] text-default-500">
                <span>0 ETH</span>
                <span>{goalReached ? "Target Achieved 🎉" : `${(100 - Math.min(percentage, 100)).toFixed(1)}% remaining`}</span>
                <span>{formatEth(goal)} ETH</span>
              </div>
            </div>

            {/* 3 Metric Tiles */}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div className="p-3.5 bg-content2/50 border border-divider rounded-xl flex items-center gap-3">
                <div className="p-2 rounded-lg bg-warning/10 text-warning">
                  <Clock size={18} />
                </div>
                <div>
                  <span className="text-[11px] text-default-500 block">Time Left</span>
                  <span className="text-xs font-bold font-mono text-foreground">
                    {formatCountdown(timeLeft)}
                  </span>
                </div>
              </div>

              <div className="p-3.5 bg-content2/50 border border-divider rounded-xl flex items-center gap-3">
                <div className="p-2 rounded-lg bg-success/10 text-success">
                  <ShieldCheck size={18} />
                </div>
                <div>
                  <span className="text-[11px] text-default-500 block">Security Guard</span>
                  <span className="text-xs font-bold font-mono text-success">
                    NonReentrant
                  </span>
                </div>
              </div>

              <div className="p-3.5 bg-content2/50 border border-divider rounded-xl flex items-center gap-3">
                <div className="p-2 rounded-lg bg-primary/10 text-primary">
                  <Global size={18} />
                </div>
                <div>
                  <span className="text-[11px] text-default-500 block">Consensus Chain</span>
                  <span className="text-xs font-bold font-mono text-foreground">
                    Sepolia (11155111)
                  </span>
                </div>
              </div>
            </div>

            {/* Contributor Balance Tile */}
            {account && (
              <div className="flex items-center justify-between p-4 bg-primary/5 border border-primary/20 rounded-xl">
                <span className="text-xs text-default-700">Your connected wallet contributions:</span>
                <Chip color="primary" variant="flat" className="font-mono font-bold text-xs">
                  {formatEth(myContribution)} ETH
                </Chip>
              </div>
            )}
          </CardBody>
        </Card>

        {/* Action Panel Card */}
        <Card className="border border-divider shadow-md bg-content1 rounded-2xl">
          <CardHeader className="px-6 pt-6 pb-2">
            <div>
              <h2 className="text-lg font-bold text-foreground">Support This Campaign</h2>
              <p className="text-xs text-default-500">
                Transactions transfer Sepolia ETH directly into the verified smart contract vault.
              </p>
            </div>
          </CardHeader>

          <CardBody className="px-6 py-4 space-y-4">
            {isActive ? (
              <div className="space-y-3">
                <div className="flex gap-2.5 items-center">
                  <Input
                    type="number"
                    step="0.001"
                    min="0.001"
                    placeholder="0.01"
                    value={contributionInput}
                    onValueChange={setContributionInput}
                    disabled={txLoading}
                    endContent={<span className="text-xs font-mono font-semibold text-default-400">ETH</span>}
                    className="flex-1"
                    variant="bordered"
                  />

                  <Button
                    color="primary"
                    variant="solid"
                    onPress={handleContribute}
                    isLoading={txLoading}
                    startContent={!txLoading && <DirectSend size={16} />}
                    className="font-bold text-xs px-6 min-w-[140px] rounded-xl h-10 shadow-sm"
                  >
                    {account ? "Contribute" : "Connect & Sign"}
                  </Button>
                </div>

                {/* Quick Preset Buttons */}
                <div className="flex items-center gap-2 text-xs text-default-500 flex-wrap">
                  <span className="text-[11px]">Quick presets:</span>
                  {[0.005, 0.01, 0.015, 0.03].map((amt) => (
                    <Button
                      key={amt}
                      size="sm"
                      variant="flat"
                      onPress={() => setContributionInput(amt.toString())}
                      className="h-7 px-2.5 text-xs font-mono rounded-lg"
                    >
                      {amt} ETH
                    </Button>
                  ))}
                </div>
              </div>
            ) : (
              <div className="p-4 bg-content2 border border-divider rounded-xl text-center text-xs text-default-500 font-mono">
                Campaign deadline has passed or funds have been withdrawn.
              </div>
            )}

            {/* Owner Control Section */}
            {isOwner && (
              <>
                <Divider className="my-2" />
                <div className="flex items-center justify-between flex-wrap gap-3 pt-2">
                  <div>
                    <span className="text-xs font-bold text-foreground flex items-center gap-1.5">
                      <Crown size={14} className="text-warning" />
                      Owner Withdrawal Control
                    </span>
                    <p className="text-[11px] text-default-500 mt-0.5">
                      Release all raised funds once the target goal is met or the deadline has expired.
                    </p>
                  </div>
                  <Button
                    color="secondary"
                    variant="flat"
                    onPress={handleWithdraw}
                    isLoading={txLoading}
                    isDisabled={txLoading || (!goalReached && isActive)}
                    className="font-bold text-xs rounded-xl"
                  >
                    Withdraw Funds
                  </Button>
                </div>
              </>
            )}

            {/* Transaction Alert / Notification */}
            {txStatus && (
              <div
                className={`p-3.5 rounded-xl border text-xs flex items-center gap-2.5 mt-2 ${
                  txType === "success"
                    ? "bg-success-50 border-success-200 text-success-800 dark:bg-success-950/40 dark:border-success-800 dark:text-success-200"
                    : txType === "error"
                    ? "bg-danger-50 border-danger-200 text-danger-800 dark:bg-danger-950/40 dark:border-danger-800 dark:text-danger-200"
                    : "bg-primary-50 border-primary-200 text-primary-800 dark:bg-primary-950/40 dark:border-primary-800 dark:text-primary-200"
                }`}
              >
                {txType === "success" ? (
                  <CheckCircle size={18} className="text-success shrink-0" />
                ) : txType === "error" ? (
                  <AlertCircle size={18} className="text-danger shrink-0" />
                ) : (
                  <Clock size={18} className="text-primary shrink-0" />
                )}
                <span className="font-mono">{txStatus}</span>
              </div>
            )}
          </CardBody>

          <CardFooter className="px-6 py-4 bg-content2/40 border-t border-divider flex items-center justify-between flex-wrap gap-2 text-xs text-default-500">
            <div className="flex items-center gap-2 flex-wrap">
              <span>Contract:</span>
              <Snippet
                size="sm"
                variant="flat"
                color="default"
                symbol=""
                className="font-mono text-xs py-1"
              >
                {CONTRACT_ADDRESS || "0x..."}
              </Snippet>
              {campaignOwner && (
                <span className="text-[11px] text-default-400 font-mono ml-2">
                  Creator: {campaignOwner.slice(0, 6)}…{campaignOwner.slice(-4)}
                </span>
              )}
            </div>
            <Tooltip content="Open contract on Sepolia Etherscan">
              <a
                href={`https://sepolia.etherscan.io/address/${CONTRACT_ADDRESS}`}
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-1 text-primary hover:underline font-medium"
              >
                <span>View on Explorer</span>
                <Link2 size={13} />
              </a>
            </Tooltip>
          </CardFooter>
        </Card>

        {/* Footer Meta */}
        <footer className="pt-2 text-center text-xs text-default-400 space-y-1">
          <p>Built with Solidity • Hardhat • ethers.js • Next.js • HeroUI</p>
          <p className="text-[11px] text-default-400">
            Need Sepolia ETH? Request tokens from{" "}
            <a
              href="https://www.alchemy.com/faucets/ethereum-sepolia"
              target="_blank"
              rel="noreferrer"
              className="text-primary hover:underline"
            >
              Alchemy Faucet
            </a>.
          </p>
        </footer>

      </div>
    </div>
  );
}
