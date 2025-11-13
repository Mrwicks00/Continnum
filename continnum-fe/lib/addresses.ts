/**
 * Contract addresses for Continuum on Base Sepolia
 */

export const ADDRESSES = {
  MockUSDC: "0x3e050A4c8019072F588E36dea6854EE35B1909E0" as `0x${string}`,
  ContinuumFactory:
    "0xcB4A842eb8F0d99B16Afc2568f55aE73304d7e12" as `0x${string}`,
} as const;

export type ContractName = keyof typeof ADDRESSES;
