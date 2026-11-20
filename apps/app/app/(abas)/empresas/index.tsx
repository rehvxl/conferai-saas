import { useRouter } from "expo-router";
import { useState } from "react";
import { CampoTexto, Linha, T, TelaLista } from "../../../componentes/ui";
import { empresas } from "../../../dados/ilustrativo";

const sem = (t: string) =>
  t
    .normalize("NFD")
    .replace(/\p{Diacritic}/gu, "")
    .toLowerCase();

// M2, Empresas atendidas: lista e busca por razão social, nome fantasia ou CNPJ. A troca de Empresa é a
// própria lista; o app não tem a paleta do teclado. O id é opaco e o CNPJ nunca vai na rota (Q4).
export default function Empresas() {
  const router = useRouter();
  const [q, setQ] = useState("");
  const digitos = q.replace(/\D/g, "");
  const achadas = empresas.filter(
    (e) =>
      !q.trim() ||
      sem(`${e.razaoSocial} ${e.nomeCurto}`).includes(sem(q.trim())) ||
      (digitos.length >= 3 && e.cnpj.replace(/\D/g, "").includes(digitos)),
  );
  return (
    <TelaLista
      titulo="Empresas atendidas"
      cabecalho={
        <CampoTexto
          rotulo="Buscar"
          value={q}
          onChangeText={setQ}
          placeholder="Razão social ou CNPJ"
          returnKeyType="search"
          autoCapitalize="none"
        />
      }
      data={achadas}
      keyExtractor={(e) => e.id}
      ListEmptyComponent={
        <T v="corpo" className="px-4 py-6 text-grafite">
          Nenhuma Empresa atendida encontrada. Confira o texto ou os dígitos do CNPJ.
        </T>
      }
      renderItem={({ item: e }) => {
        const pend = e.pendencias;
        const resumo = [
          pend.semClassificacao ? `${pend.semClassificacao} sem Classificação` : null,
          pend.sugeridas ? `${pend.sugeridas} sugeridas` : null,
          pend.aRevisar ? `${pend.aRevisar} a revisar` : null,
        ]
          .filter(Boolean)
          .join(", ");
        return (
          <Linha aoPressionar={() => router.push(`/empresas/${e.id}`)}>
            <T v="bloco">{e.nomeCurto}</T>
            <T v="codigo">{e.cnpj}</T>
            <T v="legenda">
              {e.regime}
              {resumo ? `, ${resumo}` : ", nada pendente"}
            </T>
          </Linha>
        );
      }}
    />
  );
}
