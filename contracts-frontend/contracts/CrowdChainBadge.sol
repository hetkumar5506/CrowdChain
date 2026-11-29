// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

import "@openzeppelin/contracts/token/ERC721/ERC721.sol";

/// @title CrowdChainBadge
/// @notice Non-transferable (Soulbound) ERC-721 badge awarded to verified campaign contributors.
/// @dev Mints non-transferable NFTs by restricting _update() to minting and burning only.
contract CrowdChainBadge is ERC721 {
    error SoulboundNonTransferable();
    error OnlyCampaignVaultCanMint();

    /// @notice Authorized crowdfunding vault contract
    address public immutable campaignVault;

    /// @notice Auto-incrementing token identifier counter
    uint256 public nextTokenId;

    /// @notice Tracks assigned badge token IDs per backer address
    mapping(address => uint256) public backerTokenId;

    /// @notice Prevents duplicate badge minting to the same backer
    mapping(address => bool) public hasBadge;

    event BadgeMinted(address indexed backer, uint256 indexed tokenId, string campaignTitle);

    modifier onlyVault() {
        if (msg.sender != campaignVault) revert OnlyCampaignVaultCanMint();
        _;
    }

    constructor(
        string memory _name,
        string memory _symbol,
        address _vault
    ) ERC721(_name, _symbol) {
        campaignVault = _vault;
    }

    /// @notice Mints a supporter badge to the contributor upon their first pledge
    /// @dev Sets hasBadge and backerTokenId BEFORE _safeMint to eliminate reentrancy risks
    /// @param _to Recipient contributor wallet address
    /// @param _campaignTitle Name of the campaign supported
    /// @return tokenId The unique minted token ID
    function mintBadge(address _to, string calldata _campaignTitle) external onlyVault returns (uint256) {
        if (hasBadge[_to]) {
            return backerTokenId[_to];
        }

        uint256 tokenId = ++nextTokenId;
        hasBadge[_to] = true;
        backerTokenId[_to] = tokenId;

        _safeMint(_to, tokenId);

        emit BadgeMinted(_to, tokenId, _campaignTitle);
        return tokenId;
    }

    /// @dev Restricts ERC-721 transfers to make the badge Soulbound
    /// Allows creation (from == address(0)) and burning (to == address(0)), but blocks peer-to-peer transfers
    function _update(
        address to,
        uint256 tokenId,
        address auth
    ) internal override returns (address) {
        address from = _ownerOf(tokenId);
        if (from != address(0) && to != address(0)) {
            revert SoulboundNonTransferable();
        }
        return super._update(to, tokenId, auth);
    }
}
