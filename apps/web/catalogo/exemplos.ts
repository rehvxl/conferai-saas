import type { EmpresaAtendida } from "../componentes/ui/paleta-comandos";
import type { EstadoClassificacao, Origem } from "../componentes/ui/selo-estado";
import type { VersaoTabelas } from "../componentes/ui/selo-versao-tabelas";

// Dados de exemplo das histórias. Nada aqui é de empresa, norma ou tabela reais: CNPJs com dígito
// verificador válido, mas inventados; códigos fiscais fora de qualquer tabela (capítulo 99 de NCM
// não existe); versão e datas ilustrativas. Nenhum foi conferido contra a Receita.
export const versao: VersaoTabelas = { id: "T-0042", data: "01/10/2026" };

export const baseLegal = {
  norma: "LC 214/2025",
  dispositivo: "art. 00 (exemplo)",
  href: "#base-legal-de-exemplo",
};

export const trechoDeExemplo =
  "Texto ilustrativo do dispositivo, no lugar do trecho que o motor cita da norma.";

export const empresas: EmpresaAtendida[] = [
  {
    id: "1",
    razaoSocial: "Empresa Exemplo 01 Ltda",
    cnpj: "11.222.333/0001-81",
    regime: "Lucro Presumido",
  },
  {
    id: "2",
    razaoSocial: "Empresa Exemplo 02 Comércio Ltda",
    cnpj: "11.444.777/0001-61",
    regime: "Simples Nacional",
  },
  {
    id: "3",
    razaoSocial: "Empresa Exemplo 03 Serviços Ltda",
    cnpj: "12.345.678/0001-95",
    regime: "Lucro Presumido",
  },
  {
    id: "4",
    razaoSocial: "Empresa Exemplo 04 Indústria Ltda",
    cnpj: "20.468.193/0001-17",
    regime: "Lucro Real",
  },
  {
    id: "5",
    razaoSocial: "Empresa Exemplo 05 Ltda",
    cnpj: "12.ABC.345/01DE-35",
    regime: "Simples Nacional",
  },
  {
    id: "6",
    razaoSocial: "Empresa Exemplo 06 Ltda",
    cnpj: "30.579.284/0001-83",
    regime: "Simples Nacional",
    arquivada: true,
  },
];

export type ItemDeExemplo = {
  id: string;
  descricao: string;
  codigo: string;
  cst: string;
  cClassTrib: string;
  estado: EstadoClassificacao;
  origem: Origem;
  confianca: number | null;
  versao: string;
};

const estados: [EstadoClassificacao, Origem, number | null][] = [
  ["confirmada", "regra", null],
  ["sugerida", "ia", 92],
  ["a-revisar", "ia", 41],
  ["confirmada", "ia", 88],
  ["sugerida", "regra", null],
  ["a-revisar", "ia", 57],
];

export const itens: ItemDeExemplo[] = Array.from({ length: 14 }, (_, i) => {
  const [estado, origem, confianca] = estados[i % estados.length] as (typeof estados)[number];
  const n = String(i + 1).padStart(2, "0");
  return {
    id: n,
    descricao: `Item de exemplo ${n}`,
    codigo: `9999.99.${n}`,
    cst: "999",
    cClassTrib: `9999${n}`,
    estado,
    origem,
    confianca,
    versao: versao.id,
  };
});

export const destinos = [
  { id: "itens", rotulo: "Itens", atalho: "g i" },
  { id: "simulacoes", rotulo: "Simulações", atalho: "g s" },
  { id: "tabelas", rotulo: "Tabelas", atalho: "g t" },
  { id: "plano", rotulo: "Conta e Plano", atalho: "g c" },
];

export const acoes = [
  { id: "nova-empresa", rotulo: "Nova Empresa atendida" },
  { id: "novo-item", rotulo: "Novo Item", atalho: "n" },
  { id: "importar", rotulo: "Importar planilha", atalho: "i" },
  { id: "simular", rotulo: "Nova Simulação" },
];
