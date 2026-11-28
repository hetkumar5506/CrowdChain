// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

import "@openzeppelin/contracts/utils/ReentrancyGuard.sol";

/**
 * @title Simple Crowdfunding
 * @notice Single campaign crowdfunding on Ethereum (Sepolia)
 */
contract Crowdfunding is ReentrancyGuard {
    address public owner;
    uint256 public goal;          // in wei
    uint256 public deadline;      // unix timestamp
    uint256 public totalRaised;
    bool public withdrawn;

    mapping(address => uint256) public contributions;

    event ContributionReceived(address indexed contributor, uint256 amount, uint256 totalRaised);
    event FundsWithdrawn(address indexed owner, uint256 amount);
    event CampaignCreated(address indexed owner, uint256 goal, uint256 deadline);

    modifier onlyOwner() {
        require(msg.sender == owner, "Only owner");
        _;
    }

    constructor(uint256 _goalInWei, uint256 _durationInDays) {
        require(_goalInWei > 0, "Goal must be > 0");
        require(_durationInDays > 0, "Duration must be > 0");

        owner = msg.sender;
        goal = _goalInWei;
        deadline = block.timestamp + (_durationInDays * 1 days);
        withdrawn = false;

        emit CampaignCreated(owner, goal, deadline);
    }

    function contribute() public payable nonReentrant {
        require(block.timestamp < deadline, "Campaign ended");
        require(msg.value > 0, "Must send ETH");
        require(!withdrawn, "Already withdrawn");

        contributions[msg.sender] += msg.value;
        totalRaised += msg.value;

        emit ContributionReceived(msg.sender, msg.value, totalRaised);
    }

    function withdraw() external onlyOwner nonReentrant {
        require(block.timestamp >= deadline || totalRaised >= goal, "Cannot withdraw yet");
        require(!withdrawn, "Already withdrawn");
        require(totalRaised > 0, "Nothing to withdraw");

        withdrawn = true;
        uint256 amount = totalRaised;

        (bool success, ) = owner.call{value: amount}("");
        require(success, "Transfer failed");

        emit FundsWithdrawn(owner, amount);
    }

    // View helpers
    function getContribution(address _contributor) external view returns (uint256) {
        return contributions[_contributor];
    }

    function getProgress() external view returns (
        uint256 raised,
        uint256 goal_,
        uint256 percentage,
        bool isActive,
        bool goalReached
    ) {
        raised = totalRaised;
        goal_ = goal;
        percentage = goal > 0 ? (totalRaised * 100) / goal : 0;
        isActive = block.timestamp < deadline && !withdrawn;
        goalReached = totalRaised >= goal;
    }

    function getTimeLeft() external view returns (uint256) {
        if (block.timestamp >= deadline) return 0;
        return deadline - block.timestamp;
    }

    receive() external payable {
        contribute();
    }
}
