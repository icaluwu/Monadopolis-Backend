// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

/**
 * @title Monadopolis
 * @notice Settlement & Building NFT Contract on Monad Testnet for MONADOPOLIS
 */
contract Monadopolis {
    address public immutable relayer;
    uint256 public currentRound;
    uint256 public nextTokenId = 1;

    struct Round {
        uint256 roundId;
        uint8 winner; // 1 = Choice A, 2 = Choice B
        uint256 votesA;
        uint256 votesB;
        uint256 prosperity;
        uint256 timestamp;
    }

    struct BuildingNFT {
        uint256 tokenId;
        string buildingType; // e.g. "Quantum Generator", "Cyber Tower", "Monad Citadel"
        address owner;
        uint256 timestamp;
    }

    mapping(uint256 => Round) public rounds;
    mapping(uint256 => BuildingNFT) public buildings;

    event RoundFinalized(
        uint256 indexed roundId,
        uint8 winner,
        uint256 votesA,
        uint256 votesB,
        uint256 prosperity,
        uint256 timestamp
    );

    event BuildingMinted(
        uint256 indexed tokenId,
        address indexed owner,
        string buildingType,
        uint256 timestamp
    );

    modifier onlyRelayer() {
        require(msg.sender == relayer, "Unauthorized relayer");
        _;
    }

    constructor() {
        relayer = msg.sender;
    }

    /**
     * @notice Finalize a God Event disaster round on Monad Testnet.
     */
    function finalizeRound(
        uint256 roundId,
        uint8 winner,
        uint256 votesA,
        uint256 votesB,
        uint256 prosperity
    ) external onlyRelayer {
        rounds[roundId] = Round({
            roundId: roundId,
            winner: winner,
            votesA: votesA,
            votesB: votesB,
            prosperity: prosperity,
            timestamp: block.timestamp
        });

        currentRound = roundId;

        emit RoundFinalized(
            roundId,
            winner,
            votesA,
            votesB,
            prosperity,
            block.timestamp
        );
    }

    /**
     * @notice Mint a City Building NFT on Monad Testnet to celebrate city milestone achievements.
     */
    function mintBuilding(
        address recipient,
        string calldata buildingType
    ) external onlyRelayer returns (uint256) {
        uint256 tokenId = nextTokenId++;
        buildings[tokenId] = BuildingNFT({
            tokenId: tokenId,
            buildingType: buildingType,
            owner: recipient,
            timestamp: block.timestamp
        });

        emit BuildingMinted(tokenId, recipient, buildingType, block.timestamp);
        return tokenId;
    }
}
