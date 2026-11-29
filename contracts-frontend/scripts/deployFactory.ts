import { ethers } from "hardhat";

/**
 * @notice Deploys CrowdfundingFactory and provisions the initial Genesis campaign vault on Sepolia.
 */
async function main() {
  const [deployer] = await ethers.getSigners();
  console.log("-----------------------------------------");
  console.log("Deploying CrowdfundingFactory with account:", deployer.address);

  // 1. Deploy Factory Registry
  const CrowdfundingFactory = await ethers.getContractFactory("CrowdfundingFactory");
  const factory = await CrowdfundingFactory.deploy();
  await factory.waitForDeployment();

  const factoryAddress = await factory.getAddress();
  console.log("CrowdfundingFactory deployed to:", factoryAddress);

  // 2. Provision Genesis Campaign through Factory
  console.log("Creating Genesis Campaign...");
  const GOAL = ethers.parseEther("0.05");
  const DURATION_DAYS = 30;

  const tx = await factory.createCampaign(
    "CrowdChain Protocol Genesis",
    "First decentralized community crowdfunding campaign powered by autonomous factory protocol.",
    GOAL,
    DURATION_DAYS
  );
  await tx.wait();

  const all = await factory.getAllCampaigns();
  console.log("Genesis Campaign Deployed to:", all[0].campaignAddress);
  console.log("Goal:", ethers.formatEther(all[0].goal), "ETH");
  console.log("Duration:", all[0].durationDays.toString(), "days");
  console.log("-----------------------------------------");
}

main().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
