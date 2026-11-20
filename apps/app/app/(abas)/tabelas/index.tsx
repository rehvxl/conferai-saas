import { useRouter } from "expo-router";
import { useState } from "react";
import { CampoTexto, Filtros, Linha, SeloVersao, T, TelaLista } from "../../../componentes/ui";
import { codigos, tabelas, VERSAO_VIGENTE } from "../../../dados/ilustrativo";
import type { NomeTabela } from "../../../dados/tipos";

const sem = (t: string) =>
  t
    .normalize("NFD")
    .replace(/\p{Diacritic}/gu, "")
    .toLowerCase();

// M7, Tabelas: consulta das tabelas oficiais na Versão vigente. Funciona sem internet porque as tabelas
// são baixadas com a Versão. A comparação entre Versões e a consulta por data ficam na web.
export default function Tabelas() {
  const router = useRouter();
  const [tabela, setTabela] = useState<NomeTabela>("ncm");
  const [q, setQ] = useState("");
  const lista = codigos[tabela].filter(
    (c) => !q.trim() || sem(`${c.codigo} ${c.descricao}`).includes(sem(q.trim())),
  );
  return (
    <TelaLista
      titulo="Tabelas"
      cabecalho={
        <>
          <SeloVersao versao={VERSAO_VIGENTE} />
          <Filtros
            rotulo="Tabela"
            valor={tabela}
            aoMudar={(v) => setTabela(v as NomeTabela)}
            opcoes={tabelas.map((t) => ({ valor: t.id, rotulo: t.nome }))}
          />
          <CampoTexto
            rotulo="Buscar"
            value={q}
            onChangeText={setQ}
            placeholder="Código ou descrição"
            autoCapitalize="none"
          />
        </>
      }
      data={lista}
      keyExtractor={(c) => c.codigo}
      ListEmptyComponent={
        <T v="corpo" className="px-4 py-6 text-grafite">
          Nenhum código encontrado. Confira o texto ou procure por outra parte da descrição.
        </T>
      }
      renderItem={({ item: c }) => (
        <Linha aoPressionar={() => router.push(`/tabelas/${c.codigo}?tabela=${c.tabela}`)}>
          <T v="codigo">{c.codigo}</T>
          <T v="corpo">{c.descricao}</T>
        </Linha>
      )}
    />
  );
}
