import { clsx, type ClassValue } from "clsx"
import { twMerge } from "tailwind-merge"

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs))
}

export function formatAddress(address: string): string {
  return `${address.slice(0, 6)}...${address.slice(-4)}`
}

export function formatBalance(balance: bigint, decimals = 18): string {
  const divisor = BigInt(10) ** BigInt(decimals)
  const whole = balance / divisor
  const remainder = balance % divisor
  const decimalStr = remainder.toString().padStart(decimals, "0").slice(0, 4)
  return `${whole.toString()}.${decimalStr}`
}

export function formatFlowRate(flowRatePerSecond: bigint): string {
  const perHour = (flowRatePerSecond * BigInt(3600)) / BigInt(10 ** 18)
  return `${perHour.toString()} / hour`
}

export function calculateTimeRemaining(balance: bigint, flowRate: bigint): string {
  if (flowRate === BigInt(0)) return "Infinite"
  const secondsRemaining = Number(balance / flowRate)
  const days = Math.floor(secondsRemaining / (24 * 3600))
  const hours = Math.floor((secondsRemaining % (24 * 3600)) / 3600)
  const minutes = Math.floor((secondsRemaining % 3600) / 60)
  return `${days}d ${hours}h ${minutes}m`
}
