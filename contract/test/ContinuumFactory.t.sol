// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

import "forge-std/Test.sol";
import "../src/ContinuumFactory.sol";
import "../src/ContinuumStream.sol";
import "../src/MockUSDC.sol";

contract ContinuumFactoryTest is Test {
    ContinuumFactory public factory;
    MockUSDC public usdc;
    
    address public sender = address(0x1);
    address public recipient = address(0x2);
    uint256 public flowRate = 1e6; // 1 USDC per second
    
    event StreamDeployed(
        address indexed stream,
        address indexed sender,
        address indexed recipient,
        address token,
        uint256 flowRate
    );
    
    function setUp() public {
        factory = new ContinuumFactory();
        usdc = new MockUSDC();
        
        // Fund sender
        usdc.mint(sender, 10000e6);
        
        vm.prank(sender);
        usdc.approve(address(factory), type(uint256).max);
    }
    
    function testCreateStream() public {
        vm.expectEmit(false, true, true, true);
        emit StreamDeployed(address(0), sender, recipient, address(usdc), flowRate);
        
        vm.prank(sender);
        address streamAddress = factory.createStream(recipient, address(usdc), flowRate);
        
        assertTrue(streamAddress != address(0));
        assertEq(factory.streamCount(), 1);
        
        ContinuumStream stream = ContinuumStream(streamAddress);
        assertEq(stream.sender(), sender);
        assertEq(stream.recipient(), recipient);
        assertEq(stream.token(), address(usdc));
        assertEq(stream.flowRate(), flowRate);
    }
    
    function testCreateStreamInvalidRecipient() public {
        vm.prank(sender);
        vm.expectRevert(ContinuumFactory.InvalidRecipient.selector);
        factory.createStream(address(0), address(usdc), flowRate);
    }
    
    function testCreateStreamInvalidToken() public {
        vm.prank(sender);
        vm.expectRevert(ContinuumFactory.InvalidToken.selector);
        factory.createStream(recipient, address(0), flowRate);
    }
    
    function testCreateStreamInvalidFlowRate() public {
        vm.prank(sender);
        vm.expectRevert(ContinuumFactory.InvalidFlowRate.selector);
        factory.createStream(recipient, address(usdc), 0);
    }
    
    function testCreateStreamSenderIsRecipient() public {
        vm.prank(sender);
        vm.expectRevert(ContinuumFactory.InvalidRecipient.selector);
        factory.createStream(sender, address(usdc), flowRate);
    }
    
    function testCreateStreamWithDeposit() public {
        uint256 depositAmount = 1000e6;
        
        vm.prank(sender);
        address streamAddress = factory.createStreamWithDeposit(
            recipient,
            address(usdc),
            flowRate,
            depositAmount
        );
        
        ContinuumStream stream = ContinuumStream(streamAddress);
        assertEq(stream.balance(), depositAmount);
        assertEq(usdc.balanceOf(streamAddress), depositAmount);
    }
    
    function testCreateMultipleStreams() public {
        address recipient2 = address(0x3);
        address recipient3 = address(0x4);
        
        vm.startPrank(sender);
        factory.createStream(recipient, address(usdc), flowRate);
        factory.createStream(recipient2, address(usdc), flowRate * 2);
        factory.createStream(recipient3, address(usdc), flowRate * 3);
        vm.stopPrank();
        
        assertEq(factory.streamCount(), 3);
        
        address[] memory allStreams = factory.getAllStreams();
        assertEq(allStreams.length, 3);
    }
    
    function testGetStreamsByUser() public {
        vm.startPrank(sender);
        address stream1 = factory.createStream(recipient, address(usdc), flowRate);
        address stream2 = factory.createStream(recipient, address(usdc), flowRate * 2);
        vm.stopPrank();
        
        address[] memory senderStreams = factory.getStreamsByUser(sender);
        assertEq(senderStreams.length, 2);
        assertEq(senderStreams[0], stream1);
        assertEq(senderStreams[1], stream2);
        
        address[] memory recipientStreams = factory.getStreamsByUser(recipient);
        assertEq(recipientStreams.length, 2);
    }
    
    function testGetStreamsBySender() public {
        address recipient2 = address(0x3);
        
        vm.startPrank(sender);
        address stream1 = factory.createStream(recipient, address(usdc), flowRate);
        address stream2 = factory.createStream(recipient2, address(usdc), flowRate);
        vm.stopPrank();
        
        address[] memory senderStreams = factory.getStreamsBySender(sender);
        assertEq(senderStreams.length, 2);
        assertEq(senderStreams[0], stream1);
        assertEq(senderStreams[1], stream2);
        
        // Recipient should have no streams as sender
        address[] memory recipientStreams = factory.getStreamsBySender(recipient);
        assertEq(recipientStreams.length, 0);
    }
    
    function testGetStreamsByRecipient() public {
        address sender2 = address(0x5);
        usdc.mint(sender2, 10000e6);
        
        vm.prank(sender2);
        usdc.approve(address(factory), type(uint256).max);
        
        vm.prank(sender);
        address stream1 = factory.createStream(recipient, address(usdc), flowRate);
        
        vm.prank(sender2);
        address stream2 = factory.createStream(recipient, address(usdc), flowRate);
        
        address[] memory recipientStreams = factory.getStreamsByRecipient(recipient);
        assertEq(recipientStreams.length, 2);
        assertEq(recipientStreams[0], stream1);
        assertEq(recipientStreams[1], stream2);
        
        // Sender should have no streams as recipient
        address[] memory senderStreams = factory.getStreamsByRecipient(sender);
        assertEq(senderStreams.length, 0);
    }
    
    function testGetAllStreams() public {
        address recipient2 = address(0x3);
        address recipient3 = address(0x4);
        
        vm.startPrank(sender);
        address stream1 = factory.createStream(recipient, address(usdc), flowRate);
        address stream2 = factory.createStream(recipient2, address(usdc), flowRate);
        address stream3 = factory.createStream(recipient3, address(usdc), flowRate);
        vm.stopPrank();
        
        address[] memory allStreams = factory.getAllStreams();
        assertEq(allStreams.length, 3);
        assertEq(allStreams[0], stream1);
        assertEq(allStreams[1], stream2);
        assertEq(allStreams[2], stream3);
    }
    
    function testGetStreamCount() public {
        assertEq(factory.getStreamCount(), 0);
        
        vm.startPrank(sender);
        factory.createStream(recipient, address(usdc), flowRate);
        assertEq(factory.getStreamCount(), 1);
        
        factory.createStream(recipient, address(usdc), flowRate);
        assertEq(factory.getStreamCount(), 2);
        vm.stopPrank();
    }
    
    function testStreamIndependence() public {
        // Create two streams
        vm.startPrank(sender);
        address stream1Address = factory.createStream(recipient, address(usdc), flowRate);
        address stream2Address = factory.createStream(recipient, address(usdc), flowRate * 2);
        vm.stopPrank();
        
        ContinuumStream stream1 = ContinuumStream(stream1Address);
        ContinuumStream stream2 = ContinuumStream(stream2Address);
        
        // Deposit and start stream1
        vm.startPrank(sender);
        usdc.approve(stream1Address, 1000e6);
        stream1.deposit(1000e6);
        stream1.startStream();
        vm.stopPrank();
        
        // Stream2 should remain inactive
        assertEq(stream1.isActive(), true);
        assertEq(stream2.isActive(), false);
        assertEq(stream1.balance(), 1000e6);
        assertEq(stream2.balance(), 0);
    }
    
    function testCreateStreamWithDepositZeroAmount() public {
        vm.prank(sender);
        address streamAddress = factory.createStreamWithDeposit(
            recipient,
            address(usdc),
            flowRate,
            0
        );
        
        ContinuumStream stream = ContinuumStream(streamAddress);
        assertEq(stream.balance(), 0);
    }
    
    function testMultipleSendersMultipleRecipients() public {
        address sender2 = address(0x5);
        address recipient2 = address(0x6);
        
        usdc.mint(sender2, 10000e6);
        vm.prank(sender2);
        usdc.approve(address(factory), type(uint256).max);
        
        // Sender1 -> Recipient1
        vm.prank(sender);
        factory.createStream(recipient, address(usdc), flowRate);
        
        // Sender1 -> Recipient2
        vm.prank(sender);
        factory.createStream(recipient2, address(usdc), flowRate);
        
        // Sender2 -> Recipient1
        vm.prank(sender2);
        factory.createStream(recipient, address(usdc), flowRate);
        
        // Sender2 -> Recipient2
        vm.prank(sender2);
        factory.createStream(recipient2, address(usdc), flowRate);
        
        assertEq(factory.streamCount(), 4);
        
        // Check sender1's streams
        address[] memory sender1Streams = factory.getStreamsBySender(sender);
        assertEq(sender1Streams.length, 2);
        
        // Check recipient1's streams
        address[] memory recipient1Streams = factory.getStreamsByRecipient(recipient);
        assertEq(recipient1Streams.length, 2);
    }
    
    function testFactoryDoesNotHoldFunds() public {
        uint256 depositAmount = 1000e6;
        
        vm.prank(sender);
        address streamAddress = factory.createStreamWithDeposit(
            recipient,
            address(usdc),
            flowRate,
            depositAmount
        );
        
        // Factory should not hold any USDC
        assertEq(usdc.balanceOf(address(factory)), 0);
        
        // Stream should hold the deposit
        assertEq(usdc.balanceOf(streamAddress), depositAmount);
    }
}

