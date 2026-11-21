import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { mkdtempSync, readFileSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join, resolve } from "node:path";
import { describe, it } from "node:test";
import { fileURLToPath } from "node:url";

const raiz = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const filtrar = join(raiz, "scripts/filtrar-msg-commit.sh");

const rodar = (texto) => {
  const dir = mkdtempSync(join(tmpdir(), "commit-msg-"));
  const arquivo = join(dir, "msg");
  writeFileSync(arquivo, texto, "utf8");
  execFileSync("bash", [filtrar, arquivo]);
  return readFileSync(arquivo, "utf8");
};

describe("filtrar-msg-commit", () => {
  it("remove Co-authored-by em qualquer capitalização", () => {
    const saida = rodar("feat: algo\n\nCo-authored-by: bot <a@b.c>\nco-authored-by: x <y@z.c>\n");
    assert.equal(saida, "feat: algo\n\n");
  });

  it("remove linhas Generated with", () => {
    const saida = rodar("fix: bug\n\nGenerated with Cursor\n\ncorpo\n");
    assert.ok(saida.startsWith("fix: bug\n\n"));
    assert.ok(saida.includes("corpo\n"));
    assert.ok(!saida.includes("Generated"));
  });

  it("preserva o corpo legítimo", () => {
    const entrada = "chore: hooks\n\nTexto útil.\n";
    assert.equal(rodar(entrada), entrada);
  });
});
