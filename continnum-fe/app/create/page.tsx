"use client"

import type React from "react"
import { useState } from "react"
import { Card } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { useRouter } from "next/navigation"
import toast from "react-hot-toast"
import Link from "next/link"

export default function CreateStream() {
  const router = useRouter()
  const [recipient, setRecipient] = useState("")
  const [flowRatePerHour, setFlowRatePerHour] = useState("")
  const [depositAmount, setDepositAmount] = useState("")
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [errors, setErrors] = useState<Record<string, string>>({})

  const validateForm = () => {
    const newErrors: Record<string, string> = {}

    if (!recipient || !recipient.startsWith("0x") || recipient.length !== 42) {
      newErrors.recipient = "Valid Ethereum address required"
    }
    if (!flowRatePerHour || Number.parseFloat(flowRatePerHour) <= 0) {
      newErrors.flowRate = "Flow rate must be greater than 0"
    }
    if (!depositAmount || Number.parseFloat(depositAmount) <= 0) {
      newErrors.deposit = "Deposit must be greater than 0"
    }

    setErrors(newErrors)
    return Object.keys(newErrors).length === 0
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()

    if (!validateForm()) {
      toast.error("Please fix the errors in the form")
      return
    }

    setIsSubmitting(true)
    try {
      // Mock transaction
      await new Promise((resolve) => setTimeout(resolve, 2000))
      toast.success("Stream created successfully!")
      router.push("/dashboard")
    } catch (error) {
      toast.error("Failed to create stream")
    } finally {
      setIsSubmitting(false)
    }
  }

  const flowRatePerSecond = flowRatePerHour ? (Number.parseFloat(flowRatePerHour) / 3600).toFixed(18) : "0"
  const estimatedDuration =
    depositAmount && flowRatePerHour
      ? ((Number.parseFloat(depositAmount) / Number.parseFloat(flowRatePerHour)) * 60).toFixed(1)
      : "0"

  return (
    <main className="min-h-screen bg-background">
      <div className="max-w-2xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <div className="space-y-8">
          <div>
            <h1 className="text-4xl font-bold mb-2">Create Stream</h1>
            <p className="text-muted-foreground">Set up a new payment stream to pay someone over time</p>
          </div>

          <div className="grid md:grid-cols-3 gap-6">
            {/* Form */}
            <div className="md:col-span-1">
              <Card className="p-6 space-y-6">
                <form onSubmit={handleSubmit} className="space-y-4">
                  <div>
                    <label className="block text-sm font-medium mb-2">Recipient Address</label>
                    <Input
                      placeholder="0x..."
                      value={recipient}
                      onChange={(e) => {
                        setRecipient(e.target.value)
                        setErrors({ ...errors, recipient: "" })
                      }}
                      className={errors.recipient ? "border-destructive" : ""}
                    />
                    {errors.recipient && <p className="text-destructive text-sm mt-1">{errors.recipient}</p>}
                  </div>

                  <div>
                    <label className="block text-sm font-medium mb-2">Flow Rate (ETH per hour)</label>
                    <Input
                      type="number"
                      placeholder="0.00"
                      step="0.0001"
                      value={flowRatePerHour}
                      onChange={(e) => {
                        setFlowRatePerHour(e.target.value)
                        setErrors({ ...errors, flowRate: "" })
                      }}
                      className={errors.flowRate ? "border-destructive" : ""}
                    />
                    {errors.flowRate && <p className="text-destructive text-sm mt-1">{errors.flowRate}</p>}
                  </div>

                  <div>
                    <label className="block text-sm font-medium mb-2">Initial Deposit (ETH)</label>
                    <Input
                      type="number"
                      placeholder="0.00"
                      step="0.0001"
                      value={depositAmount}
                      onChange={(e) => {
                        setDepositAmount(e.target.value)
                        setErrors({ ...errors, deposit: "" })
                      }}
                      className={errors.deposit ? "border-destructive" : ""}
                    />
                    {errors.deposit && <p className="text-destructive text-sm mt-1">{errors.deposit}</p>}
                  </div>

                  <Button type="submit" className="w-full bg-primary hover:bg-primary/90" disabled={isSubmitting}>
                    {isSubmitting ? "Creating..." : "Create Stream"}
                  </Button>

                  <Link href="/dashboard">
                    <Button type="button" variant="outline" className="w-full bg-transparent">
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
                    <span className="text-muted-foreground">Recipient Will Earn</span>
                    <span className="font-mono font-semibold">{flowRatePerHour} ETH / hour</span>
                  </div>

                  <div className="flex justify-between">
                    <span className="text-muted-foreground">Flow Rate (per second)</span>
                    <span className="font-mono font-semibold">{flowRatePerSecond} ETH/sec</span>
                  </div>

                  <div className="flex justify-between">
                    <span className="text-muted-foreground">Total Deposit</span>
                    <span className="font-mono font-semibold">{depositAmount || "0"} ETH</span>
                  </div>

                  <div className="border-t border-border pt-3 flex justify-between">
                    <span className="text-muted-foreground">Duration</span>
                    <span className="font-mono font-semibold text-accent">{estimatedDuration} minutes</span>
                  </div>
                </div>

                <div className="bg-accent/10 border border-accent/20 rounded-lg p-4">
                  <p className="text-sm">
                    Your deposit will last approximately{" "}
                    <span className="font-semibold text-accent">{estimatedDuration} minutes</span> at the current flow
                    rate. The recipient can withdraw earned funds at any time.
                  </p>
                </div>

                <div className="bg-destructive/10 border border-destructive/20 rounded-lg p-4">
                  <p className="text-sm">
                    Estimated gas cost: <span className="font-semibold">0.0001 ETH</span> (varies based on network
                    conditions)
                  </p>
                </div>
              </Card>
            </div>
          </div>
        </div>
      </div>
    </main>
  )
}
