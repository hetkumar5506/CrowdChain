import { expect } from "chai";
import { ethers } from "hardhat";
import { CrowdfundingFactory, Crowdfunding } from "../typechain-types";
import { HardhatEthersSigner } from "@nomicfoundation/hardhat-ethers/signers";

describe("CrowdfundingFactory - Comprehensive Test Suite", function () {
  let factory: CrowdfundingFactory;
  let deployer: HardhatEthersSigner;
  let creator1: HardhatEthersSigner;
  let creator2: HardhatEthersSigner;
  let backer: HardhatEthersSigner;

  const GOAL = ethers.parseEther("2.0");
  const DURATION_DAYS = 14;

  beforeEach(async function () {
    [deployer, creator1, creator2, backer] = await ethers.getSigners();
    const FactoryFactory = await ethers.getContractFactory("CrowdfundingFactory");
    factory = (await FactoryFactory.deploy()) as unknown as CrowdfundingFactory;
    await factory.waitForDeployment();
  });

  it("Should start with 0 campaigns", async function () {
    expect(await factory.getCampaignCount()).to.equal(0n);
    const all = await factory.getAllCampaigns();
    expect(all.length).to.equal(0);
  });

  it("Should allow creator to deploy a new campaign and emit CampaignDeployed", async function () {
    const tx = await factory
      .connect(creator1)
      .createCampaign("Clean Ocean Initiative", "Autonomous plastic recovery", GOAL, DURATION_DAYS);

    await expect(tx).to.emit(factory, "CampaignDeployed");

    expect(await factory.getCampaignCount()).to.equal(1n);

    const all = await factory.getAllCampaigns();
    expect(all.length).to.equal(1);
    expect(all[0].creator).to.equal(creator1.address);
    expect(all[0].title).to.equal("Clean Ocean Initiative");
    expect(all[0].description).to.equal("Autonomous plastic recovery");
    expect(all[0].goal).to.equal(GOAL);
    expect(all[0].durationDays).to.equal(DURATION_DAYS);

    // Verify alias getCampaigns pagination
    const paginated = await factory.getCampaigns(0, 10);
    expect(paginated.length).to.equal(1);
    expect(paginated[0].title).to.equal("Clean Ocean Initiative");

    // Verify creator owns the child contract
    const childContract = (await ethers.getContractAt(
      "Crowdfunding",
      all[0].campaignAddress
    )) as unknown as Crowdfunding;
    expect(await childContract.owner()).to.equal(creator1.address);
    expect(await childContract.title()).to.equal("Clean Ocean Initiative");
  });

  it("Should track campaigns per creator", async function () {
    await factory
      .connect(creator1)
      .createCampaign("Campaign 1", "Desc 1", GOAL, DURATION_DAYS);
    await factory
      .connect(creator1)
      .createCampaign("Campaign 2", "Desc 2", GOAL, DURATION_DAYS);
    await factory
      .connect(creator2)
      .createCampaign("Campaign 3", "Desc 3", GOAL, DURATION_DAYS);

    const creator1Campaigns = await factory.getCampaignsByCreator(creator1.address);
    const creator2Campaigns = await factory.getCampaignsByCreator(creator2.address);

    expect(creator1Campaigns.length).to.equal(2);
    expect(creator2Campaigns.length).to.equal(1);
    expect(await factory.getCampaignCount()).to.equal(3n);
  });

  it("Should support paginated campaign retrieval", async function () {
    for (let i = 1; i <= 5; i++) {
      await factory.createCampaign(`Campaign ${i}`, `Desc ${i}`, GOAL, DURATION_DAYS);
    }

    const page1 = await factory.getCampaignsPaginated(0, 2);
    expect(page1.length).to.equal(2);
    expect(page1[0].title).to.equal("Campaign 1");
    expect(page1[1].title).to.equal("Campaign 2");

    const page2 = await factory.getCampaignsPaginated(2, 2);
    expect(page2.length).to.equal(2);
    expect(page2[0].title).to.equal("Campaign 3");
    expect(page2[1].title).to.equal("Campaign 4");

    const page3 = await factory.getCampaignsPaginated(4, 2);
    expect(page3.length).to.equal(1);
    expect(page3[0].title).to.equal("Campaign 5");

    const empty = await factory.getCampaigns(10, 2);
    expect(empty.length).to.equal(0);
  });

  it("Should revert createCampaign with empty title or invalid duration", async function () {
    await expect(
      factory.createCampaign("", "Empty title description", GOAL, 30)
    ).to.be.revertedWithCustomError(factory, "EmptyTitle");

    await expect(
      factory.createCampaign("Valid Title", "Description", GOAL, 0)
    ).to.be.revertedWithCustomError(factory, "InvalidDuration");

    await expect(
      factory.createCampaign("Valid Title", "Description", GOAL, 366)
    ).to.be.revertedWithCustomError(factory, "InvalidDuration");
  });

  it("Child campaign should function properly (accept contributions and track totals)", async function () {
    await factory
      .connect(creator1)
      .createCampaign("Decentralized AI", "Compute pool", GOAL, DURATION_DAYS);

    const all = await factory.getAllCampaigns();
    const childAddress = all[0].campaignAddress;

    const child = (await ethers.getContractAt(
      "Crowdfunding",
      childAddress
    )) as unknown as Crowdfunding;

    const pledge = ethers.parseEther("0.5");
    await child.connect(backer).contribute({ value: pledge });

    expect(await child.totalRaised()).to.equal(pledge);
    expect(await child.getContribution(backer.address)).to.equal(pledge);
  });
});
