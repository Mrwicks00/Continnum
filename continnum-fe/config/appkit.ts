import type { AppKitNetwork } from "@reown/appkit"
import { cookieStorage, createStorage } from "@wagmi/core"
import { WagmiAdapter } from "@reown/appkit-adapter-wagmi"
import { baseSepolia } from "@reown/appkit/networks"

export const projectId = process.env.NEXT_PUBLIC_PROJECT_ID

if (!projectId) {
  throw new Error("NEXT_PUBLIC_PROJECT_ID is not defined")
}

const appUrl = process.env.NEXT_PUBLIC_APP_URL ?? "http://localhost:3000"

const baseSepoliaNetwork = baseSepolia as AppKitNetwork

export const networks = [baseSepoliaNetwork] as [AppKitNetwork, ...AppKitNetwork[]]
export const defaultNetwork = baseSepoliaNetwork

export const metadata = {
  name: "Continuum",
  description: "Real-time money streaming on Base Sepolia",
  url: appUrl,
  icons: [`${appUrl}/icon.svg`],
}

export const wagmiAdapter = new WagmiAdapter({
  storage: createStorage({
    storage: cookieStorage,
  }),
  ssr: true,
  projectId,
  networks,
})

export const wagmiConfig = wagmiAdapter.wagmiConfig

