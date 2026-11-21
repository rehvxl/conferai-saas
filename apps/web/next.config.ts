import type { NextConfig } from "next";

// `@conferai/contratos` exporta TypeScript puro (sem build): o Next precisa compilá-lo.
// O envio de planilha (até 2 MB, limite da API) passa por server action: o padrão de 1 MB não basta.
const config: NextConfig = {
  transpilePackages: ["@conferai/contratos"],
  experimental: { serverActions: { bodySizeLimit: "3mb" } },
};

export default config;
