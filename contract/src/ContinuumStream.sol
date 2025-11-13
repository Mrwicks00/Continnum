// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

import "@openzeppelin/contracts/token/ERC20/IERC20.sol";
import "@openzeppelin/contracts/token/ERC20/utils/SafeERC20.sol";
import "@openzeppelin/contracts/utils/ReentrancyGuard.sol";
import "./interfaces/IContinuumStream.sol";

/**
 * @title ContinuumStream
 * @notice Core contract for managing individual payment streams with ERC20 tokens
 * @dev Implements real-time money streaming with per-second payment calculations
 */
contract ContinuumStream is IContinuumStream, ReentrancyGuard {
    using SafeERC20 for IERC20;

    // State variables
    address public immutable sender;
    address public immutable recipient;
    address public immutable token;
    uint256 public immutable flowRate; // Tokens per second (in wei)

    uint256 public startTime;
    uint256 public stopTime;
    uint256 public balance;
    uint256 public withdrawn;
    bool public isActive;

    // Errors
    error OnlySender();
    error OnlyRecipient();
    error StreamNotActive();
    error StreamAlreadyActive();
    error StreamAlreadyStopped();
    error InvalidAmount();
    error InsufficientBalance();
    error NoFundsAvailable();

    /**
     * @notice Creates a new payment stream
     * @param _sender Address of the payer
     * @param _recipient Address of the payee
     * @param _token Address of the ERC20 token to stream
     * @param _flowRate Amount of tokens to stream per second (in wei)
     */
    constructor(
        address _sender,
        address _recipient,
        address _token,
        uint256 _flowRate
    ) {
        require(_sender != address(0), "Invalid sender");
        require(_recipient != address(0), "Invalid recipient");
        require(_token != address(0), "Invalid token");
        require(_flowRate > 0, "Invalid flow rate");
        require(_sender != _recipient, "Sender cannot be recipient");

        sender = _sender;
        recipient = _recipient;
        token = _token;
        flowRate = _flowRate;

        emit StreamCreated(_sender, _recipient, _token, _flowRate);
    }

    /**
     * @notice Deposits tokens into the stream
     * @param amount Amount of tokens to deposit
     */
    function deposit(uint256 amount) external nonReentrant {
        if (amount == 0) revert InvalidAmount();

        balance += amount;
        IERC20(token).safeTransferFrom(msg.sender, address(this), amount);

        emit Deposited(msg.sender, amount);
    }

    /**
     * @notice Starts the payment stream
     * @dev Can only be called by sender when stream is not active
     */
    function startStream() external {
        if (msg.sender != sender) revert OnlySender();
        if (isActive) revert StreamAlreadyActive();
        if (balance == 0) revert InsufficientBalance();

        isActive = true;
        startTime = block.timestamp;
        stopTime = 0;

        emit StreamStarted(startTime);
    }

    /**
     * @notice Stops the payment stream
     * @dev Can only be called by sender when stream is active
     */
    function stopStream() external nonReentrant {
        if (msg.sender != sender) revert OnlySender();
        if (!isActive) revert StreamNotActive();

        isActive = false;
        stopTime = block.timestamp;

        uint256 streamed = getStreamedAmount();

        emit StreamStopped(stopTime, streamed);
    }

    /**
     * @notice Allows recipient to withdraw streamed tokens
     * @dev Transfers available balance to recipient
     */
    function withdraw() external nonReentrant {
        if (msg.sender != recipient) revert OnlyRecipient();

        uint256 available = getAvailableBalance();
        if (available == 0) revert NoFundsAvailable();

        withdrawn += available;
        IERC20(token).safeTransfer(recipient, available);

        emit Withdrawn(recipient, available);
    }

    /**
     * @notice Withdraws all available funds and refunds sender
     * @dev Can be called by recipient to claim and return remaining balance
     */
    function withdrawAll() external nonReentrant {
        if (msg.sender != recipient) revert OnlyRecipient();

        uint256 available = getAvailableBalance();
        uint256 refundable = getRefundableAmount();

        if (available > 0) {
            withdrawn += available;
            IERC20(token).safeTransfer(recipient, available);
            emit Withdrawn(recipient, available);
        }

        if (refundable > 0) {
            balance = 0;
            IERC20(token).safeTransfer(sender, refundable);
        }

        if (isActive) {
            isActive = false;
            stopTime = block.timestamp;
            emit StreamStopped(stopTime, withdrawn);
        }
    }

    /**
     * @notice Emergency cancellation - refunds all remaining balance to sender
     * @dev Can only be called by sender
     */
    function cancelStream() external nonReentrant {
        if (msg.sender != sender) revert OnlySender();

        uint256 available = getAvailableBalance();
        uint256 refundable = getRefundableAmount();

        // Transfer any owed amount to recipient first
        if (available > 0) {
            withdrawn += available;
            IERC20(token).safeTransfer(recipient, available);
            emit Withdrawn(recipient, available);
        }

        // Refund remaining balance to sender
        if (refundable > 0) {
            uint256 refundAmount = refundable;
            balance = 0;
            IERC20(token).safeTransfer(sender, refundAmount);
            emit StreamCancelled(refundAmount);
        }

        if (isActive) {
            isActive = false;
            stopTime = block.timestamp;
            emit StreamStopped(stopTime, withdrawn);
        }
    }

    /**
     * @notice Calculates total amount streamed so far
     * @return Total tokens streamed (in wei)
     */
    function getStreamedAmount() public view returns (uint256) {
        if (startTime == 0) return 0;

        uint256 endTime = isActive ? block.timestamp : stopTime;
        uint256 duration = endTime - startTime;
        uint256 totalStreamed = duration * flowRate;

        // Cap at available balance
        uint256 maxStreamable = balance + withdrawn;
        return totalStreamed > maxStreamable ? maxStreamable : totalStreamed;
    }

    /**
     * @notice Calculates amount available for recipient to withdraw
     * @return Available tokens for withdrawal (in wei)
     */
    function getAvailableBalance() public view returns (uint256) {
        uint256 streamed = getStreamedAmount();
        return streamed > withdrawn ? streamed - withdrawn : 0;
    }

    /**
     * @notice Calculates amount refundable to sender
     * @return Refundable tokens (in wei)
     */
    function getRefundableAmount() public view returns (uint256) {
        uint256 streamed = getStreamedAmount();
        uint256 totalDeposited = balance + withdrawn;
        return totalDeposited > streamed ? totalDeposited - streamed : 0;
    }

    /**
     * @notice Gets the duration the stream has been running
     * @return Duration in seconds
     */
    function getStreamDuration() public view returns (uint256) {
        if (startTime == 0) return 0;
        uint256 endTime = isActive ? block.timestamp : stopTime;
        return endTime - startTime;
    }

    /**
     * @notice Estimates time remaining until balance depletes
     * @return Time remaining in seconds (0 if stream is stopped or balance depleted)
     */
    function getTimeRemaining() public view returns (uint256) {
        if (!isActive || balance == 0) return 0;

        uint256 available = getAvailableBalance();
        uint256 remaining = balance > available ? balance - available : 0;

        return remaining / flowRate;
    }

    /**
     * @notice Gets complete stream details
     * @return _sender Address of the payer
     * @return _recipient Address of the payee
     * @return _token Address of the ERC20 token
     * @return _flowRate Tokens per second
     * @return _balance Current deposited balance
     * @return _withdrawn Amount already withdrawn
     * @return _startTime Stream start timestamp
     * @return _stopTime Stream stop timestamp
     * @return _isActive Whether stream is currently active
     */
    function getStreamDetails()
        external
        view
        returns (
            address _sender,
            address _recipient,
            address _token,
            uint256 _flowRate,
            uint256 _balance,
            uint256 _withdrawn,
            uint256 _startTime,
            uint256 _stopTime,
            bool _isActive
        )
    {
        return (
            sender,
            recipient,
            token,
            flowRate,
            balance,
            withdrawn,
            startTime,
            stopTime,
            isActive
        );
    }
}
