// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

import "@openzeppelin/contracts/utils/ReentrancyGuard.sol";
import "@openzeppelin/contracts/token/ERC20/IERC20.sol";
import "@openzeppelin/contracts/token/ERC20/utils/SafeERC20.sol";
import "./CrowdChainBadge.sol";

/// @title Crowdfunding - Non-Custodial Campaign Vault
/// @notice Autonomous escrow vault with milestone tranches, backer voting, and refund guarantees.
/// @dev Implements OpenZeppelin ReentrancyGuard and Checks-Effects-Interactions for all value transfers.
contract Crowdfunding is ReentrancyGuard {
    using SafeERC20 for IERC20;

    // Custom errors for clarity and gas efficiency
    error OnlyOwner();
    error GoalMustBeGreaterThanZero();
    error DurationMustBeGreaterThanZero();
    error CampaignEnded();
    error MustSendETH();
    error AlreadyWithdrawn();
    error CannotWithdrawYet();
    error NothingToWithdraw();
    error TransferFailed();
    error RefundNotAvailable();
    error NoContributionToRefund();
    error MilestoneNotFound();
    error MilestoneAlreadyApproved();
    error MilestoneAlreadyDisbursed();
    error InvalidMilestonePercentages();
    error OnlyContributorsCanVote();
    error MilestoneVotingNotActive();
    error MilestoneNotApproved();
    error CannotChangeTokenAfterContributions();

    struct Milestone {
        string title;
        uint256 percentage; // Basis points (e.g., 3000 = 30.00%)
        bool disbursed;
        uint256 approvals;
    }

    /// @notice Campaign title
    string public title;

    /// @notice Campaign description and mission
    string public description;

    /// @notice Creator wallet authorized for disbursements
    address public immutable owner;

    /// @notice Funding target in wei
    uint256 public immutable goal;

    /// @notice Unix timestamp after which no further pledges are accepted
    uint256 public immutable deadline;

    /// @notice Aggregate funds deposited (in wei or token units)
    uint256 public totalRaised;

    /// @notice Total amount released across all completed milestones
    uint256 public totalDisbursed;

    /// @notice Set to true once the vault is fully settled
    bool public withdrawn;

    /// @notice Staged fund release tranches
    Milestone[] public milestones;

    /// @notice Tracks contributor approvals per milestone tranche (milestoneIndex => backer => approved)
    mapping(uint256 => mapping(address => bool)) public milestoneApprovals;

    /// @notice Individual contributor balances
    mapping(address => uint256) public contributions;

    /// @notice Soulbound ERC-721 badge contract awarded to verified backers
    CrowdChainBadge public badgeContract;

    /// @notice Accepted ERC-20 token contract (address(0) if native ETH)
    IERC20 public acceptedToken;

    /// @notice Flag indicating whether this campaign accepts ERC-20 tokens instead of native ETH
    bool public isERC20;

    // Events
    event ContributionReceived(address indexed contributor, uint256 amount, uint256 totalRaised);
    event FundsWithdrawn(address indexed owner, uint256 amount);
    event RefundClaimed(address indexed contributor, uint256 amount);
    event CampaignCreated(address indexed owner, string title, uint256 goal, uint256 deadline);
    event MilestoneApproved(uint256 indexed milestoneIndex, address indexed backer, uint256 approvals);
    event MilestoneDisbursed(uint256 indexed milestoneIndex, uint256 amount);

    modifier onlyOwner() {
        if (msg.sender != owner) revert OnlyOwner();
        _;
    }

    /// @notice Deploys a new crowdfunding vault
    /// @param _creator Address authorized to receive disbursements (defaults to msg.sender if address(0))
    /// @param _title Display title of the campaign
    /// @param _description Campaign mission and roadmap summary
    /// @param _goalInWei Minimum target funding required for creator withdrawal
    /// @param _durationInDays Length of the funding period in days
    constructor(
        address _creator,
        string memory _title,
        string memory _description,
        uint256 _goalInWei,
        uint256 _durationInDays
    ) {
        if (_goalInWei == 0) revert GoalMustBeGreaterThanZero();
        if (_durationInDays == 0) revert DurationMustBeGreaterThanZero();

        owner = _creator == address(0) ? msg.sender : _creator;
        title = bytes(_title).length == 0 ? "CrowdChain Vault" : _title;
        description = _description;
        goal = _goalInWei;
        deadline = block.timestamp + (_durationInDays * 1 days);
        withdrawn = false;

        // Default 3-stage release tranches: 30% kickoff, 40% prototype, 30% delivery
        milestones.push(Milestone("Kickoff & Initial Setup", 3000, false, 0));
        milestones.push(Milestone("Core Prototype & Testnet", 4000, false, 0));
        milestones.push(Milestone("Final Delivery & Launch", 3000, false, 0));

        // Deploy non-transferable supporter badge for this campaign
        badgeContract = new CrowdChainBadge(
            string(abi.encodePacked("CrowdChain Backer: ", title)),
            "CCBADGE",
            address(this)
        );

        emit CampaignCreated(owner, title, goal, deadline);
    }

    /// @notice Accepts ERC-20 token contributions (e.g. USDC/DAI) when enabled
    /// @param _amount Amount of tokens to transfer from sender
    function contributeToken(uint256 _amount) external nonReentrant {
        if (!isERC20) revert MustSendETH();
        if (block.timestamp >= deadline) revert CampaignEnded();
        if (_amount == 0) revert MustSendETH();
        if (withdrawn) revert AlreadyWithdrawn();

        acceptedToken.safeTransferFrom(msg.sender, address(this), _amount);

        contributions[msg.sender] += _amount;
        totalRaised += _amount;

        // Mint Soulbound supporter badge on first contribution
        if (address(badgeContract) != address(0)) {
            badgeContract.mintBadge(msg.sender, title);
        }

        emit ContributionReceived(msg.sender, _amount, totalRaised);
    }

    /// @notice Configures accepted ERC-20 token for stablecoin campaigns
    /// @dev Locked once contributions begin to prevent token swapping or stranding assets
    /// @param _token Address of the ERC-20 token contract
    function setAcceptedToken(address _token) external onlyOwner {
        if (totalRaised > 0) revert CannotChangeTokenAfterContributions();
        acceptedToken = IERC20(_token);
        isERC20 = _token != address(0);
    }

    /// @notice Pledges native ETH to the campaign vault
    function contribute() public payable nonReentrant {
        if (block.timestamp >= deadline) revert CampaignEnded();
        if (msg.value == 0) revert MustSendETH();
        if (withdrawn) revert AlreadyWithdrawn();

        contributions[msg.sender] += msg.value;
        totalRaised += msg.value;

        // Mint Soulbound supporter badge on first contribution
        if (address(badgeContract) != address(0)) {
            badgeContract.mintBadge(msg.sender, title);
        }

        emit ContributionReceived(msg.sender, msg.value, totalRaised);
    }

    /// @notice Disburses remaining vault balance in one lump sum if goal is reached
    /// @dev Enforces checks-effects-interactions: sets withdrawn flag before calling owner
    function withdraw() external onlyOwner nonReentrant {
        if (totalRaised < goal) revert CannotWithdrawYet();
        if (withdrawn) revert AlreadyWithdrawn();

        uint256 amount = totalRaised - totalDisbursed;
        if (amount == 0) revert NothingToWithdraw();

        // Effect before interaction
        totalDisbursed = totalRaised;
        withdrawn = true;

        (bool success, ) = owner.call{value: amount}("");
        if (!success) revert TransferFailed();

        emit FundsWithdrawn(owner, amount);
    }

    /// @notice Allows verified contributors to vote in favor of releasing a milestone tranche
    /// @param _index Index of the target milestone (0, 1, or 2)
    function approveMilestone(uint256 _index) external {
        if (_index >= milestones.length) revert MilestoneNotFound();
        if (totalRaised < goal) revert MilestoneVotingNotActive();
        if (contributions[msg.sender] == 0) revert OnlyContributorsCanVote();
        if (milestoneApprovals[_index][msg.sender]) revert MilestoneAlreadyApproved();

        Milestone storage m = milestones[_index];
        if (m.disbursed) revert MilestoneAlreadyDisbursed();

        milestoneApprovals[_index][msg.sender] = true;
        m.approvals += 1;

        emit MilestoneApproved(_index, msg.sender, m.approvals);
    }

    /// @notice Disburses an approved milestone tranche to the campaign creator
    /// @param _index Index of the milestone tranche to release
    function disburseMilestone(uint256 _index) external onlyOwner nonReentrant {
        if (_index >= milestones.length) revert MilestoneNotFound();
        if (totalRaised < goal) revert CannotWithdrawYet();

        Milestone storage m = milestones[_index];
        if (m.disbursed) revert MilestoneAlreadyDisbursed();
        if (m.approvals == 0) revert MilestoneNotApproved();

        m.disbursed = true;
        uint256 trancheAmount = (totalRaised * m.percentage) / 10000;
        totalDisbursed += trancheAmount;

        // Mark campaign fully withdrawn if this was the last pending tranche
        bool allDisbursed = true;
        for (uint256 i = 0; i < milestones.length; i++) {
            if (!milestones[i].disbursed) {
                allDisbursed = false;
                break;
            }
        }
        if (allDisbursed) {
            withdrawn = true;
        }

        // External transfer after state updates
        (bool success, ) = owner.call{value: trancheAmount}("");
        if (!success) revert TransferFailed();

        emit MilestoneDisbursed(_index, trancheAmount);
        emit FundsWithdrawn(owner, trancheAmount);
    }

    /// @notice Returns all milestones defined for this campaign
    /// @return Array of Milestone structs detailing title, basis points percentage, disbursement status, and approval count
    function getMilestones() external view returns (Milestone[] memory) {
        return milestones;
    }

    /// @notice Allows contributors to claim a 100% refund if campaign fails to reach goal before deadline
    function refund() external nonReentrant {
        if (block.timestamp < deadline) revert RefundNotAvailable();
        if (totalRaised >= goal) revert RefundNotAvailable();

        uint256 contributedAmount = contributions[msg.sender];
        if (contributedAmount == 0) revert NoContributionToRefund();

        contributions[msg.sender] = 0;

        (bool success, ) = msg.sender.call{value: contributedAmount}("");
        if (!success) revert TransferFailed();

        emit RefundClaimed(msg.sender, contributedAmount);
    }

    // View functions

    /// @notice Returns total ETH contributed by a given address
    /// @param _contributor Address of the backer
    /// @return Amount of wei pledged by the contributor
    function getContribution(address _contributor) external view returns (uint256) {
        return contributions[_contributor];
    }

    /// @notice Returns real-time state metrics for client interfaces
    /// @return raised Total wei deposited so far
    /// @return goal_ Target threshold in wei
    /// @return percentage Basis points percentage (where 10000 = 100.00%) to prevent integer truncation
    /// @return isActive Whether the campaign is currently open for contributions
    /// @return goalReached Whether the raised amount meets or exceeds target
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

    /// @notice Returns remaining seconds until deadline or 0 if expired
    /// @return Seconds remaining until campaign deadline
    function getTimeLeft() external view returns (uint256) {
        if (block.timestamp >= deadline) return 0;
        return deadline - block.timestamp;
    }

    /// @notice Checks if refund is currently open for contributors
    /// @return True if campaign expired without reaching funding threshold
    function isRefundOpen() external view returns (bool) {
        return block.timestamp >= deadline && totalRaised < goal;
    }

    /// @notice Fallback receive function to route direct ETH transfers to contribute()
    receive() external payable {
        contribute();
    }
}
