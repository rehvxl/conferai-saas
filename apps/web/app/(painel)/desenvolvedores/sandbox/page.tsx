import type { Metadata } from "next";
import Link from "next/link";
import { ControlesPrototipo } from "../../../../componentes/painel/controles-prototipo";
import { TelaSandbox } from "../../../../componentes/telas/sandbox";
import { Botao } from "../../../../componentes/ui/botao";
import { CabecalhoPagina } from "../../../../componentes/ui/cabecalho-pagina";
import { NavegacaoAbas } from "../../../../componentes/ui/navegacao-abas";
import { listarCasosDeReferencia, validarXml } from "../../../../dominio/fonte-onda4";
import { montarUrl, um } from "../../../../prototipo/params";
import { simulado } from "../../../../prototipo/simulado";

export const metadata: Metadata = { title: "Sandbox da API" };

const estados = [
  "completo",
  { valor: "sem-chave", rotulo: "Sem chave de sandbox" },
  "carregando",
  "erro",
  { valor: "xml-conforme", rotulo: "XML conforme" },
  { valor: "xml-divergente", rotulo: "XML com divergência" },
  { valor: "xml-invalido", rotulo: "XML inválido" },
];
const validos = estados.map((e) => (typeof e === "string" ? e : e.valor));
const abas = [
  { chave: "casos", rotulo: "Casos de referência" },
  { chave: "gerar", rotulo: "Gerar grupos XML" },
  { chave: "verificar", rotulo: "Verificar XML" },
] as const;

export default async function Sandbox({
  searchParams,
}: {
  searchParams: Promise<Record<string, string>>;
}) {
  const params = await searchParams;
  const s = simulado(params, validos);
  // Os estados do XML só fazem sentido na aba de verificação.
  const pedida = abas.find((a) => a.chave === um(params.aba))?.chave;
  const aba = pedida ?? (s.startsWith("xml-") ? "verificar" : "casos");
  const base = "/desenvolvedores/sandbox";
  const [casos, conforme, divergente, invalido] = await Promise.all([
    listarCasosDeReferencia(),
    validarXml("conforme"),
    validarXml("divergente"),
    validarXml("invalido"),
  ]);
  return (
    <div className="flex flex-col gap-4 px-4 py-6 xl:px-8">
      <ControlesPrototipo base={base} params={params} estados={estados} />
      <CabecalhoPagina
        titulo="Sandbox da API"
        descricao="Teste a sua integração com casos de referência e verifique XML antes de usar a chave de produção."
        acoes={
          <Botao asChild variante="secundario">
            <Link href="/desenvolvedores">Documentação</Link>
          </Botao>
        }
      />
      <NavegacaoAbas
        rotulo="Ferramentas do sandbox"
        abas={abas.map((a) => ({
          href: montarUrl(base, params, { aba: a.chave === "casos" ? undefined : a.chave }),
          rotulo: a.rotulo,
          atual: a.chave === aba,
        }))}
      />
      <TelaSandbox
        // A chave remonta a tela ao trocar de estado simulado.
        key={`${aba}-${s}`}
        aba={aba}
        estado={s === "sem-chave" ? "vazio" : s.startsWith("xml-") ? "completo" : s}
        xmlInicial={
          s.startsWith("xml-") ? (s.slice(4) as "conforme" | "divergente" | "invalido") : undefined
        }
        casos={casos}
        validacoes={{ conforme, divergente, invalido }}
      />
    </div>
  );
}
