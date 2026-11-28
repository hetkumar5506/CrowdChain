// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

import "@openzeppelin/contracts/token/ERC721/ERC721.sol";

/// @title CrowdChainBadge
/// @notice Non-transferable (Soulbound) ERC-721 badge awarded to verified campaign contributors
contract CrowdChainBadge is ERC721 {
    error SoulboundNonTransferable();
    error OnlyCampaignVaultCanMint();

    address public immutable campaignVault;
    uint256 public nextTokenId;
    string private _baseTokenURI;

    mapping(address => uint256) public backerTokenId;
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

    /// @notice Mints a supporter badge to the contributor
    /// @param _to Address of the contributor
    /// @param _campaignTitle Name of the campaign backed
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

    /// @dev Overrides transfer to make badge Soulbound (non-transferable proof of backing)
    function _update(
        address to,
        uint256 tokenId,
        address auth
    ) internal override returns (address) {
        address from = _ownerOf(tokenId);
        // Allow minting (from == 0) and burning (to == 0), but prevent user-to-user transfers
        if (from != address(0) && to != address(0)) {
            revert SoulboundNonTransferable();
        }
        return super._update(to, tokenId, auth);
    }
}
