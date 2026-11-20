import { PostgreSqlContainer } from "@testcontainers/postgresql";
import type { TestProject } from "vitest/node";

declare module "vitest" {
  export interface ProvidedContext {
    urlBancoAdmin: string;
  }
}

// Um único Postgres para toda a execução; cada arquivo de teste ganha seu próprio banco (ver harness.ts).
export default async function setup(project: TestProject) {
  const container = await new PostgreSqlContainer("postgres:17").start();
  project.provide("urlBancoAdmin", container.getConnectionUri());
  return () => container.stop();
}
