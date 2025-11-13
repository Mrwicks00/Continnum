# Continuum Smart Contracts

Real-time money streaming protocol on Base Sepolia using ERC20 tokens (MockUSDC).

## Overview

Continuum enables per-second payment streaming with instant withdrawals and automatic refunds. Built with Foundry for gas-optimized, secure smart contracts.

## Contracts

### Core Contracts

- **ContinuumStream.sol** - Individual payment stream logic with ERC20 support
- **ContinuumFactory.sol** - Factory for creating and managing streams
- **MockUSDC.sol** - Test USDC token (6 decimals) with faucet function

### Interfaces

- **IContinuumStream.sol** - Standard interface for stream contracts

## Features

- ✅ Per-second payment streaming
- ✅ Real-time balance calculations
- ✅ Instant withdrawals for recipients
- ✅ Automatic refunds for senders
- ✅ Emergency cancellation
- ✅ ERC20 token support (MockUSDC)
- ✅ Gas-optimized with immutable variables
- ✅ Reentrancy protection
- ✅ Comprehensive test coverage

## Installation

```bash
# Install dependencies
forge install

# Build contracts
forge build

# Run tests
forge test -vv

# Run tests with gas reporting
forge test --gas-report
```

## Testing

All contracts have comprehensive test coverage:

```bash
# Run all tests
forge test -vv

# Run specific test file
forge test --match-path test/ContinuumStream.t.sol -vv

# Run with coverage
forge coverage
```

### Test Results

- ✅ 32 tests for ContinuumStream
- ✅ 16 tests for ContinuumFactory
- ✅ All tests passing

## Deployment

### Setup Environment

Create a `.env` file (never commit this):

```bash
PRIVATE_KEY=your_private_key_here
BASE_SEPOLIA_RPC_URL=https://sepolia.base.org
BASESCAN_API_KEY=your_basescan_api_key_here
```

### Deploy to Base Sepolia

```bash
# Load environment variables
source .env

# Deploy contracts
forge script script/Deploy.s.sol:Deploy \
  --rpc-url $BASE_SEPOLIA_RPC_URL \
  --broadcast \
  --verify

# Deployment addresses will be saved to deployments/base_sepolia.json
```

## Usage Examples

### Creating a Stream

```solidity
// 1. Approve factory to spend your USDC
usdc.approve(address(factory), depositAmount);

// 2. Create stream with initial deposit
address stream = factory.createStreamWithDeposit(
    recipient,      // Who receives the stream
    address(usdc),  // Token to stream
    1e6,           // Flow rate: 1 USDC per second
    1000e6         // Initial deposit: 1000 USDC
);

// 3. Start the stream
ContinuumStream(stream).startStream();
```

### Withdrawing from a Stream

```solidity
// Check available balance
uint256 available = stream.getAvailableBalance();

// Withdraw earned funds
stream.withdraw();

// Or withdraw all and refund sender
stream.withdrawAll();
```

### Managing a Stream

```solidity
// Add more funds
usdc.approve(address(stream), additionalAmount);
stream.deposit(additionalAmount);

// Stop the stream (sender only)
stream.stopStream();

// Cancel and refund (sender only)
stream.cancelStream();

// Get stream details
(
    address sender,
    address recipient,
    address token,
    uint256 flowRate,
    uint256 balance,
    uint256 withdrawn,
    uint256 startTime,
    uint256 stopTime,
    bool isActive
) = stream.getStreamDetails();
```

## Contract Architecture

```
ContinuumFactory
├── Creates new ContinuumStream instances
├── Tracks all streams by user (sender/recipient)
└── Handles initial deposits

ContinuumStream
├── Manages individual payment streams
├── Handles deposits and withdrawals
├── Calculates real-time streamed amounts
└── Enforces sender/recipient permissions

MockUSDC
├── ERC20 token with 6 decimals
├── Faucet function for testing
└── Mintable by owner
```

## Gas Optimization

- Immutable variables for sender, recipient, token, and flowRate
- Efficient storage packing
- Minimal SLOAD operations
- SafeERC20 for secure token transfers

## Security Features

- ✅ ReentrancyGuard on all withdrawal functions
- ✅ Custom errors for gas efficiency
- ✅ Access control (sender/recipient only functions)
- ✅ Integer overflow protection (Solidity 0.8+)
- ✅ SafeERC20 for token transfers
- ✅ Comprehensive input validation

## Frontend Integration

Key functions for frontend:

```solidity
// Real-time balance updates
stream.getStreamedAmount()      // Total streamed so far
stream.getAvailableBalance()    // Claimable by recipient
stream.getRefundableAmount()    // Refundable to sender
stream.getTimeRemaining()       // Seconds until balance depletes

// Stream management
stream.deposit(amount)          // Add funds
stream.withdraw()               // Claim funds
stream.startStream()            // Activate stream
stream.stopStream()             // Deactivate stream
```

## Development

```bash
# Format code
forge fmt

# Run linter
forge lint

# Generate documentation
forge doc

# Clean build artifacts
forge clean
```

## License

MIT

## Support

For issues or questions, please open an issue on GitHub.
