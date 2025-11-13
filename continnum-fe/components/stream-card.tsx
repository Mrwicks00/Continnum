"use client"

import { Button } from "@/components/ui/button"
import { formatAddress, formatBalance, formatFlowRate, calculateTimeRemaining } from "@/lib/utils"
import { useEffect, useState } from "react"

interface StreamCardProps {
  address: string
  recipient?: string
  sender?: string
  flowRate: bigint
  deposit: bigint
  streamed: bigint
  startTime: bigint
  isOutgoing: boolean
  onAddFunds?: () => void
  onStop?: () => void
  onWithdraw?: () => void
  onDetails?: () => void
}

export function StreamCard({
  address,
  recipient,
  sender,
  flowRate,
  deposit,
  streamed,
  startTime,
  isOutgoing,
  onAddFunds,
  onStop,
  onWithdraw,
  onDetails,
}: StreamCardProps) {
  const [animatedBalance, setAnimatedBalance] = useState(streamed)
  const remaining = deposit - streamed

  useEffect(() => {
    const interval = setInterval(() => {
      setAnimatedBalance((prev) => {
        const newBalance = prev + flowRate / BigInt(2)
        return newBalance > deposit ? deposit : newBalance
      })
    }, 1000)

    return () => clearInterval(interval)
  }, [flowRate, deposit])

  return (
    <div className="stream-card space-y-4">
      <div className="flex items-center justify-between">
        <div>
          <p className="text-sm text-muted-foreground">{isOutgoing ? "Streaming to" : "Streaming from"}</p>
          <p className="font-mono font-semibold text-lg">
            {isOutgoing ? formatAddress(recipient || "") : formatAddress(sender || "")}
          </p>
        </div>
        <div className="text-right">
          <p className="text-3xl font-bold animated-counter">
            {formatBalance(animatedBalance)}
            <span className="text-sm text-muted-foreground"> ETH</span>
          </p>
        </div>
      </div>

      <div className="space-y-2">
        <div className="flex justify-between text-sm">
          <span className="text-muted-foreground">Flow Rate</span>
          <span className="font-mono">{formatFlowRate(flowRate)}</span>
        </div>
        <div className="flex justify-between text-sm">
          <span className="text-muted-foreground">Time Remaining</span>
          <span className="font-mono text-accent">{calculateTimeRemaining(remaining, flowRate)}</span>
        </div>
      </div>

      {/* Progress Bar */}
      <div className="space-y-1">
        <div className="w-full bg-muted rounded-full h-2 overflow-hidden">
          <div
            className="bg-gradient-to-r from-primary to-secondary h-full transition-all duration-500"
            style={{
              width: `${Math.min((Number(animatedBalance) / Number(deposit)) * 100, 100)}%`,
            }}
          />
        </div>
        <div className="flex justify-between text-xs text-muted-foreground">
          <span>{formatBalance(animatedBalance)} ETH</span>
          <span>{formatBalance(deposit)} ETH</span>
        </div>
      </div>

      {/* Action Buttons */}
      <div className="flex gap-2 flex-wrap pt-2">
        {isOutgoing ? (
          <>
            <Button size="sm" variant="outline" className="flex-1 bg-transparent" onClick={onAddFunds}>
              Add Funds
            </Button>
            <Button size="sm" variant="outline" className="flex-1 bg-transparent" onClick={onStop}>
              Stop
            </Button>
          </>
        ) : (
          <Button size="sm" className="flex-1 bg-success hover:bg-success/90" onClick={onWithdraw}>
            Claim {formatBalance(remaining)} ETH
          </Button>
        )}
        <Button size="sm" variant="ghost" className="flex-1" onClick={onDetails}>
          Details
        </Button>
      </div>
    </div>
  )
}
