import { useLocalSearchParams, useRouter } from "expo-router";
import { View } from "react-native";
import { Aviso, Definicao, Linha, Secao, T, Tela } from "../../../../componentes/ui";
import { useDados } from "../../../../dados/estado";
import { empresas } from "../../../../dados/ilustrativo";

// M3, Empresa atendida: resumo, Itens e Simulações. Do celular se consulta e se decide; cadastrar Empresa,
// importar planilha e lote ficam na web (o celular é consulta, PRODUCT.md, Operating Context).
export default function Empresa() {
  const { empresaId } = useLocalSearchParams<{ empresaId: string }>();
  const router = useRouter();
  const { itens } = useDados();
  const e = empresas.find((x) => x.id === empresaId);
  if (!e)
    return (
      <Tela titulo="Não encontrada" voltar="Empresas atendidas" aoVoltar={() => router.back()}>
        <T>Empresa atendida não encontrada.</T>
      </Tela>
    );
  const meus = itens.filter((i) => i.empresaId === e.id);
  const sugeridas = meus.filter((i) => i.estado === "sugerida").length;
  const aRevisar = meus.filter((i) => i.aRevisar).length;
  const confirmadas = meus.filter((i) => i.estado === "confirmada").length;
  const sem = meus.filter((i) => i.estado === "sem-classificacao").length;
  return (
    <Tela titulo={e.nomeCurto} voltar="Empresas atendidas" aoVoltar={() => router.back()}>
      <View className="gap-1">
        <T v="corpo">{e.razaoSocial}</T>
        <T v="legenda">
          CNPJ <T v="codigo">{e.cnpj}</T>, {e.regime}, {e.municipio}, {e.uf}
        </T>
      </View>
      {e.regime === "Simples Nacional" ? (
        <Aviso titulo="Cobertura parcial: a alíquota efetiva do PGDAS-D não é coberta">
          A Simulação mostra CBS e IBS pelas alíquotas publicadas. O valor que a empresa recolhe no
          Simples Nacional não é calculado.
        </Aviso>
      ) : null}
      <Secao titulo="Itens">
        <Linha aoPressionar={() => router.push(`/empresas/${e.id}/itens`)}>
          <T v="corpo">
            <T v="numero">{meus.length}</T> Itens
          </T>
          <T v="legenda">
            {sem} sem Classificação, {sugeridas} sugeridas, das quais {aRevisar} a revisar,{" "}
            {confirmadas} confirmadas
          </T>
        </Linha>
        {aRevisar > 0 ? (
          <Linha aoPressionar={() => router.push(`/empresas/${e.id}/itens?estado=a-revisar`)}>
            <T v="corpo">Revisar os {aRevisar} a revisar</T>
          </Linha>
        ) : null}
      </Secao>
      <Secao titulo="Simulações recentes">
        <Linha aoPressionar={() => router.push("/simulacao/resultado?opcao=i_7k2001&valor=100000")}>
          <T v="corpo">Simulação 0005</T>
          <T v="legenda">Caixa de papelão ondulado, 18/11/2026</T>
        </Linha>
        <Definicao rotulo="Nova">
          <T v="legenda">Para simular uma operação nova, abra a aba Simulação.</T>
        </Definicao>
      </Secao>
    </Tela>
  );
}
