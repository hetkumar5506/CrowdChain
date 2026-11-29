// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

import "./Crowdfunding.sol";

/// @title CrowdfundingFactory
/// @notice Factory registry enabling creators to deploy, index, and query independent crowdfunding vaults.
contract CrowdfundingFactory {
    error EmptyTitle();
    error InvalidDuration();

    struct CampaignInfo {
        address campaignAddress;
        address creator;
        string title;
        string description;
        uint256 goal;
        uint256 durationDays;
        uint256 createdAt;
    }

    /// @notice Ordered list of all deployed campaigns
    CampaignInfo[] public campaigns;

    /// @notice Index of campaign contract addresses created by each wallet
    mapping(address => address[]) public creatorCampaigns;

    event CampaignDeployed(
        address indexed campaignAddress,
        address indexed creator,
        string title,
        uint256 goal,
        uint256 durationDays,
        uint256 createdAt
    );

    /// @notice Deploys a new Crowdfunding campaign vault and catalogs it in the factory registry
    /// @param _title Title of the campaign (must not be empty)
    /// @param _description Campaign roadmap and mission statement
    /// @param _goalInWei Funding target in wei
    /// @param _durationInDays Number of days the campaign will accept pledges (max 365)
    /// @return newCampaign Address of the deployed Crowdfunding contract
    function createCampaign(
        string memory _title,
        string memory _description,
        uint256 _goalInWei,
        uint256 _durationInDays
    ) external returns (address newCampaign) {
        // Enforce practical bounds to prevent locked escrow or empty records
        if (bytes(_title).length == 0) revert EmptyTitle();
        if (_durationInDays == 0 || _durationInDays > 365) revert InvalidDuration();

        Crowdfunding campaign = new Crowdfunding(
            msg.sender,
            _title,
            _description,
            _goalInWei,
            _durationInDays
        );

        address campaignAddr = address(campaign);

        CampaignInfo memory info = CampaignInfo({
            campaignAddress: campaignAddr,
            creator: msg.sender,
            title: _title,
            description: _description,
            goal: _goalInWei,
            durationDays: _durationInDays,
            createdAt: block.timestamp
        });

        campaigns.push(info);
        creatorCampaigns[msg.sender].push(campaignAddr);

        emit CampaignDeployed(
            campaignAddr,
            msg.sender,
            _title,
            _goalInWei,
            _durationInDays,
            block.timestamp
        );

        return campaignAddr;
    }

    /// @notice Returns the total count of deployed campaigns
    /// @return Total number of campaigns deployed through this factory
    function getCampaignCount() external view returns (uint256) {
        return campaigns.length;
    }

    /// @notice Returns all deployed campaign records
    /// @return Array of CampaignInfo structs for all deployed campaigns
    function getAllCampaigns() external view returns (CampaignInfo[] memory) {
        return campaigns;
    }

    /// @notice Returns campaign addresses deployed by a specific creator
    /// @param _creator Address of the creator
    /// @return Array of deployed campaign addresses for the given creator
    function getCampaignsByCreator(address _creator) external view returns (address[] memory) {
        return creatorCampaigns[_creator];
    }

    /// @notice Returns paginated campaign info records (alias for getCampaignsPaginated)
    /// @param _offset Starting index
    /// @param _limit Maximum number of records to return
    /// @return Paginated slice of CampaignInfo records
    function getCampaigns(uint256 _offset, uint256 _limit) external view returns (CampaignInfo[] memory) {
        return _getCampaignsPaginated(_offset, _limit);
    }

    /// @notice Returns paginated campaign info records
    /// @dev Bounded memory allocation prevents RPC gas-out when querying large campaign volumes
    /// @param _offset Starting index
    /// @param _limit Maximum number of records to return
    /// @return Paginated slice of CampaignInfo records
    function getCampaignsPaginated(uint256 _offset, uint256 _limit) external view returns (CampaignInfo[] memory) {
        return _getCampaignsPaginated(_offset, _limit);
    }

    /// @dev Internal helper for paginated campaign queries
    /// @param _offset Starting index
    /// @param _limit Maximum number of records to return
    /// @return Resulting slice of CampaignInfo structs
    function _getCampaignsPaginated(uint256 _offset, uint256 _limit) internal view returns (CampaignInfo[] memory) {
        uint256 total = campaigns.length;
        if (_offset >= total) {
            return new CampaignInfo[](0);
        }

        uint256 end = _offset + _limit;
        if (end > total) {
            end = total;
        }

        uint256 resultLength = end - _offset;
        CampaignInfo[] memory result = new CampaignInfo[](resultLength);

        for (uint256 i = 0; i < resultLength; i++) {
            result[i] = campaigns[_offset + i];
        }

        return result;
    }
}
