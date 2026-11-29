import { ethers } from "hardhat";

/**
 * @notice Deploys a standalone Crowdfunding campaign vault to the configured network.
 * @dev Pre-configures a 0.05 ETH goal with a 30-day funding deadline.
 */
async function main() {
  const GOAL = ethers.parseEther("0.05"); // 0.05 ETH target funding threshold
  const DURATION_DAYS = 30; // 30-day funding period

  const [deployer] = await ethers.getSigners();
  console.log("Deploying standalone Crowdfunding vault with account:", deployer.address);

  const Crowdfunding = await ethers.getContractFactory("Crowdfunding");
  const crowdfunding = await Crowdfunding.deploy(
    deployer.address,
    "CrowdChain Community Vault",
    "Autonomous crowdfunding vault on Ethereum Sepolia",
    GOAL,
    DURATION_DAYS
  );

  await crowdfunding.waitForDeployment();
  const address = await crowdfunding.getAddress();

  console.log("Crowdfunding deployed to:", address);
  console.log("Goal:", ethers.formatEther(GOAL), "ETH");
  console.log("Owner:", await crowdfunding.owner());
}

main().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
