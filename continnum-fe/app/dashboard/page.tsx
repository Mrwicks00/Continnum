"use client";

import { useEffect } from "react";
import { useAccount } from "wagmi";
import { Card } from "@/components/ui/card";
import { StreamCard } from "@/components/stream-card";
import { Button } from "@/components/ui/button";
import Link from "next/link";
import { useRouter } from "next/navigation";
import toast from "react-hot-toast";
import {
  useUserStreams,
  useStreamDetails,
  useStreamActions,
  useStreamBalance,
} from "@/hooks/useStreams";
import { useUSDCBalance } from "@/hooks/useUSDC";
import { formatUSDC } from "@/lib/utils";

export default function Dashboard() {
  const router = useRouter();
  const { address, isConnected } = useAccount();
  const {
    outgoingStreamAddresses,
    incomingStreamAddresses,
    allStreams,
    streamCount,
    loading,
    error: streamsError,
  } = useUserStreams();
  const { balance: usdcBalance } = useUSDCBalance();

  // Debug logging
  useEffect(() => {
    if (isConnected && address) {
      console.log("Dashboard Debug:", {
        address,
        outgoingStreamAddresses,
        incomingStreamAddresses,
        allStreams,
        streamCount: streamCount.toString(),
        outgoingCount: outgoingStreamAddresses.length,
        incomingCount: incomingStreamAddresses.length,
        totalStreams: allStreams.length,
      });
    }
  }, [
    address,
    isConnected,
    outgoingStreamAddresses,
    incomingStreamAddresses,
    allStreams,
    streamCount,
  ]);

  // Calculate totals from stream addresses
  const totalOutgoingPerHour = BigInt(0); // Will be calculated from stream details
  const totalIncomingPerHour = BigInt(0); // Will be calculated from stream details

  return (
    <main className="min-h-screen bg-background">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-8">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h1 className="text-3xl font-bold">Dashboard</h1>
            <p className="text-muted-foreground">
              Monitor your active payment streams in real time.
            </p>
          </div>
          <Link href="/create">
            <Button className="bg-primary hover:bg-primary/90">
              Create Stream
            </Button>
          </Link>
        </div>

        {/* Summary Cards */}
        <div className="grid md:grid-cols-3 gap-4">
          <Card className="p-6">
            <p className="text-muted-foreground text-sm mb-1">USDC Balance</p>
            <p className="text-3xl font-bold">
              {parseFloat(usdcBalance).toFixed(2)} USDC
            </p>
          </Card>
          <Card className="p-6">
            <p className="text-muted-foreground text-sm mb-1">
              Outgoing Streams
            </p>
            <p className="text-3xl font-bold">
              {outgoingStreamAddresses.length}
            </p>
          </Card>
          <Card className="p-6">
            <p className="text-muted-foreground text-sm mb-1">
              Incoming Streams
            </p>
            <p className="text-3xl font-bold text-success">
              {incomingStreamAddresses.length}
            </p>
          </Card>
        </div>

        {/* Error Display */}
        {streamsError && (
          <Card className="p-4 bg-destructive/10 border-destructive/20">
            <p className="text-destructive text-sm">
              Error loading streams: {streamsError.message}
            </p>
            <p className="text-xs text-muted-foreground mt-1">
              Check the browser console for more details
            </p>
          </Card>
        )}

        {/* Debug Info - Remove in production */}
        {isConnected && (
          <Card className="p-4 bg-muted/50 border-border">
            <p className="text-xs text-muted-foreground mb-2">Debug Info:</p>
            <div className="space-y-1 text-xs font-mono">
              <p>Total Streams in Factory: {streamCount.toString()}</p>
              <p>All Stream Addresses: {allStreams.length}</p>
              <p>Your Outgoing: {outgoingStreamAddresses.length}</p>
              <p>Your Incoming: {incomingStreamAddresses.length}</p>
              {allStreams.length > 0 && (
                <div className="mt-2">
                  <p className="text-muted-foreground mb-1">
                    All Stream Addresses:
                  </p>
                  {allStreams.map((addr, i) => (
                    <p key={i} className="text-xs break-all">
                      {addr}
                    </p>
                  ))}
                </div>
              )}
            </div>
          </Card>
        )}

        {/* Streams Grid */}
        <div className="grid md:grid-cols-2 gap-6">
          {/* Outgoing Streams */}
          <div className="space-y-4">
            <h2 className="text-xl font-semibold">Outgoing Streams</h2>
            {loading ? (
              <Card className="p-8 text-center">
                <p className="text-muted-foreground">Loading streams...</p>
              </Card>
            ) : !isConnected ? (
              <Card className="p-8 text-center">
                <p className="text-muted-foreground mb-4">
                  Connect your wallet to view streams
                </p>
              </Card>
            ) : outgoingStreamAddresses.length === 0 ? (
              <Card className="p-8 text-center">
                <p className="text-muted-foreground mb-4">
                  No outgoing streams
                </p>
                <Link href="/create">
                  <Button variant="outline">Create your first stream</Button>
                </Link>
              </Card>
            ) : (
              outgoingStreamAddresses.map((streamAddress) => (
                <StreamCardWrapper
                  key={streamAddress}
                  streamAddress={streamAddress}
                  isOutgoing={true}
                  onDetails={() => router.push(`/stream/${streamAddress}`)}
                />
              ))
            )}
          </div>

          {/* Incoming Streams */}
          <div className="space-y-4">
            <h2 className="text-xl font-semibold">Incoming Streams</h2>
            {loading ? (
              <Card className="p-8 text-center">
                <p className="text-muted-foreground">Loading streams...</p>
              </Card>
            ) : !isConnected ? (
              <Card className="p-8 text-center">
                <p className="text-muted-foreground mb-4">
                  Connect your wallet to view streams
                </p>
              </Card>
            ) : incomingStreamAddresses.length === 0 ? (
              <Card className="p-8 text-center">
                <p className="text-muted-foreground mb-4">
                  No incoming streams
                </p>
                <p className="text-sm text-muted-foreground">
                  Share your address with others to receive streams
                </p>
              </Card>
            ) : (
              incomingStreamAddresses.map((streamAddress) => (
                <StreamCardWrapper
                  key={streamAddress}
                  streamAddress={streamAddress}
                  isOutgoing={false}
                  onDetails={() => router.push(`/stream/${streamAddress}`)}
                />
              ))
            )}
          </div>
        </div>
      </div>
    </main>
  );
}

