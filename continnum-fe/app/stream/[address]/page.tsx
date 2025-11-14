"use client";

import { useState, useEffect } from "react";
import { useParams, useRouter } from "next/navigation";
import { useAccount } from "wagmi";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import {
  formatAddress,
  formatUSDC,
  formatFlowRate,
  calculateTimeRemaining,
} from "@/lib/utils";
import Link from "next/link";
import toast from "react-hot-toast";
import {
  useStreamDetails,
  useStreamActions,
  useStreamBalance,
} from "@/hooks/useStreams";
import { parseUnits } from "viem";
import { Badge } from "@/components/ui/badge";
import { Copy, Check } from "lucide-react";

export default function StreamDetails() {
  const params = useParams();
  const router = useRouter();
  const { address, isConnected } = useAccount();
  const streamAddress = params.address as `0x${string}`;

  const { stream, isLoading: loading } = useStreamDetails(streamAddress);
  const { availableBalance, streamedAmount, availableBalanceRaw } =
    useStreamBalance(streamAddress);
  const {
    withdraw,
    withdrawAll,
    stopStream,
    cancelStream,
    deposit,
    startStream,
    isPending,
    error: actionError,
  } = useStreamActions(streamAddress);

  const [animatedStreamed, setAnimatedStreamed] = useState(BigInt(0));
  const [copied, setCopied] = useState(false);

  // Handle withdraw errors - must be before early returns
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

  useEffect(() => {
    if (streamedAmount) {
      const streamedWei = parseUnits(streamedAmount, 6);
      setAnimatedStreamed(streamedWei);
    } else if (stream) {
      setAnimatedStreamed(stream.withdrawn);
    }
  }, [streamedAmount, stream]);

  useEffect(() => {
    if (!stream || !stream.isActive) return;

    const interval = setInterval(() => {
      setAnimatedStreamed((prev) => {
        const newStreamed = prev + stream.flowRate;
        const maxStreamable = stream.balance + stream.withdrawn;
        return newStreamed > maxStreamable ? maxStreamable : newStreamed;
      });
    }, 1000);

    return () => clearInterval(interval);
  }, [stream]);

  const copyAddress = () => {
    navigator.clipboard.writeText(streamAddress);
    setCopied(true);
    toast.success("Stream address copied!");
    setTimeout(() => setCopied(false), 2000);
  };

  if (loading) {
    return (
      <main className="min-h-screen bg-background flex items-center justify-center">
        <p className="text-muted-foreground">Loading stream details...</p>
      </main>
    );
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
    );
  }

  const isSender = address?.toLowerCase() === stream.sender.toLowerCase();
  const isRecipient = address?.toLowerCase() === stream.recipient.toLowerCase();

  // Calculate correct amounts
  const totalStreamed = streamedAmount
    ? parseUnits(streamedAmount, 6)
    : stream.withdrawn;
  const totalDeposit = stream.balance + totalStreamed; // Original deposit = remaining + streamed
  const remaining = stream.balance; // Remaining balance in stream
  const streamPercentage =
    totalDeposit > 0 ? (Number(totalStreamed) / Number(totalDeposit)) * 100 : 0;

  // Check if stream needs to be started
  const needsStart =
    !stream.isActive &&
    stream.startTime === BigInt(0) &&
    stream.balance > BigInt(0);
  const hasAvailableBalance =
    availableBalanceRaw && availableBalanceRaw > BigInt(0);

  // Format dates
  const startDate =
    stream.startTime > BigInt(0)
      ? new Date(Number(stream.startTime) * 1000).toLocaleString()
      : "Not started";
  const stopDate =
    stream.stopTime > BigInt(0)
      ? new Date(Number(stream.stopTime) * 1000).toLocaleString()
      : null;

  // Handle withdraw with validation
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
    <main className="min-h-screen bg-background">
      <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between mb-8">
          <div>
            <div className="flex items-center gap-3 mb-2">
              <h1 className="text-3xl font-bold">Stream Details</h1>
              <Badge variant={stream.isActive ? "default" : "secondary"}>
                {stream.isActive ? "Active" : "Stopped"}
              </Badge>
            </div>
            <p className="text-muted-foreground">
              Track progress and manage this ongoing payment stream.
            </p>
            <div className="flex items-center gap-2 mt-2">
              <p className="text-xs text-muted-foreground font-mono">
                {formatAddress(streamAddress)}
              </p>
              <Button
                size="sm"
                variant="ghost"
                className="h-6 w-6 p-0"
                onClick={copyAddress}
              >
                {copied ? (
                  <Check className="h-3 w-3 text-success" />
                ) : (
                  <Copy className="h-3 w-3" />
                )}
              </Button>
            </div>
          </div>
          <div className="flex gap-3">
            <Button variant="outline" onClick={() => router.back()}>
              Back
            </Button>
            <Link href="/dashboard">
              <Button className="bg-primary hover:bg-primary/90">
                View Dashboard
              </Button>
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
                  <p className="font-mono font-semibold">
                    {formatAddress(stream.sender)}
                  </p>
                </div>

                <div>
                  <p className="text-sm text-muted-foreground mb-1">To</p>
                  <p className="font-mono font-semibold">
                    {formatAddress(stream.recipient)}
                  </p>
                </div>

                <div>
                  <p className="text-sm text-muted-foreground mb-1">
                    Flow Rate
                  </p>
                  <p className="font-mono font-semibold">
                    {formatFlowRate(stream.flowRate)}
                  </p>
                </div>

                <div>
                  <p className="text-sm text-muted-foreground mb-1">
                    Total Deposit
                  </p>
                  <p className="font-mono font-semibold">
                    {formatUSDC(totalDeposit)} USDC
                  </p>
                </div>

                <div>
                  <p className="text-sm text-muted-foreground mb-1">
                    Remaining Balance
                  </p>
                  <p className="font-mono font-semibold">
                    {formatUSDC(remaining)} USDC
                  </p>
                </div>

                <div>
                  <p className="text-sm text-muted-foreground mb-1">
                    Withdrawn
                  </p>
                  <p className="font-mono font-semibold">
                    {formatUSDC(stream.withdrawn)} USDC
                  </p>
                </div>

                {isRecipient && (
                  <div>
                    <p className="text-sm text-muted-foreground mb-1">
                      Available to Withdraw
                    </p>
                    <p className="font-mono font-semibold text-success">
                      {formatUSDC(availableBalanceRaw || BigInt(0))} USDC
                    </p>
                  </div>
                )}

                <div>
                  <p className="text-sm text-muted-foreground mb-1">Status</p>
                  <Badge variant={stream.isActive ? "default" : "secondary"}>
                    {stream.isActive
                      ? "Active"
                      : stream.startTime === BigInt(0)
                      ? "Not Started"
                      : "Stopped"}
                  </Badge>
                </div>

                {stream.startTime > BigInt(0) && (
                  <div>
                    <p className="text-sm text-muted-foreground mb-1">
                      Started
                    </p>
                    <p className="text-sm font-mono">{startDate}</p>
                  </div>
                )}

                {stopDate && (
                  <div>
                    <p className="text-sm text-muted-foreground mb-1">
                      Stopped
                    </p>
                    <p className="text-sm font-mono">{stopDate}</p>
                  </div>
                )}
              </div>
            </Card>

            <Card className="p-6 space-y-4">
              <h2 className="text-xl font-semibold">Stream Status</h2>

              <div className="text-center py-4">
                <p className="text-5xl font-bold mb-2">
                  {formatUSDC(totalStreamed)}
                  <span className="text-lg text-muted-foreground"> USDC</span>
                </p>
                <p className="text-muted-foreground">Total streamed</p>
                {isRecipient && hasAvailableBalance && (
                  <p className="text-sm text-success mt-2">
                    {formatUSDC(availableBalanceRaw || BigInt(0))} USDC
                    available to withdraw
                  </p>
                )}
              </div>

              <div className="space-y-2">
                <div className="w-full bg-muted rounded-full h-3 overflow-hidden">
                  <div
                    className="bg-linear-to-r from-primary to-secondary h-full transition-all duration-500"
                    style={{ width: `${Math.min(streamPercentage, 100)}%` }}
                  />
                </div>
                <div className="flex justify-between text-xs text-muted-foreground">
                  <span>{formatUSDC(totalStreamed)} USDC streamed</span>
                  <span>{formatUSDC(totalDeposit)} USDC total</span>
                </div>
                {stream.isActive && remaining > BigInt(0) && (
                  <div className="text-center text-xs text-muted-foreground mt-2">
                    <p>
                      Time remaining:{" "}
                      {calculateTimeRemaining(remaining, stream.flowRate)}
                    </p>
                  </div>
                )}
              </div>

              <div className="flex gap-2 pt-4">
                {isRecipient && (
                  <>
                    <Button
                      className="flex-1 bg-success hover:bg-success/90"
                      onClick={handleWithdraw}
                      disabled={isPending || !hasAvailableBalance}
                    >
                      {needsStart
                        ? "Stream Not Started"
                        : `Withdraw ${parseFloat(availableBalance).toFixed(
                            2
                          )} USDC`}
                    </Button>
                    <Button
                      className="flex-1 bg-transparent"
                      variant="outline"
                      onClick={() => {
                        if (!hasAvailableBalance && needsStart) {
                          toast.error("Stream needs to be started first");
                          return;
                        }
                        withdrawAll();
                      }}
                      disabled={
                        isPending || (!hasAvailableBalance && !stream.balance)
                      }
                    >
                      Withdraw All
                    </Button>
                    {needsStart && (
                      <p className="text-xs text-muted-foreground text-center w-full mt-2">
                        The sender needs to start the stream before you can
                        withdraw
                      </p>
                    )}
                  </>
                )}
                {isSender && (
                  <>
                    {!stream.isActive && stream.balance > 0 && (
                      <Button
                        className="flex-1 bg-primary hover:bg-primary/90"
                        onClick={() => {
                          startStream();
                          toast.success("Stream started");
                        }}
                        disabled={isPending}
                      >
                        Start Stream
                      </Button>
                    )}
                    {stream.isActive && (
                      <Button
                        className="flex-1 bg-transparent"
                        variant="outline"
                        onClick={() => {
                          stopStream();
                          toast.success("Stream stopped");
                        }}
                        disabled={isPending}
                      >
                        Stop Stream
                      </Button>
                    )}
                    <Button
                      className="flex-1 bg-destructive hover:bg-destructive/90"
                      variant="outline"
                      onClick={() => {
                        cancelStream();
                        toast.success("Stream cancelled");
                      }}
                      disabled={isPending}
                    >
                      Cancel
                    </Button>
                  </>
                )}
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
                    {stream.startTime > BigInt(0) ? startDate : "Pending start"}
                  </p>
                  <p className="text-xs text-muted-foreground mt-1">
                    Deposit: {formatUSDC(totalDeposit)} USDC
                  </p>
                </div>
              </div>

              {stream.startTime > BigInt(0) && (
                <div className="flex gap-4">
                  <div className="flex flex-col items-center">
                    <div className="w-3 h-3 rounded-full bg-success mt-1.5" />
                    <div className="w-0.5 h-12 bg-border/30 my-1" />
                  </div>
                  <div>
                    <p className="font-semibold">Stream Started</p>
                    <p className="text-sm text-muted-foreground">{startDate}</p>
                    <p className="text-xs text-muted-foreground mt-1">
                      Flow rate: {formatFlowRate(stream.flowRate)}
                    </p>
                  </div>
                </div>
              )}

              {stream.withdrawn > BigInt(0) && (
                <div className="flex gap-4">
                  <div className="flex flex-col items-center">
                    <div className="w-3 h-3 rounded-full bg-accent mt-1.5" />
                    <div className="w-0.5 h-12 bg-border/30 my-1" />
                  </div>
                  <div>
                    <p className="font-semibold">Withdrawal</p>
                    <p className="text-sm text-muted-foreground">
                      {formatUSDC(stream.withdrawn)} USDC withdrawn
                    </p>
                  </div>
                </div>
              )}

              <div className="flex gap-4">
                <div className="flex flex-col items-center">
                  <div
                    className={`w-3 h-3 rounded-full ${
                      stream.isActive ? "bg-success" : "bg-destructive"
                    }`}
                  />
                </div>
                <div>
                  <p className="font-semibold">Current Status</p>
                  <p className="text-sm text-muted-foreground">
                    {stream.isActive
                      ? "Streaming active"
                      : stream.startTime === BigInt(0)
                      ? "Not started"
                      : "Stream stopped"}
                  </p>
                  <p className="text-xs text-muted-foreground mt-1">
                    {formatUSDC(totalStreamed)} USDC streamed •{" "}
                    {formatUSDC(remaining)} USDC remaining
                  </p>
                </div>
              </div>
            </div>
          </Card>
        </div>
      </div>
    </main>
  );
}
