"use client"

import { useState, useEffect } from "react"
import { useParams, useRouter } from "next/navigation"
import { Card } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { formatAddress, formatBalance, formatFlowRate } from "@/lib/utils"
import Link from "next/link"

interface StreamDetails {
  sender: string
  recipient: string
  flowRate: bigint
  deposit: bigint
  streamed: bigint
  startTime: bigint
}

export default function StreamDetails() {
  const params = useParams()
  const router = useRouter()
  const [stream, setStream] = useState<StreamDetails | null>(null)
  const [loading, setLoading] = useState(true)
  const [animatedStreamed, setAnimatedStreamed] = useState(BigInt(0))

  useEffect(() => {
    // Mock loading stream details
    setTimeout(() => {
      setStream({
        sender: "0x1234567890123456789012345678901234567890",
        recipient: "0xabcdefabcdefabcdefabcdefabcdefabcdefabcd",
        flowRate: BigInt("277777777777777"),
        deposit: BigInt("10000000000000000000"),
        streamed: BigInt("2500000000000000000"),
        startTime: BigInt(Math.floor(Date.now() / 1000) - 3600),
      })
      setAnimatedStreamed(BigInt("2500000000000000000"))
      setLoading(false)
    }, 500)
  }, [])

  useEffect(() => {
    if (!stream) return

    const interval = setInterval(() => {
      setAnimatedStreamed((prev) => {
        const newStreamed = prev + stream.flowRate / BigInt(2)
        return newStreamed > stream.deposit ? stream.deposit : newStreamed
      })
    }, 1000)

    return () => clearInterval(interval)
  }, [stream])

  if (loading) {
    return (
      <main className="min-h-screen bg-background flex items-center justify-center">
        <p className="text-muted-foreground">Loading stream details...</p>
      </main>
    )
  }

  if (!stream) {
    return (
      <main className="min-h-screen bg-background flex items-center justify-center">
        <Card className="p-8 text-center">
          <h1 className="text-2xl font-bold mb-4">Stream Not Found</h1>
          <Link href="/dashboard">
            <Button variant="outline">Back to Dashboard</Button>
          </Link>
        </Card>
      </main>
    )
  }

  const remaining = stream.deposit - animatedStreamed
  const streamPercentage = (Number(animatedStreamed) / Number(stream.deposit)) * 100

  return (
    <main className="min-h-screen bg-background">
      <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between mb-8">
          <div>
            <h1 className="text-3xl font-bold">Stream Details</h1>
            <p className="text-muted-foreground">Track progress and manage this ongoing payment stream.</p>
          </div>
          <div className="flex gap-3">
            <Button variant="outline" onClick={() => router.back()}>
              Back
            </Button>
            <Link href="/dashboard">
              <Button className="bg-primary hover:bg-primary/90">View Dashboard</Button>
            </Link>
          </div>
        </div>

        <div className="space-y-8">
          {/* Main Stream Info */}
          <div className="grid md:grid-cols-2 gap-6">
            <Card className="p-6 space-y-4">
              <h2 className="text-xl font-semibold">Stream Information</h2>

              <div className="space-y-3">
                <div>
                  <p className="text-sm text-muted-foreground mb-1">From</p>
                  <p className="font-mono font-semibold">{formatAddress(stream.sender)}</p>
                </div>

                <div>
                  <p className="text-sm text-muted-foreground mb-1">To</p>
                  <p className="font-mono font-semibold">{formatAddress(stream.recipient)}</p>
                </div>

                <div>
                  <p className="text-sm text-muted-foreground mb-1">Flow Rate</p>
                  <p className="font-mono font-semibold">{formatFlowRate(stream.flowRate)}</p>
                </div>

                <div>
                  <p className="text-sm text-muted-foreground mb-1">Total Deposit</p>
                  <p className="font-mono font-semibold">{formatBalance(stream.deposit)} ETH</p>
                </div>
              </div>
            </Card>

            <Card className="p-6 space-y-4">
              <h2 className="text-xl font-semibold">Stream Status</h2>

              <div className="text-center py-4">
                <p className="text-5xl font-bold mb-2">
                  {formatBalance(animatedStreamed)}
                  <span className="text-lg text-muted-foreground"> ETH</span>
                </p>
                <p className="text-muted-foreground">Currently streamed</p>
              </div>

              <div className="space-y-2">
                <div className="w-full bg-muted rounded-full h-3 overflow-hidden">
                  <div
                    className="bg-linear-to-r from-primary to-secondary h-full transition-all duration-500"
                    style={{ width: `${Math.min(streamPercentage, 100)}%` }}
                  />
                </div>
                <div className="flex justify-between text-xs text-muted-foreground">
                  <span>{formatBalance(animatedStreamed)} ETH</span>
                  <span>{formatBalance(stream.deposit)} ETH</span>
                </div>
              </div>

              <div className="flex gap-2 pt-4">
                <Button className="flex-1 bg-success hover:bg-success/90">
                  Withdraw {formatBalance(remaining)} ETH
                </Button>
                <Button className="flex-1 bg-transparent" variant="outline">
                  Stop Stream
                </Button>
              </div>
            </Card>
          </div>

          {/* Timeline */}
          <Card className="p-6 space-y-4">
            <h2 className="text-xl font-semibold">Transaction Timeline</h2>

            <div className="space-y-4">
              <div className="flex gap-4">
                <div className="flex flex-col items-center">
                  <div className="w-3 h-3 rounded-full bg-primary mt-1.5" />
                  <div className="w-0.5 h-12 bg-border/30 my-1" />
                </div>
                <div>
                  <p className="font-semibold">Stream Created</p>
                  <p className="text-sm text-muted-foreground">
                    {new Date(Number(stream.startTime) * 1000).toLocaleString()}
                  </p>
                </div>
              </div>

              <div className="flex gap-4">
                <div className="flex flex-col items-center">
                  <div className="w-3 h-3 rounded-full bg-secondary" />
                </div>
                <div>
                  <p className="font-semibold">Stream Active</p>
                  <p className="text-sm text-muted-foreground">{formatBalance(animatedStreamed)} ETH streamed so far</p>
                </div>
              </div>
            </div>
          </Card>
        </div>
      </div>
    </main>
  )
}