function StreamCardWrapper({
  streamAddress,
  isOutgoing,
  onDetails,
}: {
  streamAddress: `0x${string}`;
  isOutgoing: boolean;
  onDetails: () => void;
}) {
  const { stream, isLoading, error } = useStreamDetails(streamAddress);
  const {
    withdraw,
    stopStream,
    isPending,
    error: actionError,
  } = useStreamActions(streamAddress);
  const {
    streamedAmount,
    streamedAmountRaw,
    availableBalance,
    availableBalanceRaw,
  } = useStreamBalance(streamAddress);

  // Show action errors - must be before early returns
  useEffect(() => {
    if (actionError) {
      const errorMessage = actionError.message || "Transaction failed";
      if (errorMessage.includes("NoFundsAvailable")) {
        toast.error(
          "No funds available to withdraw. The stream may need to be started first."
        );
      } else if (errorMessage.includes("OnlyRecipient")) {
        toast.error("Only the recipient can withdraw funds");
      } else {
        toast.error(`Withdraw failed: ${errorMessage}`);
      }
    }
  }, [actionError]);

  if (isLoading) {
    return (
      <Card className="p-4">
        <p className="text-muted-foreground text-sm">
          Loading stream details...
        </p>
      </Card>
    );
  }

  if (error || !stream) {
    return (
      <Card className="p-4">
        <p className="text-destructive text-sm">
          {error
            ? `Error loading stream: ${error.message}`
            : "Stream not found"}
        </p>
        <p className="text-xs text-muted-foreground mt-1 font-mono">
          {streamAddress}
        </p>
      </Card>
    );
  }

  // Calculate amounts for display
  // stream.balance = remaining balance in stream (not yet streamed)
  // stream.withdrawn = amount already withdrawn by recipient
  // streamedAmountRaw = total amount streamed so far (calculated from time * flowRate)
  // Total original deposit = stream.balance + streamedAmountRaw
  // For display: show total deposit and how much has been streamed
  const totalStreamed = streamedAmountRaw || stream.withdrawn; // Use getStreamedAmount if available, fallback to withdrawn
  const deposit = stream.balance + totalStreamed; // Total original deposit

  // Check if stream needs to be started
  const needsStart =
    !stream.isActive &&
    stream.startTime === BigInt(0) &&
    stream.balance > BigInt(0);
  const hasAvailableBalance =
    availableBalanceRaw && availableBalanceRaw > BigInt(0);

  // Handle withdraw with better error handling
  const handleWithdraw = () => {
    if (!hasAvailableBalance) {
      if (needsStart) {
        toast.error("Stream needs to be started by the sender first");
      } else {
        toast.error("No funds available to withdraw");
      }
      return;
    }

    withdraw();
  };

  return (
    <StreamCard
      address={streamAddress}
      recipient={stream.recipient}
      sender={stream.sender}
      flowRate={stream.flowRate}
      deposit={deposit}
      streamed={totalStreamed}
      startTime={stream.startTime}
      isActive={stream.isActive}
      isOutgoing={isOutgoing}
      availableBalance={availableBalanceRaw}
      onAddFunds={() => toast.info("Add funds feature coming soon")}
      onStop={() => {
        stopStream();
        toast.success("Stream stopped");
      }}
      onWithdraw={handleWithdraw}
      onDetails={onDetails}
    />
  );
}
