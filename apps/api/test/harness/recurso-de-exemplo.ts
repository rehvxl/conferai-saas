import { randomUUID } from "node:crypto";
import type postgres from "postgres";
import { exigirConta } from "../../src/contas/index.ts";
import { ErroDeDominio } from "../../src/erros.ts";
import type { Harness } from "./harness.ts";

class NotaNaoEncontrada extends ErroDeDominio {
  readonly codigo = "nota_nao_encontrada";
  readonly status = 404;
  readonly titulo = "Nota não encontrada";
}

// Recurso de exemplo do padrão de isolamento: tabela com `contaId` e consultas que o exigem.
// Um módulo real segue o mesmo desenho: `contaId` da sessão (exigirConta), sempre no `where`,
// e "não é sua" indistinguível de "não existe" (404).
const buscarNota = async (sql: postgres.Sql, contaId: string, id: string) => {
  const [nota] =
    await sql`select id, texto from notas_de_exemplo where id = ${id} and conta_id = ${contaId}`;
  if (!nota) throw new NotaNaoEncontrada();
  return nota;
};

export const registrarNotasDeExemplo = async ({ app, sql }: Harness) => {
  await sql`create table notas_de_exemplo (id text primary key, conta_id text not null, texto text not null)`;
  app.use("/_teste/notas/*", exigirConta);
  app.use("/_teste/notas", exigirConta);
  app.post("/_teste/notas", async (c) => {
    const { texto } = await c.req.json<{ texto: string }>();
    const id = randomUUID();
    await sql`insert into notas_de_exemplo (id, conta_id, texto) values (${id}, ${c.get("contaId")}, ${texto})`;
    return c.json({ id }, 201);
  });
  app.get("/_teste/notas/:id", async (c) =>
    c.json(await buscarNota(sql, c.get("contaId"), c.req.param("id"))),
  );
  app.put("/_teste/notas/:id", async (c) => {
    const { texto } = await c.req.json<{ texto: string }>();
    await buscarNota(sql, c.get("contaId"), c.req.param("id"));
    await sql`update notas_de_exemplo set texto = ${texto} where id = ${c.req.param("id")} and conta_id = ${c.get("contaId")}`;
    return c.json({ ok: true });
  });
  app.delete("/_teste/notas/:id", async (c) => {
    await buscarNota(sql, c.get("contaId"), c.req.param("id"));
    await sql`delete from notas_de_exemplo where id = ${c.req.param("id")} and conta_id = ${c.get("contaId")}`;
    return c.body(null, 204);
  });
};
