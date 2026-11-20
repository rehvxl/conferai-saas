import { cpSync, existsSync, mkdirSync, readFileSync, rmSync, symlinkSync } from "node:fs";
import { resolve } from "node:path";
import { DatabaseSync } from "node:sqlite";

const RAIZ = resolve(import.meta.dirname, "../../.oraculo");
const ORIGEM = resolve(RAIZ, "simples/fonte");
const DESTINO = resolve(RAIZ, "simples-alterado/fonte");

// O JAR é o mesmo (link para o `target/` do original); só o banco da cópia muda.
rmSync(resolve(RAIZ, "simples-alterado"), { recursive: true, force: true });
mkdirSync(resolve(DESTINO, "calculadora/db"), { recursive: true });
symlinkSync(resolve(ORIGEM, "target"), resolve(DESTINO, "target"));
const banco = resolve(DESTINO, "calculadora/db/calculadora-pro.db");
if (!existsSync(resolve(ORIGEM, "calculadora/db/calculadora-pro.db"))) {
  throw new Error("Banco do Simples ausente: rode oraculo/simples/construir-jar.sh antes.");
}
cpSync(resolve(ORIGEM, "calculadora/db/calculadora-pro.db"), banco);
const db = new DatabaseSync(banco);
db.exec(readFileSync(resolve(import.meta.dirname, "alteracoes.sql"), "utf8"));
db.close();
console.log(`Banco alterado para a segunda bateria do Simples: ${banco}`);
