"use client";

import {
  useAccount,
  useReadContract,
  useWriteContract,
  useWaitForTransactionReceipt,
} from "wagmi";
import { ADDRESSES } from "@/lib/addresses";
import { ContinuumFactoryABI, ContinuumStreamABI } from "@/lib/abi";
import { formatUnits, parseUnits, decodeEventLog } from "viem";
import { useEffect, useState } from "react";

const USDC_DECIMALS = 6;

export interface StreamData {
  address: `0x${string}`;
  sender: `0x${string}`;
  recipient: `0x${string}`;
  token: `0x${string}`;
  flowRate: bigint;
  balance: bigint;
  withdrawn: bigint;
  startTime: bigint;
  stopTime: bigint;
  isActive: boolean;
}

export function useCreateStream() {
  const { writeContract, data: hash, isPending, error } = useWriteContract();
  const {
    isLoading: isConfirming,
    isSuccess,
    data: receipt,
  } = useWaitForTransactionReceipt({
    hash,
  });

  const createStream = (
    recipient: `0x${string}`,
    flowRatePerHour: string,
    depositAmount: string
  ) => {
    // Convert flow rate from per hour to per second
    const flowRatePerSecond =
      parseUnits(flowRatePerHour, USDC_DECIMALS) / BigInt(3600);
    const depositWei = parseUnits(depositAmount, USDC_DECIMALS);

    writeContract({
      address: ADDRESSES.ContinuumFactory,
      abi: ContinuumFactoryABI,
      functionName: "createStreamWithDeposit",
      args: [recipient, ADDRESSES.MockUSDC, flowRatePerSecond, depositWei],
    });
  };

  // Extract stream address from transaction receipt
  let streamAddress: `0x${string}` | undefined;

  if (receipt?.logs) {
    for (const log of receipt.logs) {
      try {
        const decoded = decodeEventLog({
          abi: ContinuumFactoryABI,
          data: log.data,
          topics: log.topics,
        });
        if (decoded.eventName === "StreamDeployed") {
          streamAddress = decoded.args.stream as `0x${string}`;
          break;
        }
      } catch {
        // Not the event we're looking for, continue
      }
    }
  }

  return {
    createStream,
    hash,
    streamAddress,
    isPending: isPending || isConfirming,
    isSuccess,
    error,
  };
}

export function useUserStreams() {
  const { address } = useAccount();

  const {
    data: senderStreams,
    isLoading: loadingSender,
    error: senderError,
  } = useReadContract({
    address: ADDRESSES.ContinuumFactory,
    abi: ContinuumFactoryABI,
    functionName: "getStreamsBySender",
    args: address ? [address] : undefined,
    query: {
      enabled: !!address,
      refetchInterval: 10000,
    },
  });

  const {
    data: recipientStreams,
    isLoading: loadingRecipient,
    error: recipientError,
  } = useReadContract({
    address: ADDRESSES.ContinuumFactory,
    abi: ContinuumFactoryABI,
    functionName: "getStreamsByRecipient",
    args: address ? [address] : undefined,
    query: {
      enabled: !!address,
      refetchInterval: 10000,
    },
  });

  // Also check all streams to debug
  const { data: allStreams } = useReadContract({
    address: ADDRESSES.ContinuumFactory,
    abi: ContinuumFactoryABI,
    functionName: "getAllStreams",
    query: {
      enabled: !!address,
      refetchInterval: 10000,
    },
  });

  // Check stream count
  const { data: streamCount } = useReadContract({
    address: ADDRESSES.ContinuumFactory,
    abi: ContinuumFactoryABI,
    functionName: "getStreamCount",
    query: {
      enabled: !!address,
      refetchInterval: 10000,
    },
  });

  // Debug logging
  useEffect(() => {
    if (address) {
      console.log("useUserStreams Debug:", {
        address,
        senderStreams,
        recipientStreams,
        allStreams,
        streamCount,
        senderError,
        recipientError,
        loadingSender,
        loadingRecipient,
      });
    }
  }, [
    address,
    senderStreams,
    recipientStreams,
    allStreams,
    streamCount,
    senderError,
    recipientError,
    loadingSender,
    loadingRecipient,
  ]);

  return {
    outgoingStreamAddresses: (senderStreams as `0x${string}`[]) || [],
    incomingStreamAddresses: (recipientStreams as `0x${string}`[]) || [],
    allStreams: (allStreams as `0x${string}`[]) || [],
    streamCount: streamCount || BigInt(0),
    loading: loadingSender || loadingRecipient,
    error: senderError || recipientError,
  };
}

