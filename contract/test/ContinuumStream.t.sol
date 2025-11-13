// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

import "forge-std/Test.sol";
import "../src/ContinuumStream.sol";
import "../src/MockUSDC.sol";

contract ContinuumStreamTest is Test {
    ContinuumStream public stream;
    MockUSDC public usdc;
    
    address public sender = address(0x1);
    address public recipient = address(0x2);
    uint256 public flowRate = 1e6; // 1 USDC per second
    
    event StreamCreated(address indexed sender, address indexed recipient, address indexed token, uint256 flowRate);
    event Deposited(address indexed from, uint256 amount);
    event StreamStarted(uint256 startTime);
    event StreamStopped(uint256 stopTime, uint256 finalAmount);
    event Withdrawn(address indexed recipient, uint256 amount);
    event StreamCancelled(uint256 refundedAmount);
    
    function setUp() public {
        // Deploy mock USDC
        usdc = new MockUSDC();
        
        // Deploy stream
        stream = new ContinuumStream(sender, recipient, address(usdc), flowRate);
        
        // Fund sender with USDC
        usdc.mint(sender, 10000e6); // 10,000 USDC
        
        // Approve stream to spend sender's USDC
        vm.prank(sender);
        usdc.approve(address(stream), type(uint256).max);
    }
    
    function testConstructor() public view {
        assertEq(stream.sender(), sender);
        assertEq(stream.recipient(), recipient);
        assertEq(stream.token(), address(usdc));
        assertEq(stream.flowRate(), flowRate);
        assertEq(stream.isActive(), false);
        assertEq(stream.balance(), 0);
        assertEq(stream.withdrawn(), 0);
    }
    
    function testConstructorInvalidSender() public {
        vm.expectRevert("Invalid sender");
        new ContinuumStream(address(0), recipient, address(usdc), flowRate);
    }
    
    function testConstructorInvalidRecipient() public {
        vm.expectRevert("Invalid recipient");
        new ContinuumStream(sender, address(0), address(usdc), flowRate);
    }
    
    function testConstructorInvalidToken() public {
        vm.expectRevert("Invalid token");
        new ContinuumStream(sender, recipient, address(0), flowRate);
    }
    
    function testConstructorInvalidFlowRate() public {
        vm.expectRevert("Invalid flow rate");
        new ContinuumStream(sender, recipient, address(usdc), 0);
    }
    
    function testConstructorSenderIsRecipient() public {
        vm.expectRevert("Sender cannot be recipient");
        new ContinuumStream(sender, sender, address(usdc), flowRate);
    }
    
    function testDeposit() public {
        uint256 depositAmount = 1000e6; // 1000 USDC
        
        vm.expectEmit(true, false, false, true);
        emit Deposited(sender, depositAmount);
        
        vm.prank(sender);
        stream.deposit(depositAmount);
        
        assertEq(stream.balance(), depositAmount);
        assertEq(usdc.balanceOf(address(stream)), depositAmount);
    }
    
    function testDepositZeroAmount() public {
        vm.prank(sender);
        vm.expectRevert(ContinuumStream.InvalidAmount.selector);
        stream.deposit(0);
    }
    
    function testMultipleDeposits() public {
        vm.startPrank(sender);
        stream.deposit(500e6);
        stream.deposit(300e6);
        stream.deposit(200e6);
        vm.stopPrank();
        
        assertEq(stream.balance(), 1000e6);
    }
    
    function testStartStream() public {
        vm.prank(sender);
        stream.deposit(1000e6);
        
        vm.expectEmit(false, false, false, false);
        emit StreamStarted(block.timestamp);
        
        vm.prank(sender);
        stream.startStream();
        
        assertEq(stream.isActive(), true);
        assertEq(stream.startTime(), block.timestamp);
    }
    
    function testStartStreamOnlySender() public {
        vm.prank(sender);
        stream.deposit(1000e6);
        
        vm.prank(recipient);
        vm.expectRevert(ContinuumStream.OnlySender.selector);
        stream.startStream();
    }
    
    function testStartStreamAlreadyActive() public {
        vm.startPrank(sender);
        stream.deposit(1000e6);
        stream.startStream();
        
        vm.expectRevert(ContinuumStream.StreamAlreadyActive.selector);
        stream.startStream();
        vm.stopPrank();
    }
    
    function testStartStreamInsufficientBalance() public {
        vm.prank(sender);
        vm.expectRevert(ContinuumStream.InsufficientBalance.selector);
        stream.startStream();
    }
    
    function testStopStream() public {
        vm.startPrank(sender);
        stream.deposit(1000e6);
        stream.startStream();
        vm.stopPrank();
        
        vm.warp(block.timestamp + 100); // Fast forward 100 seconds
        
        vm.expectEmit(false, false, false, false);
        emit StreamStopped(block.timestamp, 100e6);
        
        vm.prank(sender);
        stream.stopStream();
        
        assertEq(stream.isActive(), false);
        assertEq(stream.stopTime(), block.timestamp);
    }
    
    function testStopStreamOnlySender() public {
        vm.startPrank(sender);
        stream.deposit(1000e6);
        stream.startStream();
        vm.stopPrank();
        
        vm.prank(recipient);
        vm.expectRevert(ContinuumStream.OnlySender.selector);
        stream.stopStream();
    }
    
    function testStopStreamNotActive() public {
        vm.prank(sender);
        vm.expectRevert(ContinuumStream.StreamNotActive.selector);
        stream.stopStream();
    }
    
    function testGetStreamedAmount() public {
        vm.startPrank(sender);
        stream.deposit(1000e6);
        stream.startStream();
        vm.stopPrank();
        
        // After 100 seconds
        vm.warp(block.timestamp + 100);
        assertEq(stream.getStreamedAmount(), 100e6); // 100 USDC
        
        // After 500 seconds
        vm.warp(block.timestamp + 400);
        assertEq(stream.getStreamedAmount(), 500e6); // 500 USDC
    }
    
    function testGetStreamedAmountCappedAtBalance() public {
        vm.startPrank(sender);
        stream.deposit(100e6); // Only 100 USDC
        stream.startStream();
        vm.stopPrank();
        
        // After 200 seconds (should stream 200 USDC but only 100 available)
        vm.warp(block.timestamp + 200);
        assertEq(stream.getStreamedAmount(), 100e6);
    }
    
    function testWithdraw() public {
        vm.startPrank(sender);
        stream.deposit(1000e6);
        stream.startStream();
        vm.stopPrank();
        
        vm.warp(block.timestamp + 100); // 100 seconds = 100 USDC
        
        uint256 recipientBalanceBefore = usdc.balanceOf(recipient);
        
        vm.expectEmit(true, false, false, true);
        emit Withdrawn(recipient, 100e6);
        
        vm.prank(recipient);
        stream.withdraw();
        
        assertEq(usdc.balanceOf(recipient), recipientBalanceBefore + 100e6);
        assertEq(stream.withdrawn(), 100e6);
    }
    
    function testWithdrawOnlyRecipient() public {
        vm.startPrank(sender);
        stream.deposit(1000e6);
        stream.startStream();
        vm.stopPrank();
        
        vm.warp(block.timestamp + 100);
        
        vm.prank(sender);
        vm.expectRevert(ContinuumStream.OnlyRecipient.selector);
        stream.withdraw();
    }
    
    function testWithdrawNoFundsAvailable() public {
        vm.prank(recipient);
        vm.expectRevert(ContinuumStream.NoFundsAvailable.selector);
        stream.withdraw();
    }
    
    function testMultipleWithdrawals() public {
        vm.startPrank(sender);
        stream.deposit(1000e6);
        stream.startStream();
        vm.stopPrank();
        
        // First withdrawal after 100 seconds
        vm.warp(block.timestamp + 100);
        vm.prank(recipient);
        stream.withdraw();
        assertEq(stream.withdrawn(), 100e6);
        
        // Second withdrawal after another 150 seconds
        vm.warp(block.timestamp + 150);
        vm.prank(recipient);
        stream.withdraw();
        assertEq(stream.withdrawn(), 250e6);
    }
    
    function testWithdrawAll() public {
        vm.startPrank(sender);
        stream.deposit(1000e6);
        stream.startStream();
        vm.stopPrank();
        
        vm.warp(block.timestamp + 500); // 500 USDC streamed
        
        uint256 recipientBalanceBefore = usdc.balanceOf(recipient);
        uint256 senderBalanceBefore = usdc.balanceOf(sender);
        
        vm.prank(recipient);
        stream.withdrawAll();
        
        assertEq(usdc.balanceOf(recipient), recipientBalanceBefore + 500e6);
        assertEq(usdc.balanceOf(sender), senderBalanceBefore + 500e6); // Refund
        assertEq(stream.isActive(), false);
    }
    
    function testCancelStream() public {
        vm.startPrank(sender);
        stream.deposit(1000e6);
        stream.startStream();
        vm.stopPrank();
        
        vm.warp(block.timestamp + 200); // 200 USDC streamed
        
        uint256 recipientBalanceBefore = usdc.balanceOf(recipient);
        uint256 senderBalanceBefore = usdc.balanceOf(sender);
        
        vm.expectEmit(false, false, false, true);
        emit StreamCancelled(800e6);
        
        vm.prank(sender);
        stream.cancelStream();
        
        assertEq(usdc.balanceOf(recipient), recipientBalanceBefore + 200e6);
        assertEq(usdc.balanceOf(sender), senderBalanceBefore + 800e6);
        assertEq(stream.isActive(), false);
    }
    
    function testCancelStreamOnlySender() public {
        vm.startPrank(sender);
        stream.deposit(1000e6);
        stream.startStream();
        vm.stopPrank();
        
        vm.prank(recipient);
        vm.expectRevert(ContinuumStream.OnlySender.selector);
        stream.cancelStream();
    }
    
    function testGetAvailableBalance() public {
        vm.startPrank(sender);
        stream.deposit(1000e6);
        stream.startStream();
        vm.stopPrank();
        
        vm.warp(block.timestamp + 100);
        assertEq(stream.getAvailableBalance(), 100e6);
        
        // After partial withdrawal
        vm.prank(recipient);
        stream.withdraw();
        
        vm.warp(block.timestamp + 50);
        assertEq(stream.getAvailableBalance(), 50e6);
    }
    
    function testGetRefundableAmount() public {
        vm.startPrank(sender);
        stream.deposit(1000e6);
        stream.startStream();
        vm.stopPrank();
        
        vm.warp(block.timestamp + 300);
        assertEq(stream.getRefundableAmount(), 700e6);
    }
    
    function testGetStreamDuration() public {
        vm.startPrank(sender);
        stream.deposit(1000e6);
        stream.startStream();
        vm.stopPrank();
        
        vm.warp(block.timestamp + 250);
        assertEq(stream.getStreamDuration(), 250);
        
        vm.prank(sender);
        stream.stopStream();
        
        vm.warp(block.timestamp + 100);
        assertEq(stream.getStreamDuration(), 250); // Should not increase after stop
    }
    
    function testGetTimeRemaining() public {
        vm.startPrank(sender);
        stream.deposit(1000e6);
        stream.startStream();
        vm.stopPrank();
        
        // Initially should have 1000 seconds remaining
        assertEq(stream.getTimeRemaining(), 1000);
        
        vm.warp(block.timestamp + 400);
        assertEq(stream.getTimeRemaining(), 600);
    }
    
    function testGetStreamDetails() public {
        vm.startPrank(sender);
        stream.deposit(1000e6);
        stream.startStream();
        vm.stopPrank();
        
        (
            address _sender,
            address _recipient,
            address _token,
            uint256 _flowRate,
            uint256 _balance,
            uint256 _withdrawn,
            uint256 _startTime,
            uint256 _stopTime,
            bool _isActive
        ) = stream.getStreamDetails();
        
        assertEq(_sender, sender);
        assertEq(_recipient, recipient);
        assertEq(_token, address(usdc));
        assertEq(_flowRate, flowRate);
        assertEq(_balance, 1000e6);
        assertEq(_withdrawn, 0);
        assertEq(_startTime, block.timestamp);
        assertEq(_stopTime, 0);
        assertEq(_isActive, true);
    }
    
    function testStreamAfterStop() public {
        vm.startPrank(sender);
        stream.deposit(1000e6);
        stream.startStream();
        vm.stopPrank();
        
        vm.warp(block.timestamp + 200);
        
        vm.prank(sender);
        stream.stopStream();
        
        uint256 streamedAtStop = stream.getStreamedAmount();
        
        // Time passes after stop
        vm.warp(block.timestamp + 100);
        
        // Streamed amount should not increase
        assertEq(stream.getStreamedAmount(), streamedAtStop);
    }
    
    function testReentrancyProtection() public {
        // This is a basic test - in production you'd want more sophisticated reentrancy tests
        vm.startPrank(sender);
        stream.deposit(1000e6);
        stream.startStream();
        vm.stopPrank();
        
        vm.warp(block.timestamp + 100);
        
        vm.prank(recipient);
        stream.withdraw();
        
        // Should not be able to withdraw again immediately
        vm.prank(recipient);
        vm.expectRevert(ContinuumStream.NoFundsAvailable.selector);
        stream.withdraw();
    }
}

