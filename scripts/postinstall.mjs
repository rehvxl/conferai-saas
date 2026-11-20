// Não altera hooks no CI (GitHub Actions e afins).
import { spawnSync } from "node:child_process";
import { existsSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = dirname(fileURLToPath(import.meta.url));
const raiz = resolve(__dirname, "..");

if (process.env.CI === "true") {
  process.exit(0);
}

const preparar = resolve(raiz, "scripts/preparar-git.sh");
if (!existsSync(preparar)) process.exit(0);

const r = spawnSync("bash", [preparar], { cwd: raiz, stdio: "inherit" });
process.exit(r.status === 0 ? 0 : 0);
