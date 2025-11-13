// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

import "./ContinuumStream.sol";
import "@openzeppelin/contracts/token/ERC20/IERC20.sol";

/**
 * @title ContinuumFactory
 * @notice Factory contract for creating and managing Continuum payment streams
 * @dev Uses CREATE2 for deterministic stream addresses
 */
contract ContinuumFactory {
    // State variables
    mapping(address => address[]) public userStreams;
    address[] public allStreams;
    uint256 public streamCount;

    // Events
    event StreamDeployed(
        address indexed stream,
        address indexed sender,
        address indexed recipient,
        address token,
        uint256 flowRate
    );

    // Errors
    error InvalidRecipient();
    error InvalidToken();
    error InvalidFlowRate();
    error DeploymentFailed();

    /**
     * @notice Creates a new payment stream
     * @param recipient Address to receive the stream
     * @param token ERC20 token address to stream
     * @param flowRate Amount of tokens per second (in wei)
     * @return stream Address of the newly created stream
     */
    function createStream(
        address recipient,
        address token,
        uint256 flowRate
    ) external returns (address stream) {
        if (recipient == address(0)) revert InvalidRecipient();
        if (token == address(0)) revert InvalidToken();
        if (flowRate == 0) revert InvalidFlowRate();
        if (msg.sender == recipient) revert InvalidRecipient();

        // Deploy new stream
        stream = address(
            new ContinuumStream(msg.sender, recipient, token, flowRate)
        );

        // Track stream
        userStreams[msg.sender].push(stream);
        userStreams[recipient].push(stream);
        allStreams.push(stream);
        streamCount++;

        emit StreamDeployed(stream, msg.sender, recipient, token, flowRate);
    }

    /**
     * @notice Creates a new stream with initial deposit
     * @param recipient Address to receive the stream
     * @param token ERC20 token address to stream
     * @param flowRate Amount of tokens per second (in wei)
     * @param depositAmount Initial deposit amount
     * @return stream Address of the newly created stream
     */
    function createStreamWithDeposit(
        address recipient,
        address token,
        uint256 flowRate,
        uint256 depositAmount
    ) external returns (address stream) {
        stream = this.createStream(recipient, token, flowRate);

        // Transfer tokens from sender to stream
        if (depositAmount > 0) {
            IERC20(token).transferFrom(
                msg.sender,
                address(this),
                depositAmount
            );
            IERC20(token).approve(stream, depositAmount);
            ContinuumStream(stream).deposit(depositAmount);
        }
    }

    /**
     * @notice Gets all streams for a specific user (as sender or recipient)
     * @param user Address to query
     * @return Array of stream addresses
     */
    function getStreamsByUser(
        address user
    ) external view returns (address[] memory) {
        return userStreams[user];
    }

    /**
     * @notice Gets streams where user is the sender
     * @param sender Address to query
     * @return streams Array of stream addresses
     */
    function getStreamsBySender(
        address sender
    ) external view returns (address[] memory streams) {
        address[] memory userStreamList = userStreams[sender];
        uint256 count = 0;

        // Count streams where user is sender
        for (uint256 i = 0; i < userStreamList.length; i++) {
            if (ContinuumStream(userStreamList[i]).sender() == sender) {
                count++;
            }
        }

        // Build result array
        streams = new address[](count);
        uint256 index = 0;
        for (uint256 i = 0; i < userStreamList.length; i++) {
            if (ContinuumStream(userStreamList[i]).sender() == sender) {
                streams[index] = userStreamList[i];
                index++;
            }
        }
    }

    /**
     * @notice Gets streams where user is the recipient
     * @param recipient Address to query
     * @return streams Array of stream addresses
     */
    function getStreamsByRecipient(
        address recipient
    ) external view returns (address[] memory streams) {
        address[] memory userStreamList = userStreams[recipient];
        uint256 count = 0;

        // Count streams where user is recipient
        for (uint256 i = 0; i < userStreamList.length; i++) {
            if (ContinuumStream(userStreamList[i]).recipient() == recipient) {
                count++;
            }
        }

        // Build result array
        streams = new address[](count);
        uint256 index = 0;
        for (uint256 i = 0; i < userStreamList.length; i++) {
            if (ContinuumStream(userStreamList[i]).recipient() == recipient) {
                streams[index] = userStreamList[i];
                index++;
            }
        }
    }

    /**
     * @notice Gets all created streams
     * @return Array of all stream addresses
     */
    function getAllStreams() external view returns (address[] memory) {
        return allStreams;
    }

    /**
     * @notice Gets total number of streams created
     * @return Total stream count
     */
    function getStreamCount() external view returns (uint256) {
        return streamCount;
    }
}
