import { resolve } from "node:path";
import { drizzle } from "drizzle-orm/postgres-js";
import { migrate } from "drizzle-orm/postgres-js/migrator";
import type postgres from "postgres";

const PASTA = resolve(import.meta.dirname, "../../drizzle");

export const aplicarMigracoes = async (sql: postgres.Sql) => {
  await sql`create extension if not exists pgcrypto`;
  const db = drizzle(sql);
  await migrate(db, { migrationsFolder: PASTA });
};
