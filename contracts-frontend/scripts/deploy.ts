import { ethers } from "hardhat";

async function main() {
  const GOAL = ethers.parseEther("0.05"); // 0.05 ETH goal for new campaign
  const DURATION_DAYS = 30;

  const Crowdfunding = await ethers.getContractFactory("Crowdfunding");
  const crowdfunding = await Crowdfunding.deploy(GOAL, DURATION_DAYS);

  await crowdfunding.waitForDeployment();
  const address = await crowdfunding.getAddress();

  console.log("Fresh Crowdfunding deployed to:", address);
  console.log("Goal:", ethers.formatEther(GOAL), "ETH");
  console.log("Owner:", await crowdfunding.owner());
}

main().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
