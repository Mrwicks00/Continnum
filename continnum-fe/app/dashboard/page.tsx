"use client"

import { useState, useEffect } from "react"
import { Card } from "@/components/ui/card"
import { StreamCard } from "@/components/stream-card"
import { Button } from "@/components/ui/button"
import Link from "next/link"
import { useRouter } from "next/navigation"
import toast from "react-hot-toast"

export default function Dashboard() {
  const router = useRouter()
  const [outgoingStreams, setOutgoingStreams] = useState<any[]>([])
  const [incomingStreams, setIncomingStreams] = useState<any[]>([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    // Mock data for demo
    setOutgoingStreams([
      {
        address: "0x1234567890123456789012345678901234567890",
        recipient: "0xabcdefabcdefabcdefabcdefabcdefabcdefabcd",
        flowRate: BigInt("277777777777777"),
        deposit: BigInt("10000000000000000000"),
        streamed: BigInt("2500000000000000000"),
        startTime: BigInt(Math.floor(Date.now() / 1000) - 3600),
      },
    ])

    setIncomingStreams([
      {
        address: "0xabcdefabcdefabcdefabcdefabcdefabcdefabcd",
        sender: "0x1234567890123456789012345678901234567890",
        flowRate: BigInt("555555555555555"),
        deposit: BigInt("5000000000000000000"),
        streamed: BigInt("1500000000000000000"),
        startTime: BigInt(Math.floor(Date.now() / 1000) - 2700),
      },
    ])

    setLoading(false)
  }, [])

  const totalOutgoingPerHour = outgoingStreams.reduce(
    (sum, stream) => sum + (stream.flowRate * BigInt(3600)) / BigInt(10 ** 18),
    BigInt(0),
  )

  const totalIncomingPerHour = incomingStreams.reduce(
    (sum, stream) => sum + (stream.flowRate * BigInt(3600)) / BigInt(10 ** 18),
    BigInt(0),
  )

  return (
    <main className="min-h-screen bg-background">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-8">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h1 className="text-3xl font-bold">Dashboard</h1>
            <p className="text-muted-foreground">Monitor your active payment streams in real time.</p>
          </div>
          <Link href="/create">
            <Button className="bg-primary hover:bg-primary/90">Create Stream</Button>
          </Link>
        </div>

        {/* Summary Cards */}
        <div className="grid md:grid-cols-3 gap-4">
          <Card className="p-6">
            <p className="text-muted-foreground text-sm mb-1">Total Outgoing</p>
            <p className="text-3xl font-bold">{totalOutgoingPerHour.toString()} ETH/hr</p>
          </Card>
          <Card className="p-6">
            <p className="text-muted-foreground text-sm mb-1">Total Incoming</p>
            <p className="text-3xl font-bold text-success">{totalIncomingPerHour.toString()} ETH/hr</p>
          </Card>
          <Card className="p-6">
            <p className="text-muted-foreground text-sm mb-1">Net Flow</p>
            <p
              className={`text-3xl font-bold ${totalIncomingPerHour > totalOutgoingPerHour ? "text-success" : "text-destructive"}`}
            >
              {(totalIncomingPerHour - totalOutgoingPerHour).toString()} ETH/hr
            </p>
          </Card>
        </div>

        {/* Streams Grid */}
        <div className="grid md:grid-cols-2 gap-6">
          {/* Outgoing Streams */}
          <div className="space-y-4">
            <h2 className="text-xl font-semibold">Outgoing Streams</h2>
            {outgoingStreams.length === 0 ? (
              <Card className="p-8 text-center">
                <p className="text-muted-foreground mb-4">No outgoing streams</p>
                <Link href="/create">
                  <Button variant="outline">Create your first stream</Button>
                </Link>
              </Card>
            ) : (
              outgoingStreams.map((stream) => (
                <StreamCard
                  key={stream.address}
                  {...stream}
                  isOutgoing={true}
                  onAddFunds={() => toast.success("Add funds modal")}
                  onStop={() => toast.success("Stream stopped")}
                  onDetails={() => router.push(`/stream/${stream.address}`)}
                />
              ))
            )}
          </div>

          {/* Incoming Streams */}
          <div className="space-y-4">
            <h2 className="text-xl font-semibold">Incoming Streams</h2>
            {incomingStreams.length === 0 ? (
              <Card className="p-8 text-center">
                <p className="text-muted-foreground mb-4">No incoming streams</p>
                <p className="text-sm text-muted-foreground">Share your address with others to receive streams</p>
              </Card>
            ) : (
              incomingStreams.map((stream) => (
                <StreamCard
                  key={stream.address}
                  {...stream}
                  isOutgoing={false}
                  onWithdraw={() => toast.success("Funds claimed")}
                  onDetails={() => router.push(`/stream/${stream.address}`)}
                />
              ))
            )}
          </div>
        </div>
      </div>
    </main>
  )
}
