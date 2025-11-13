export const FACTORY_ADDRESS = (process.env.NEXT_PUBLIC_FACTORY_ADDRESS || "0x") as `0x${string}`
export const BASE_SEPOLIA_CHAIN_ID = 84532

export const FACTORY_ABI = [
  {
    inputs: [
      { name: "recipient", type: "address" },
      { name: "flowRate", type: "uint256" },
    ],
    name: "createStream",
    outputs: [],
    stateMutability: "payable",
    type: "function",
  },
  {
    inputs: [{ name: "user", type: "address" }],
    name: "getStreamsByUser",
    outputs: [{ name: "", type: "address[]" }],
    stateMutability: "view",
    type: "function",
  },
] as const

export const STREAM_ABI = [
  {
    name: "getStreamDetails",
    outputs: [
      { name: "sender", type: "address" },
      { name: "recipient", type: "address" },
      { name: "flowRate", type: "uint256" },
      { name: "deposit", type: "uint256" },
      { name: "streamed", type: "uint256" },
      { name: "startTime", type: "uint256" },
    ],
    stateMutability: "view",
    type: "function",
  },
  {
    name: "getAvailableBalance",
    outputs: [{ name: "", type: "uint256" }],
    stateMutability: "view",
    type: "function",
  },
  {
    name: "withdraw",
    outputs: [],
    stateMutability: "nonpayable",
    type: "function",
  },
] as const
