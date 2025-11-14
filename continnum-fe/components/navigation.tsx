"use client"

import Link from "next/link"
import { Button } from "@/components/ui/button"
import { useAccount } from "wagmi"
import { useUSDCBalance, useUSDCFaucet } from "@/hooks/useUSDC"

export function Navigation() {
  const { isConnected } = useAccount()
  const { balance: usdcBalance } = useUSDCBalance()
  const { faucet, isPending: isFauceting } = useUSDCFaucet()

  return (
    <nav className="border-b border-border/50 backdrop-blur-sm sticky top-0 z-50 bg-background/80 supports-backdrop-filter:bg-background/60">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-6">
        <Link
          href="/"
          className="text-2xl font-bold bg-linear-to-r from-primary to-secondary bg-clip-text text-transparent"
        >
          Continuum
        </Link>

        <div className="hidden md:flex items-center gap-6 text-sm font-medium text-muted-foreground">
          <Link href="/create" className="hover:text-foreground transition-colors">
            Create Stream
          </Link>
          <Link href="/dashboard" className="hover:text-foreground transition-colors">
            Dashboard
          </Link>
        </div>

        <div className="flex items-center gap-3">
          {isConnected && (
            <>
              <div className="hidden sm:flex items-center gap-2 px-3 py-1.5 bg-muted rounded-md">
                <span className="text-xs text-muted-foreground">Balance:</span>
                <span className="text-sm font-semibold">{parseFloat(usdcBalance).toFixed(2)} USDC</span>
              </div>
              <Button
                size="sm"
                variant="outline"
                onClick={() => faucet()}
                disabled={isFauceting}
                className="hidden sm:flex"
              >
                {isFauceting ? "Claiming..." : "Faucet"}
              </Button>
            </>
          )}
          <appkit-button />
        </div>
      </div>
    </nav>
  )
}

