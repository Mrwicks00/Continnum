// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

import "forge-std/Script.sol";
import "../src/ContinuumFactory.sol";
import "../src/MockUSDC.sol";

/**
 * @title Deploy
 * @notice Deployment script for Continuum contracts on Base Sepolia
 */
contract Deploy is Script {
    function run() external {
        uint256 deployerPrivateKey = vm.envUint("PRIVATE_KEY");

        vm.startBroadcast(deployerPrivateKey);

        // Deploy MockUSDC
        console.log("Deploying MockUSDC...");
        MockUSDC usdc = new MockUSDC();
        console.log("MockUSDC deployed at:", address(usdc));

        // Deploy ContinuumFactory
        console.log("Deploying ContinuumFactory...");
        ContinuumFactory factory = new ContinuumFactory();
        console.log("ContinuumFactory deployed at:", address(factory));

        vm.stopBroadcast();

        // Log deployment info
        console.log("\n=== Deployment Summary ===");
        console.log("Network: Base Sepolia");
        console.log("MockUSDC:", address(usdc));
        console.log("ContinuumFactory:", address(factory));
        console.log("========================\n");

        // Save deployment addresses to file
    }
}
