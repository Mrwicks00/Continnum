"use client"

import type React from "react"
import { useEffect, useMemo } from "react"
import { QueryClient, QueryClientProvider } from "@tanstack/react-query"
import { Toaster } from "react-hot-toast"
import { createAppKit } from "@reown/appkit/react"
import { cookieToInitialState, WagmiProvider, type Config } from "wagmi"
import { wagmiAdapter, projectId, networks, defaultNetwork, metadata } from "@/config/appkit"

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      staleTime: 30000,
      gcTime: 5 * 60 * 1000,
    },
  },
})

let appKitInitialized = false

export function Providers({
  children,
  cookies,
}: {
  children: React.ReactNode
  cookies?: string | null
}) {
  const initialState = useMemo(
    () => cookieToInitialState(wagmiAdapter.wagmiConfig as Config, cookies ?? ""),
    [cookies],
  )

  useEffect(() => {
    if (appKitInitialized) return

    createAppKit({
      adapters: [wagmiAdapter],
      projectId,
      networks,
      defaultNetwork,
      metadata,
      features: {
        analytics: true,
      },
    })

    appKitInitialized = true
  }, [])

  return (
    <WagmiProvider config={wagmiAdapter.wagmiConfig as Config} initialState={initialState}>
      <QueryClientProvider client={queryClient}>
        {children}
        <Toaster
          position="top-right"
          toastOptions={{
            style: {
              background: "#1e293b",
              color: "#f1f5f9",
              border: "1px solid #334155",
            },
          }}
        />
      </QueryClientProvider>
    </WagmiProvider>
  )
}
