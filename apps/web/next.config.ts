import type { NextConfig } from "next";

// `@conferai/contratos` exporta TypeScript puro (sem build): o Next precisa compilá-lo.
const config: NextConfig = { transpilePackages: ["@conferai/contratos"] };

export default config;
