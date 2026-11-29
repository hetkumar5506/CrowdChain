import { ethers } from "hardhat";

/**
 * @notice CLI script for campaign creators to trigger fund withdrawals on Sepolia.
 * @dev Verifies that the caller matches contract owner and that funding conditions are met.
 */
async function main() {
  const contractAddress = process.env.CONTRACT_ADDRESS || "0x1e88890FF933F3193087C54E2d536111768bE865";
  const [signer] = await ethers.getSigners();
  const signerAddress = await signer.getAddress();
  
  console.log("-----------------------------------------");
  console.log("Interacting with vault contract:", contractAddress);
  console.log("Caller/Signer:", signerAddress);

  const Crowdfunding = await ethers.getContractFactory("Crowdfunding");
  const contract = Crowdfunding.attach(contractAddress) as any;

  const [owner, goal, deadline, totalRaised, withdrawn] = await Promise.all([
    contract.owner(),
    contract.goal(),
    contract.deadline(),
    contract.totalRaised(),
    contract.withdrawn()
  ]);

  const contractBalance = await ethers.provider.getBalance(contractAddress);
  const now = Math.floor(Date.now() / 1000);

  console.log("Owner on-chain:", owner);
  console.log("Goal:", ethers.formatEther(goal), "ETH");
  console.log("Total Raised:", ethers.formatEther(totalRaised), "ETH");
  console.log("Contract Escrow Balance:", ethers.formatEther(contractBalance), "ETH");
  console.log("Already Withdrawn?:", withdrawn);
  console.log("Deadline timestamp:", Number(deadline), "| Current timestamp:", now);
  console.log("Deadline passed?:", now >= Number(deadline));

  if (owner.toLowerCase() !== signerAddress.toLowerCase()) {
    console.error("ERROR: Signer is not the contract owner! Only owner can withdraw.");
    return;
  }

  if (withdrawn) {
    console.log("Funds have already been withdrawn from this contract.");
    return;
  }

  if (contractBalance === 0n) {
    console.log("Contract balance is 0 ETH. Nothing to withdraw.");
    return;
  }

  console.log("\nAttempting withdraw() transaction...");
  try {
    const tx = await contract.withdraw();
    console.log("Withdrawal tx broadcasted:", tx.hash);
    console.log("Waiting for confirmation on Sepolia...");
    await tx.wait();
    console.log("SUCCESS! Funds disbursed to your owner wallet:", signerAddress);
    const newBalance = await ethers.provider.getBalance(contractAddress);
    console.log("Remaining Contract Balance:", ethers.formatEther(newBalance), "ETH");
  } catch (err: any) {
    console.error("Withdraw reverted with message:", err.reason || err.message);
  }
}

main().catch((err) => {
  console.error(err);
  process.exitCode = 1;
});
