import { serve } from "@hono/node-server";
import postgres from "postgres";
import { criarApp } from "./app.ts";
import { carregarConfig } from "./config.ts";

const config = carregarConfig(process.env);
const app = criarApp(postgres(config.DATABASE_URL));

serve({ fetch: app.fetch, port: config.PORT }, ({ port }) => {
  console.log(`api ouvindo em http://localhost:${port}`);
});
