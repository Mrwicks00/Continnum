"use client"

import { useAccount, useReadContract, useWriteContract, useWaitForTransactionReceipt } from "wagmi"
import { ADDRESSES } from "@/lib/addresses"
import { MockUSDCABI } from "@/lib/abi"
import { parseUnits, formatUnits } from "viem"

const USDC_DECIMALS = 6

export function useUSDCBalance() {
  const { address } = useAccount()

  const { data: balance, ...rest } = useReadContract({
    address: ADDRESSES.MockUSDC,
    abi: MockUSDCABI,
    functionName: "balanceOf",
    args: address ? [address] : undefined,
    query: {
      enabled: !!address,
      refetchInterval: 5000, // Refetch every 5 seconds
    },
  })

  return {
    balance: balance ? formatUnits(balance, USDC_DECIMALS) : "0",
    balanceRaw: balance,
    ...rest,
  }
}

export function useUSDCFaucet() {
  const { writeContract, data: hash, isPending, error } = useWriteContract()
  const { isLoading: isConfirming, isSuccess } = useWaitForTransactionReceipt({
    hash,
  })

  const faucet = () => {
    writeContract({
      address: ADDRESSES.MockUSDC,
      abi: MockUSDCABI,
      functionName: "faucet",
    })
  }

  return {
    faucet,
    hash,
    isPending: isPending || isConfirming,
    isSuccess,
    error,
  }
}

export function useUSDCAllowance(spender?: `0x${string}`) {
  const { address } = useAccount()

  const { data: allowance, ...rest } = useReadContract({
    address: ADDRESSES.MockUSDC,
    abi: MockUSDCABI,
    functionName: "allowance",
    args: address && spender ? [address, spender] : undefined,
    query: {
      enabled: !!address && !!spender,
      refetchInterval: 5000,
    },
  })

  return {
    allowance: allowance ? formatUnits(allowance, USDC_DECIMALS) : "0",
    allowanceRaw: allowance,
    ...rest,
  }
}

export function useUSDCApprove() {
  const { writeContract, data: hash, isPending, error } = useWriteContract()
  const { isLoading: isConfirming, isSuccess } = useWaitForTransactionReceipt({
    hash,
  })

  const approve = (spender: `0x${string}`, amount: string) => {
    const amountWei = parseUnits(amount, USDC_DECIMALS)
    writeContract({
      address: ADDRESSES.MockUSDC,
      abi: MockUSDCABI,
      functionName: "approve",
      args: [spender, amountWei],
    })
  }

  return {
    approve,
    hash,
    isPending: isPending || isConfirming,
    isSuccess,
    error,
  }
}

