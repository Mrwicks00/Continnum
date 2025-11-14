"use client";

import type React from "react";
import { useState, useEffect, useRef } from "react";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Checkbox } from "@/components/ui/checkbox";
import { Label } from "@/components/ui/label";
import { useRouter } from "next/navigation";
import { useAccount } from "wagmi";
import toast from "react-hot-toast";
import Link from "next/link";
import {
  useUSDCBalance,
  useUSDCAllowance,
  useUSDCApprove,
} from "@/hooks/useUSDC";
import { useCreateStream, useStreamActions } from "@/hooks/useStreams";
import { ADDRESSES } from "@/lib/addresses";

export default function CreateStream() {
  const router = useRouter();
  const { address, isConnected } = useAccount();
  const [recipient, setRecipient] = useState("");
  const [flowRatePerHour, setFlowRatePerHour] = useState("");
  const [depositAmount, setDepositAmount] = useState("");
  const [autoStart, setAutoStart] = useState(true); // Auto-start stream by default
  const [errors, setErrors] = useState<Record<string, string>>({});

  const { balance: usdcBalance } = useUSDCBalance();
  const { allowance, allowanceRaw } = useUSDCAllowance(
    ADDRESSES.ContinuumFactory
  );
  const {
    approve,
    isPending: isApproving,
    isSuccess: isApproved,
  } = useUSDCApprove();
  const {
    createStream,
    isPending: isCreating,
    isSuccess: isCreated,
    streamAddress: createdStreamAddress,
    error: createError,
  } = useCreateStream();

  const {
    startStream,
    isPending: isStarting,
    isSuccess: isStarted,
    error: startError,
  } = useStreamActions(createdStreamAddress);

  // Check if approval is needed
  const depositWei = depositAmount
    ? BigInt(Math.floor(parseFloat(depositAmount) * 1e6))
    : BigInt(0);
  // After approval succeeds, wait a moment for the allowance to update (refetchInterval will handle it)
  const needsApproval =
    depositAmount &&
    (!allowanceRaw || depositWei > allowanceRaw) &&
    !isApproved;

  // Handle successful approval
  useEffect(() => {
    if (isApproved) {
      toast.success("USDC approved! You can now create the stream.");
    }
  }, [isApproved]);

  // Track if we've already attempted to start the stream (use ref to prevent re-renders)
  const hasAttemptedStartRef = useRef(false);
  const startStreamCalledRef = useRef(false);

  // Handle successful stream creation and auto-start if enabled
  useEffect(() => {
    // Only run once when stream is created and address is available
    if (
      !isCreated ||
      hasAttemptedStartRef.current ||
      isStarting ||
      isStarted ||
      startStreamCalledRef.current
    ) {
      return;
    }

    // Wait for stream address to be available
    if (autoStart && !createdStreamAddress) {
      return;
    }

    if (createdStreamAddress && autoStart && depositAmount) {
      // Auto-start the stream if checkbox is enabled (only once)
      hasAttemptedStartRef.current = true;
      startStreamCalledRef.current = true;
      startStream();
    } else if (!autoStart) {
      hasAttemptedStartRef.current = true;
      toast.success(
        "Stream created successfully! Start it from the dashboard."
      );
      router.push("/dashboard");
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [
    isCreated,
    createdStreamAddress,
    autoStart,
    depositAmount,
    isStarting,
    isStarted,
  ]);

  // Handle successful stream start
  useEffect(() => {
    if (isStarted) {
      toast.success("Stream created and started successfully!");
      router.push("/dashboard");
    }
  }, [isStarted, router]);

  // Handle errors
  useEffect(() => {
    if (createError) {
      toast.error(`Failed to create stream: ${createError.message}`);
    }
  }, [createError]);

  useEffect(() => {
    if (startError) {
      toast.error(
        `Failed to start stream: ${startError.message}. You can start it manually from the dashboard.`
      );
      router.push("/dashboard");
    }
  }, [startError, router]);

  const validateForm = () => {
    const newErrors: Record<string, string> = {};

    if (!recipient || !recipient.startsWith("0x") || recipient.length !== 42) {
      newErrors.recipient = "Valid Ethereum address required";
    }
    if (!flowRatePerHour || Number.parseFloat(flowRatePerHour) <= 0) {
      newErrors.flowRate = "Flow rate must be greater than 0";
    }
    if (!depositAmount || Number.parseFloat(depositAmount) <= 0) {
      newErrors.deposit = "Deposit must be greater than 0";
    }

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!isConnected) {
      toast.error("Please connect your wallet");
      return;
    }

    if (!validateForm()) {
      toast.error("Please fix the errors in the form");
      return;
    }

    // Reset refs for new stream creation
    hasAttemptedStartRef.current = false;
    startStreamCalledRef.current = false;

    // First approve if needed
    if (needsApproval) {
      approve(ADDRESSES.ContinuumFactory, depositAmount);
      return;
    }

    // Then create stream
    createStream(recipient as `0x${string}`, flowRatePerHour, depositAmount);
  };

  const flowRatePerSecond = flowRatePerHour
    ? (Number.parseFloat(flowRatePerHour) / 3600).toFixed(18)
    : "0";
  const estimatedDuration =
    depositAmount && flowRatePerHour
      ? (
          (Number.parseFloat(depositAmount) /
            Number.parseFloat(flowRatePerHour)) *
          60
        ).toFixed(1)
      : "0";

  return (
    <main className="min-h-screen bg-background">
      <div className="max-w-2xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <div className="space-y-8">
          <div>
            <h1 className="text-4xl font-bold mb-2">Create Stream</h1>
            <p className="text-muted-foreground">
              Set up a new payment stream to pay someone over time
            </p>
          </div>

          <div className="grid md:grid-cols-3 gap-6">
            {/* Form */}
            <div className="md:col-span-1">
              <Card className="p-6 space-y-6">
                <form onSubmit={handleSubmit} className="space-y-4">
                  <div>
                    <label className="block text-sm font-medium mb-2">
                      Recipient Address
                    </label>
                    <Input
                      placeholder="0x..."
                      value={recipient}
                      onChange={(e) => {
                        setRecipient(e.target.value);
                        setErrors({ ...errors, recipient: "" });
                      }}
                      className={errors.recipient ? "border-destructive" : ""}
                    />
                    {errors.recipient && (
                      <p className="text-destructive text-sm mt-1">
                        {errors.recipient}
                      </p>
                    )}
                  </div>

                  <div>
                    <label className="block text-sm font-medium mb-2">
                      Flow Rate (USDC per hour)
                    </label>
                    <Input
                      type="number"
                      placeholder="0.00"
                      step="0.01"
                      value={flowRatePerHour}
                      onChange={(e) => {
                        setFlowRatePerHour(e.target.value);
                        setErrors({ ...errors, flowRate: "" });
                      }}
                      className={errors.flowRate ? "border-destructive" : ""}
                    />
                    {errors.flowRate && (
                      <p className="text-destructive text-sm mt-1">
                        {errors.flowRate}
                      </p>
                    )}
                  </div>

                  <div>
                    <label className="block text-sm font-medium mb-2">
                      Initial Deposit (USDC)
                    </label>
                    <Input
                      type="number"
                      placeholder="0.00"
                      step="0.01"
                      value={depositAmount}
                      onChange={(e) => {
                        setDepositAmount(e.target.value);
                        setErrors({ ...errors, deposit: "" });
                      }}
                      className={errors.deposit ? "border-destructive" : ""}
                    />
                    {errors.deposit && (
                      <p className="text-destructive text-sm mt-1">
                        {errors.deposit}
                      </p>
                    )}
                    {isConnected && (
                      <p className="text-xs text-muted-foreground mt-1">
                        Balance: {parseFloat(usdcBalance).toFixed(2)} USDC
                      </p>
                    )}
                  </div>

                  <div className="flex items-center space-x-2">
                    <Checkbox
                      id="autoStart"
                      checked={autoStart}
                      onCheckedChange={(checked) =>
                        setAutoStart(checked === true)
                      }
                    />
                    <Label
                      htmlFor="autoStart"
                      className="text-sm font-medium leading-none peer-disabled:cursor-not-allowed peer-disabled:opacity-70"
                    >
                      Start stream immediately after creation
                    </Label>
                  </div>

                  {!isConnected ? (
                    <Button
                      type="button"
                      className="w-full bg-primary hover:bg-primary/90"
                      disabled
                    >
                      Connect Wallet to Continue
                    </Button>
                  ) : needsApproval ? (
                    <Button
                      type="button"
                      className="w-full bg-primary hover:bg-primary/90"
                      onClick={() => {
                        // Approve a bit more than needed for gas efficiency
                        const approveAmount = depositAmount
                          ? (parseFloat(depositAmount) * 1.1).toFixed(2)
                          : "0";
                        approve(ADDRESSES.ContinuumFactory, approveAmount);
                      }}
                      disabled={isApproving}
                    >
                      {isApproving ? "Approving..." : `Approve USDC`}
                    </Button>
                  ) : (
                    <Button
                      type="submit"
                      className="w-full bg-primary hover:bg-primary/90"
                      disabled={isCreating || isApproving || isStarting}
                    >
                      {isStarting
                        ? "Starting Stream..."
                        : isCreating
                        ? "Creating..."
                        : autoStart
                        ? "Create & Start Stream"
                        : "Create Stream"}
                    </Button>
                  )}

                  <Link href="/dashboard">
                    <Button
                      type="button"
                      variant="outline"
                      className="w-full bg-transparent"
                    >
                      Cancel
                    </Button>
                  </Link>
                </form>
              </Card>
            </div>

            {/* Preview */}
            <div className="md:col-span-2 space-y-4">
              <Card className="p-6 space-y-4">
                <h2 className="text-lg font-semibold">Preview</h2>

                <div className="space-y-3 bg-muted/50 p-4 rounded-lg">
                  <div className="flex justify-between">
                    <span className="text-muted-foreground">
                      Recipient Will Earn
                    </span>
                    <span className="font-mono font-semibold">
                      {flowRatePerHour || "0"} USDC / hour
                    </span>
                  </div>

                  <div className="flex justify-between">
                    <span className="text-muted-foreground">
                      Flow Rate (per second)
                    </span>
                    <span className="font-mono font-semibold">
                      {flowRatePerSecond} USDC/sec
                    </span>
                  </div>

                  <div className="flex justify-between">
                    <span className="text-muted-foreground">Total Deposit</span>
                    <span className="font-mono font-semibold">
                      {depositAmount || "0"} USDC
                    </span>
                  </div>

                  <div className="border-t border-border pt-3 flex justify-between">
                    <span className="text-muted-foreground">Duration</span>
                    <span className="font-mono font-semibold text-accent">
                      {estimatedDuration} minutes
                    </span>
                  </div>
                </div>

                <div className="bg-accent/10 border border-accent/20 rounded-lg p-4">
                  <p className="text-sm">
                    Your deposit will last approximately{" "}
                    <span className="font-semibold text-accent">
                      {estimatedDuration} minutes
                    </span>{" "}
                    at the current flow rate. The recipient can withdraw earned
                    funds at any time.
                  </p>
                </div>

                {isConnected && (
                  <div className="bg-muted/50 border border-border rounded-lg p-4 space-y-2">
                    <p className="text-sm text-muted-foreground">
                      Your USDC Balance:{" "}
                      <span className="font-semibold text-foreground">
                        {parseFloat(usdcBalance).toFixed(2)} USDC
                      </span>
                    </p>
                    {needsApproval && (
                      <p className="text-xs text-muted-foreground">
                        You need to approve the factory to spend {depositAmount}{" "}
                        USDC first
                      </p>
                    )}
                    {autoStart ? (
                      <p className="text-xs text-muted-foreground">
                        ✓ Stream will start immediately after creation
                      </p>
                    ) : (
                      <p className="text-xs text-muted-foreground">
                        ⚠ Stream will be created but not started. You'll need to
                        start it manually from the dashboard.
                      </p>
                    )}
                  </div>
                )}
              </Card>
            </div>
          </div>
        </div>
      </div>
    </main>
  );
}
