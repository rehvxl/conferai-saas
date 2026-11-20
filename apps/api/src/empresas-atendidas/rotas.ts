import {
  CadastrarEmpresaAtendidaSchema,
  ConsultaCnpjSchema,
  DadosPublicosDoCnpjSchema,
  EditarEmpresaAtendidaSchema,
  EmpresaAtendidaSchema,
  EmpresasAtendidasQuerySchema,
  ListaDeEmpresasAtendidasSchema,
  ProblemaSchema,
} from "@conferai/contratos";
import { createRoute, type OpenAPIHono, z } from "@hono/zod-openapi";
import type { Ambiente } from "../ambiente.ts";
import { exigirConta } from "../contas/index.ts";

const problema = (descricao: string) => ({
  description: descricao,
  content: { "application/problem+json": { schema: ProblemaSchema } },
});
const json = <T extends z.ZodType>(schema: T) => ({
  required: true,
  content: { "application/json": { schema } },
});
const ok = <T extends z.ZodType>(descricao: string, schema: T) => ({
  description: descricao,
  content: { "application/json": { schema } },
});
const sessaoRequerida = [{ sessao: [] }];
const IdParam = z.object({ id: z.string().min(1) });

const rotas = {
  consultarCnpj: createRoute({
    method: "post",
    path: "/empresas-atendidas/consulta-cnpj",
    tags: ["empresas-atendidas"],
    summary: "Dados públicos do CNPJ para preencher o cadastro (POST: o CNPJ não vai à URL)",
    security: sessaoRequerida,
    request: { body: json(ConsultaCnpjSchema) },
    responses: {
      200: ok("Dados públicos; `situacaoCadastral` diz se está baixado", DadosPublicosDoCnpjSchema),
      400: problema("CNPJ inválido"),
      401: problema("Sem sessão"),
      404: problema("A fonte pública não conhece o CNPJ"),
      503: problema("A fonte pública está indisponível"),
    },
  }),
  listar: createRoute({
    method: "get",
    path: "/empresas-atendidas",
    tags: ["empresas-atendidas"],
    summary: "Lista, busca e filtra as Empresas atendidas da Conta",
    security: sessaoRequerida,
    request: { query: EmpresasAtendidasQuerySchema },
    responses: {
      200: ok("Página de Empresas atendidas", ListaDeEmpresasAtendidasSchema),
      401: problema("Sem sessão"),
    },
  }),
  cadastrar: createRoute({
    method: "post",
    path: "/empresas-atendidas",
    tags: ["empresas-atendidas"],
    summary: "Cadastra a Empresa atendida pelo CNPJ, com os dados conferidos pelo contador",
    security: sessaoRequerida,
    request: { body: json(CadastrarEmpresaAtendidaSchema) },
    responses: {
      201: ok("Empresa atendida cadastrada", EmpresaAtendidaSchema),
      400: problema("Dados ou CNPJ inválidos"),
      401: problema("Sem sessão"),
      402: problema("Limite de Empresas atendidas do Plano atingido"),
      404: problema("A fonte pública não conhece o CNPJ"),
      409: problema("A Conta já tem Empresa atendida com este CNPJ"),
      422: problema("CNPJ baixado na Receita"),
      503: problema("A fonte pública está indisponível"),
    },
  }),
  obter: createRoute({
    method: "get",
    path: "/empresas-atendidas/{id}",
    tags: ["empresas-atendidas"],
    summary: "Empresa atendida da Conta",
    security: sessaoRequerida,
    request: { params: IdParam },
    responses: {
      200: ok("Empresa atendida", EmpresaAtendidaSchema),
      401: problema("Sem sessão"),
      404: problema("Não existe ou é de outra Conta"),
    },
  }),
  editar: createRoute({
    method: "patch",
    path: "/empresas-atendidas/{id}",
    tags: ["empresas-atendidas"],
    summary: "Edita os dados, arquiva ou desarquiva a Empresa atendida",
    security: sessaoRequerida,
    request: { params: IdParam, body: json(EditarEmpresaAtendidaSchema) },
    responses: {
      200: ok("Empresa atendida atualizada", EmpresaAtendidaSchema),
      400: problema("Dados inválidos"),
      401: problema("Sem sessão"),
      404: problema("Não existe ou é de outra Conta"),
      409: problema("Empresa arquivada é só leitura"),
    },
  }),
};

export const registrarEmpresasAtendidas = (app: OpenAPIHono<Ambiente>) => {
  app.use("/empresas-atendidas", exigirConta);
  app.use("/empresas-atendidas/*", exigirConta);

  app.openapi(rotas.consultarCnpj, async (c) =>
    c.json(await c.get("empresasAtendidas").consultarCnpj(c.req.valid("json").cnpj), 200),
  );
  app.openapi(rotas.listar, async (c) =>
    c.json(await c.get("empresasAtendidas").listar(c.get("contaId"), c.req.valid("query")), 200),
  );
  app.openapi(rotas.cadastrar, async (c) =>
    c.json(await c.get("empresasAtendidas").cadastrar(c.get("contaId"), c.req.valid("json")), 201),
  );
  app.openapi(rotas.obter, async (c) =>
    c.json(await c.get("empresasAtendidas").obter(c.get("contaId"), c.req.valid("param").id), 200),
  );
  app.openapi(rotas.editar, async (c) =>
    c.json(
      await c
        .get("empresasAtendidas")
        .editar(c.get("contaId"), c.req.valid("param").id, c.req.valid("json")),
      200,
    ),
  );
};