export function useStreamDetails(streamAddress?: `0x${string}`) {
  const { data: details, ...rest } = useReadContract({
    address: streamAddress,
    abi: ContinuumStreamABI,
    functionName: "getStreamDetails",
    query: {
      enabled: !!streamAddress,
      refetchInterval: 5000, // Refetch every 5 seconds for real-time updates
    },
  });

  const streamData: StreamData | null = details
    ? {
        address: streamAddress!,
        sender: details[0],
        recipient: details[1],
        token: details[2],
        flowRate: details[3],
        balance: details[4],
        withdrawn: details[5],
        startTime: details[6],
        stopTime: details[7],
        isActive: details[8],
      }
    : null;

  return {
    stream: streamData,
    ...rest,
  };
}

export function useStreamActions(streamAddress?: `0x${string}`) {
  const { writeContract, data: hash, isPending, error } = useWriteContract();
  const { isLoading: isConfirming, isSuccess } = useWaitForTransactionReceipt({
    hash,
  });

  const deposit = (amount: string) => {
    if (!streamAddress) return;
    const amountWei = parseUnits(amount, USDC_DECIMALS);
    writeContract({
      address: streamAddress,
      abi: ContinuumStreamABI,
      functionName: "deposit",
      args: [amountWei],
    });
  };

  const startStream = () => {
    if (!streamAddress) return;
    writeContract({
      address: streamAddress,
      abi: ContinuumStreamABI,
      functionName: "startStream",
    });
  };

  const stopStream = () => {
    if (!streamAddress) return;
    writeContract({
      address: streamAddress,
      abi: ContinuumStreamABI,
      functionName: "stopStream",
    });
  };

  const withdraw = () => {
    if (!streamAddress) return;
    writeContract({
      address: streamAddress,
      abi: ContinuumStreamABI,
      functionName: "withdraw",
    });
  };

  const withdrawAll = () => {
    if (!streamAddress) return;
    writeContract({
      address: streamAddress,
      abi: ContinuumStreamABI,
      functionName: "withdrawAll",
    });
  };

  const cancelStream = () => {
    if (!streamAddress) return;
    writeContract({
      address: streamAddress,
      abi: ContinuumStreamABI,
      functionName: "cancelStream",
    });
  };

  return {
    deposit,
    startStream,
    stopStream,
    withdraw,
    withdrawAll,
    cancelStream,
    hash,
    isPending: isPending || isConfirming,
    isSuccess,
    error,
  };
}

export function useStreamBalance(streamAddress?: `0x${string}`) {
  const { data: availableBalance, ...rest } = useReadContract({
    address: streamAddress,
    abi: ContinuumStreamABI,
    functionName: "getAvailableBalance",
    query: {
      enabled: !!streamAddress,
      refetchInterval: 5000,
    },
  });

  const { data: streamedAmount } = useReadContract({
    address: streamAddress,
    abi: ContinuumStreamABI,
    functionName: "getStreamedAmount",
    query: {
      enabled: !!streamAddress,
      refetchInterval: 5000,
    },
  });

  return {
    availableBalance: availableBalance
      ? formatUnits(availableBalance, USDC_DECIMALS)
      : "0",
    availableBalanceRaw: availableBalance,
    streamedAmount: streamedAmount
      ? formatUnits(streamedAmount, USDC_DECIMALS)
      : "0",
    streamedAmountRaw: streamedAmount,
    ...rest,
  };
}
