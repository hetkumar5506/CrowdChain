import { expect } from "chai";
import { ethers } from "hardhat";
import { Crowdfunding } from "../typechain-types";
import { HardhatEthersSigner } from "@nomicfoundation/hardhat-ethers/signers";

describe("Crowdfunding", function () {
  let crowdfunding: Crowdfunding;
  let owner: HardhatEthersSigner;
  let addr1: HardhatEthersSigner;
  let addr2: HardhatEthersSigner;

  const GOAL = ethers.parseEther("1"); // 1 ETH
  const DURATION_DAYS = 7;

  beforeEach(async function () {
    [owner, addr1, addr2] = await ethers.getSigners();
    const CrowdfundingFactory = await ethers.getContractFactory("Crowdfunding");
    crowdfunding = (await CrowdfundingFactory.deploy(GOAL, DURATION_DAYS)) as unknown as Crowdfunding;
    await crowdfunding.waitForDeployment();
  });

  it("Should set the right owner, goal and deadline", async function () {
    expect(await crowdfunding.owner()).to.equal(owner.address);
    expect(await crowdfunding.goal()).to.equal(GOAL);
  });

  it("Should accept contributions", async function () {
    await crowdfunding.connect(addr1).contribute({ value: ethers.parseEther("0.3") });
    expect(await crowdfunding.totalRaised()).to.equal(ethers.parseEther("0.3"));
    expect(await crowdfunding.getContribution(addr1.address)).to.equal(ethers.parseEther("0.3"));
  });

  it("Should allow owner to withdraw after goal reached", async function () {
    await crowdfunding.connect(addr1).contribute({ value: ethers.parseEther("1.2") });
    
    await expect(crowdfunding.connect(owner).withdraw())
      .to.emit(crowdfunding, "FundsWithdrawn");
    
    expect(await crowdfunding.withdrawn()).to.be.true;
  });

  it("Should prevent non-owner withdraw", async function () {
    await crowdfunding.connect(addr1).contribute({ value: ethers.parseEther("1") });
    await expect(crowdfunding.connect(addr1).withdraw()).to.be.revertedWith("Only owner");
  });
});
