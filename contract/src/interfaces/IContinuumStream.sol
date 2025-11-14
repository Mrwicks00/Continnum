// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

/**
 * @title IContinuumStream
 * @notice Interface for Continuum payment stream contracts
 */
interface IContinuumStream {
    // Events
    event StreamCreated(
        address indexed sender,
        address indexed recipient,
        address indexed token,
        uint256 flowRate
    );
    event Deposited(address indexed from, uint256 amount);
    event StreamStarted(uint256 startTime);
    event StreamStopped(uint256 stopTime, uint256 finalAmount);
    event Withdrawn(address indexed recipient, uint256 amount);
    event StreamCancelled(uint256 refundedAmount);

    // Core Functions
    function deposit(uint256 amount) external;

    function startStream() external;

    function stopStream() external;

    function withdraw() external;

    function withdrawAll() external;

    function cancelStream() external;

    // View Functions
    function getStreamedAmount() external view returns (uint256);

    function getAvailableBalance() external view returns (uint256);

    function getRefundableAmount() external view returns (uint256);

    function getStreamDuration() external view returns (uint256);

    function getTimeRemaining() external view returns (uint256);

    function getStreamDetails()
        external
        view
        returns (
            address sender,
            address recipient,
            address token,
            uint256 flowRate,
            uint256 balance,
            uint256 withdrawn,
            uint256 startTime,
            uint256 stopTime,
            bool isActive
        );

    // State Variables (getters)
    function sender() external view returns (address);

    function recipient() external view returns (address);

    function token() external view returns (address);

    function flowRate() external view returns (uint256);

    function startTime() external view returns (uint256);

    function stopTime() external view returns (uint256);

    function balance() external view returns (uint256);

    function withdrawn() external view returns (uint256);

    function isActive() external view returns (bool);
}


