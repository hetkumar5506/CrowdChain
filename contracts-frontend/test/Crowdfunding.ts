import { expect } from "chai";
import { ethers } from "hardhat";
import { Crowdfunding } from "../typechain-types";
import { HardhatEthersSigner } from "@nomicfoundation/hardhat-ethers/signers";
import { time } from "@nomicfoundation/hardhat-network-helpers";

describe("Crowdfunding - Comprehensive Test Suite", function () {
  let crowdfunding: Crowdfunding;
  let owner: HardhatEthersSigner;
  let contributor1: HardhatEthersSigner;
  let contributor2: HardhatEthersSigner;
  let nonOwner: HardhatEthersSigner;

  const GOAL = ethers.parseEther("1.0"); // 1 ETH
  const DURATION_DAYS = 7;

  beforeEach(async function () {
    [owner, contributor1, contributor2, nonOwner] = await ethers.getSigners();
    const CrowdfundingFactory = await ethers.getContractFactory("Crowdfunding");
    crowdfunding = (await CrowdfundingFactory.deploy(GOAL, DURATION_DAYS)) as unknown as Crowdfunding;
    await crowdfunding.waitForDeployment();
  });

  describe("1. Deployment & Constructor Validation", function () {
    it("Should correctly initialize owner, goal, totalRaised and deadline", async function () {
      expect(await crowdfunding.owner()).to.equal(owner.address);
      expect(await crowdfunding.goal()).to.equal(GOAL);
      expect(await crowdfunding.totalRaised()).to.equal(0n);
      expect(await crowdfunding.withdrawn()).to.be.false;

      const progress = await crowdfunding.getProgress();
      expect(progress.raised).to.equal(0n);
      expect(progress.goal_).to.equal(GOAL);
      expect(progress.percentage).to.equal(0n);
      expect(progress.isActive).to.be.true;
      expect(progress.goalReached).to.be.false;
    });

    it("Should revert if goal is 0", async function () {
      const factory = await ethers.getContractFactory("Crowdfunding");
      await expect(factory.deploy(0n, DURATION_DAYS)).to.be.revertedWith("Goal must be > 0");
    });

    it("Should revert if duration is 0", async function () {
      const factory = await ethers.getContractFactory("Crowdfunding");
      await expect(factory.deploy(GOAL, 0n)).to.be.revertedWith("Duration must be > 0");
    });
  });

  describe("2. Contributions & Events", function () {
    it("Should accept single contribution and record balances", async function () {
      const amount = ethers.parseEther("0.4");
      await expect(crowdfunding.connect(contributor1).contribute({ value: amount }))
        .to.emit(crowdfunding, "ContributionReceived")
        .withArgs(contributor1.address, amount, amount);

      expect(await crowdfunding.totalRaised()).to.equal(amount);
      expect(await crowdfunding.getContribution(contributor1.address)).to.equal(amount);
    });

    it("Should aggregate multiple contributions from the same user", async function () {
      const part1 = ethers.parseEther("0.2");
      const part2 = ethers.parseEther("0.3");

      await crowdfunding.connect(contributor1).contribute({ value: part1 });
      await crowdfunding.connect(contributor1).contribute({ value: part2 });

      expect(await crowdfunding.getContribution(contributor1.address)).to.equal(part1 + part2);
      expect(await crowdfunding.totalRaised()).to.equal(part1 + part2);
    });

    it("Should allow direct ETH transfers via receive()", async function () {
      const amount = ethers.parseEther("0.25");
      await contributor1.sendTransaction({
        to: await crowdfunding.getAddress(),
        value: amount,
      });

      expect(await crowdfunding.getContribution(contributor1.address)).to.equal(amount);
      expect(await crowdfunding.totalRaised()).to.equal(amount);
    });

    it("Should reject 0 ETH contributions", async function () {
      await expect(
        crowdfunding.connect(contributor1).contribute({ value: 0n })
      ).to.be.revertedWith("Must send ETH");
    });

    it("Should reject contributions after deadline has passed", async function () {
      await time.increase(DURATION_DAYS * 86400 + 1);

      await expect(
        crowdfunding.connect(contributor1).contribute({ value: ethers.parseEther("0.1") })
      ).to.be.revertedWith("Campaign ended");
    });

    it("Should reject contributions after funds have already been withdrawn", async function () {
      await crowdfunding.connect(contributor1).contribute({ value: ethers.parseEther("1.0") });
      await crowdfunding.connect(owner).withdraw();

      await expect(
        crowdfunding.connect(contributor2).contribute({ value: ethers.parseEther("0.1") })
      ).to.be.revertedWith("Already withdrawn");
    });
  });

  describe("3. Progress, Time & State Machine", function () {
    it("Should calculate accurate progress percentages", async function () {
      await crowdfunding.connect(contributor1).contribute({ value: ethers.parseEther("0.5") });
      let progress = await crowdfunding.getProgress();
      expect(progress.percentage).to.equal(50n);
      expect(progress.goalReached).to.be.false;

      await crowdfunding.connect(contributor2).contribute({ value: ethers.parseEther("0.5") });
      progress = await crowdfunding.getProgress();
      expect(progress.percentage).to.equal(100n);
      expect(progress.goalReached).to.be.true;
    });

    it("Should return accurate getTimeLeft and report 0 after deadline", async function () {
      const timeLeft = await crowdfunding.getTimeLeft();
      expect(timeLeft).to.be.gt(0n);

      await time.increase(DURATION_DAYS * 86400 + 1);
      expect(await crowdfunding.getTimeLeft()).to.equal(0n);
    });
  });

  describe("4. Withdrawals & Access Control", function () {
    it("Should reject withdrawal before goal is reached and before deadline", async function () {
      await crowdfunding.connect(contributor1).contribute({ value: ethers.parseEther("0.5") });

      await expect(crowdfunding.connect(owner).withdraw()).to.be.revertedWith(
        "Cannot withdraw yet"
      );
    });

    it("Should prevent non-owners from withdrawing even if goal is met", async function () {
      await crowdfunding.connect(contributor1).contribute({ value: ethers.parseEther("1.0") });

      await expect(
        crowdfunding.connect(nonOwner).withdraw()
      ).to.be.revertedWith("Only owner");
    });

    it("Should allow owner withdrawal if goal is reached before deadline", async function () {
      const fundAmount = ethers.parseEther("1.0");
      await crowdfunding.connect(contributor1).contribute({ value: fundAmount });

      const initialOwnerBalance = await ethers.provider.getBalance(owner.address);

      const tx = await crowdfunding.connect(owner).withdraw();
      const receipt = await tx.wait();
      const gasSpent = receipt!.gasUsed * receipt!.gasPrice;

      const finalOwnerBalance = await ethers.provider.getBalance(owner.address);
      expect(finalOwnerBalance).to.equal(initialOwnerBalance + fundAmount - gasSpent);

      expect(await crowdfunding.withdrawn()).to.be.true;
      await expect(crowdfunding.connect(owner).withdraw()).to.be.revertedWith("Already withdrawn");
    });

    it("Should allow owner withdrawal after deadline even if goal is NOT met", async function () {
      const raisedAmount = ethers.parseEther("0.3");
      await crowdfunding.connect(contributor1).contribute({ value: raisedAmount });

      await time.increase(DURATION_DAYS * 86400 + 10);

      await expect(crowdfunding.connect(owner).withdraw())
        .to.emit(crowdfunding, "FundsWithdrawn")
        .withArgs(owner.address, raisedAmount);

      expect(await crowdfunding.withdrawn()).to.be.true;
    });

    it("Should revert withdrawal if totalRaised is 0 after deadline", async function () {
      await time.increase(DURATION_DAYS * 86400 + 10);
      await expect(crowdfunding.connect(owner).withdraw()).to.be.revertedWith("Nothing to withdraw");
    });
  });
});
