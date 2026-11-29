import { expect } from "chai";
import { ethers } from "hardhat";
import { Crowdfunding } from "../typechain-types";
import { HardhatEthersSigner } from "@nomicfoundation/hardhat-ethers/signers";
import { time } from "@nomicfoundation/hardhat-network-helpers";

describe("CrowdChain Smart Contract - Comprehensive Test Suite", function () {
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
    crowdfunding = (await CrowdfundingFactory.deploy(
      owner.address,
      "Test Campaign",
      "Test Description",
      GOAL,
      DURATION_DAYS
    )) as unknown as Crowdfunding;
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
      await expect(
        factory.deploy(owner.address, "Test", "Desc", 0n, DURATION_DAYS)
      ).to.be.revertedWithCustomError(crowdfunding, "GoalMustBeGreaterThanZero");
    });

    it("Should revert if duration is 0", async function () {
      const factory = await ethers.getContractFactory("Crowdfunding");
      await expect(
        factory.deploy(owner.address, "Test", "Desc", GOAL, 0n)
      ).to.be.revertedWithCustomError(crowdfunding, "DurationMustBeGreaterThanZero");
    });
  });

  describe("2. Contributions & Events", function () {
    it("Should accept single contribution and emit ContributionReceived", async function () {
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

    it("Should accept direct ETH transfer via receive() fallback", async function () {
      const amount = ethers.parseEther("0.25");
      await contributor1.sendTransaction({
        to: await crowdfunding.getAddress(),
        value: amount,
      });

      expect(await crowdfunding.getContribution(contributor1.address)).to.equal(amount);
      expect(await crowdfunding.totalRaised()).to.equal(amount);
    });

    it("Should revert 0 ETH contributions with MustSendETH", async function () {
      await expect(
        crowdfunding.connect(contributor1).contribute({ value: 0n })
      ).to.be.revertedWithCustomError(crowdfunding, "MustSendETH");
    });

    it("Should revert contributions after deadline expires with CampaignEnded", async function () {
      await time.increase(DURATION_DAYS * 86400 + 1);

      await expect(
        crowdfunding.connect(contributor1).contribute({ value: ethers.parseEther("0.1") })
      ).to.be.revertedWithCustomError(crowdfunding, "CampaignEnded");
    });

    it("Should revert contributions after funds have been withdrawn with AlreadyWithdrawn", async function () {
      await crowdfunding.connect(contributor1).contribute({ value: ethers.parseEther("1.0") });
      await crowdfunding.connect(owner).withdraw();

      await expect(
        crowdfunding.connect(contributor2).contribute({ value: ethers.parseEther("0.1") })
      ).to.be.revertedWithCustomError(crowdfunding, "AlreadyWithdrawn");
    });
  });

  describe("3. Progress & State Helpers", function () {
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

    it("Should return accurate getTimeLeft and report 0 after expiration", async function () {
      const timeLeft = await crowdfunding.getTimeLeft();
      expect(timeLeft).to.be.gt(0n);

      await time.increase(DURATION_DAYS * 86400 + 1);
      expect(await crowdfunding.getTimeLeft()).to.equal(0n);
    });
  });

  describe("4. Strict Withdrawals & Access Control", function () {
    it("Should reject withdrawal before goal is reached even after deadline passes", async function () {
      await crowdfunding.connect(contributor1).contribute({ value: ethers.parseEther("0.5") });

      // Deadline passes, but totalRaised (0.5 ETH) < goal (1.0 ETH)
      await time.increase(DURATION_DAYS * 86400 + 10);

      await expect(crowdfunding.connect(owner).withdraw()).to.be.revertedWithCustomError(
        crowdfunding,
        "CannotWithdrawYet"
      );
    });

    it("Should prevent non-owners from withdrawing with OnlyOwner error", async function () {
      await crowdfunding.connect(contributor1).contribute({ value: ethers.parseEther("1.0") });

      await expect(
        crowdfunding.connect(nonOwner).withdraw()
      ).to.be.revertedWithCustomError(crowdfunding, "OnlyOwner");
    });

    it("Should allow owner withdrawal once goal is met and emit FundsWithdrawn", async function () {
      const fundAmount = ethers.parseEther("1.0");
      await crowdfunding.connect(contributor1).contribute({ value: fundAmount });

      const initialOwnerBalance = await ethers.provider.getBalance(owner.address);

      const tx = await crowdfunding.connect(owner).withdraw();
      const receipt = await tx.wait();
      const gasSpent = receipt!.gasUsed * receipt!.gasPrice;

      const finalOwnerBalance = await ethers.provider.getBalance(owner.address);
      expect(finalOwnerBalance).to.equal(initialOwnerBalance + fundAmount - gasSpent);

      expect(await crowdfunding.withdrawn()).to.be.true;

      // Cannot withdraw again
      await expect(crowdfunding.connect(owner).withdraw()).to.be.revertedWithCustomError(
        crowdfunding,
        "AlreadyWithdrawn"
      );
    });
  });

  describe("5. Contributor Refunds", function () {
    it("Should reject refund if campaign is still active (before deadline)", async function () {
      await crowdfunding.connect(contributor1).contribute({ value: ethers.parseEther("0.4") });

      await expect(
        crowdfunding.connect(contributor1).refund()
      ).to.be.revertedWithCustomError(crowdfunding, "RefundNotAvailable");
    });

    it("Should reject refund if goal was achieved", async function () {
      await crowdfunding.connect(contributor1).contribute({ value: ethers.parseEther("1.0") });
      await time.increase(DURATION_DAYS * 86400 + 1);

      await expect(
        crowdfunding.connect(contributor1).refund()
      ).to.be.revertedWithCustomError(crowdfunding, "RefundNotAvailable");
    });

    it("Should allow 100% refund if campaign expired without reaching goal", async function () {
      const pledge = ethers.parseEther("0.4");
      await crowdfunding.connect(contributor1).contribute({ value: pledge });

      await time.increase(DURATION_DAYS * 86400 + 1);

      expect(await crowdfunding.isRefundOpen()).to.be.true;

      const initialBalance = await ethers.provider.getBalance(contributor1.address);
      const tx = await crowdfunding.connect(contributor1).refund();
      const receipt = await tx.wait();
      const gasSpent = receipt!.gasUsed * receipt!.gasPrice;

      const finalBalance = await ethers.provider.getBalance(contributor1.address);
      expect(finalBalance).to.equal(initialBalance + pledge - gasSpent);

      // Contribution reset to 0
      expect(await crowdfunding.getContribution(contributor1.address)).to.equal(0n);
    });

    it("Should revert if user attempts double refund", async function () {
      const pledge = ethers.parseEther("0.4");
      await crowdfunding.connect(contributor1).contribute({ value: pledge });
      await time.increase(DURATION_DAYS * 86400 + 1);

      await crowdfunding.connect(contributor1).refund();

      await expect(
        crowdfunding.connect(contributor1).refund()
      ).to.be.revertedWithCustomError(crowdfunding, "NoContributionToRefund");
    });

    it("Should revert refund if address never contributed", async function () {
      await time.increase(DURATION_DAYS * 86400 + 1);

      await expect(
        crowdfunding.connect(nonOwner).refund()
      ).to.be.revertedWithCustomError(crowdfunding, "NoContributionToRefund");
    });
  });

  describe("6. Milestone-Based Fund Releases", function () {
    it("Should initialize with default 3 milestone tranches", async function () {
      const milestones = await crowdfunding.getMilestones();
      expect(milestones.length).to.equal(3);
      expect(milestones[0].percentage).to.equal(3000n);
      expect(milestones[1].percentage).to.equal(4000n);
      expect(milestones[2].percentage).to.equal(3000n);
      expect(milestones[0].disbursed).to.be.false;
    });

    it("Should prevent voting before goal is achieved", async function () {
      await crowdfunding.connect(contributor1).contribute({ value: ethers.parseEther("0.5") });
      await expect(
        crowdfunding.connect(contributor1).approveMilestone(0)
      ).to.be.revertedWithCustomError(crowdfunding, "MilestoneVotingNotActive");
    });

    it("Should allow contributors to vote on milestone once goal is reached", async function () {
      await crowdfunding.connect(contributor1).contribute({ value: ethers.parseEther("1.0") });
      await expect(crowdfunding.connect(contributor1).approveMilestone(0))
        .to.emit(crowdfunding, "MilestoneApproved")
        .withArgs(0, contributor1.address, 1);

      // Prevent double approval
      await expect(
        crowdfunding.connect(contributor1).approveMilestone(0)
      ).to.be.revertedWithCustomError(crowdfunding, "MilestoneAlreadyApproved");
    });

    it("Should disburse milestone tranche to owner", async function () {
      await crowdfunding.connect(contributor1).contribute({ value: ethers.parseEther("1.0") });
      await crowdfunding.connect(contributor1).approveMilestone(0);

      const initialOwnerBalance = await ethers.provider.getBalance(owner.address);
      const tx = await crowdfunding.connect(owner).disburseMilestone(0);
      const receipt = await tx.wait();
      const gas = receipt!.gasUsed * receipt!.gasPrice;

      const finalOwnerBalance = await ethers.provider.getBalance(owner.address);
      const expected30Percent = ethers.parseEther("0.3"); // 30% of 1 ETH
      expect(finalOwnerBalance).to.equal(initialOwnerBalance + expected30Percent - gas);

      const milestones = await crowdfunding.getMilestones();
      expect(milestones[0].disbursed).to.be.true;

      // Cannot disburse same milestone again
      await expect(
        crowdfunding.connect(owner).disburseMilestone(0)
      ).to.be.revertedWithCustomError(crowdfunding, "MilestoneAlreadyDisbursed");
    });

    it("Should revert disburseMilestone if milestone is not approved by any contributor", async function () {
      await crowdfunding.connect(contributor1).contribute({ value: ethers.parseEther("1.0") });
      // Milestone 0 has 0 approvals
      await expect(
        crowdfunding.connect(owner).disburseMilestone(0)
      ).to.be.revertedWithCustomError(crowdfunding, "MilestoneNotApproved");
    });

    it("Should disburse remaining balance via withdraw() after partial milestone release", async function () {
      await crowdfunding.connect(contributor1).contribute({ value: ethers.parseEther("1.0") });
      await crowdfunding.connect(contributor1).approveMilestone(0);

      // Disburse milestone 0 (30% = 0.3 ETH)
      await crowdfunding.connect(owner).disburseMilestone(0);
      expect(await crowdfunding.totalDisbursed()).to.equal(ethers.parseEther("0.3"));

      // Now withdraw() the remaining balance (70% = 0.7 ETH)
      const balanceBefore = await ethers.provider.getBalance(owner.address);
      const tx = await crowdfunding.connect(owner).withdraw();
      const receipt = await tx.wait();
      const gas = receipt!.gasUsed * receipt!.gasPrice;

      const balanceAfter = await ethers.provider.getBalance(owner.address);
      expect(balanceAfter).to.equal(balanceBefore + ethers.parseEther("0.7") - gas);
      expect(await crowdfunding.withdrawn()).to.be.true;
      expect(await crowdfunding.totalDisbursed()).to.equal(ethers.parseEther("1.0"));

      // Second withdraw() reverts with AlreadyWithdrawn
      await expect(
        crowdfunding.connect(owner).withdraw()
      ).to.be.revertedWithCustomError(crowdfunding, "AlreadyWithdrawn");
    });
  });

  describe("7. ERC-721 Soulbound Supporter Badges", function () {
    it("Should automatically mint a Soulbound supporter badge on contribution", async function () {
      const badgeAddress = await crowdfunding.badgeContract();
      expect(badgeAddress).to.not.equal(ethers.ZeroAddress);

      const badge = await ethers.getContractAt("CrowdChainBadge", badgeAddress);
      expect(await badge.balanceOf(contributor1.address)).to.equal(0n);

      await crowdfunding.connect(contributor1).contribute({ value: ethers.parseEther("0.1") });

      expect(await badge.balanceOf(contributor1.address)).to.equal(1n);
      expect(await badge.hasBadge(contributor1.address)).to.be.true;
      const tokenId = await badge.backerTokenId(contributor1.address);
      expect(await badge.ownerOf(tokenId)).to.equal(contributor1.address);
    });

    it("Should prevent transfer of Soulbound badge between users", async function () {
      await crowdfunding.connect(contributor1).contribute({ value: ethers.parseEther("0.1") });
      const badgeAddress = await crowdfunding.badgeContract();
      const badge = await ethers.getContractAt("CrowdChainBadge", badgeAddress);
      const tokenId = await badge.backerTokenId(contributor1.address);

      await expect(
        badge.connect(contributor1).transferFrom(contributor1.address, contributor2.address, tokenId)
      ).to.be.revertedWithCustomError(badge, "SoulboundNonTransferable");
    });
  });

  describe("8. ERC-20 Token Contributions", function () {
    it("Should allow configuration and contributions with ERC-20 tokens", async function () {
      const MockToken = await ethers.getContractFactory("MockUSDC");
      const usdc = await MockToken.deploy();
      await usdc.waitForDeployment();

      // Set accepted token
      await crowdfunding.connect(owner).setAcceptedToken(await usdc.getAddress());
      expect(await crowdfunding.isERC20()).to.be.true;

      const pledgeAmount = ethers.parseEther("100");
      await usdc.mint(contributor1.address, pledgeAmount);
      await usdc.connect(contributor1).approve(await crowdfunding.getAddress(), pledgeAmount);

      await crowdfunding.connect(contributor1).contributeToken(pledgeAmount);

      expect(await crowdfunding.totalRaised()).to.equal(pledgeAmount);
      expect(await crowdfunding.getContribution(contributor1.address)).to.equal(pledgeAmount);
      expect(await usdc.balanceOf(await crowdfunding.getAddress())).to.equal(pledgeAmount);

      // Verify cannot change accepted token after contributions started
      await expect(
        crowdfunding.connect(owner).setAcceptedToken(ethers.ZeroAddress)
      ).to.be.revertedWithCustomError(crowdfunding, "CannotChangeTokenAfterContributions");
    });
  });
});
