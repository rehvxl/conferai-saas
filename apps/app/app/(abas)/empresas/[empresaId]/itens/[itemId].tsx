import { useLocalSearchParams, useRouter } from "expo-router";
import { useState } from "react";
import { Pressable, View } from "react-native";
import {
  Aviso,
  AvisoResponsabilidade,
  BlocoRastreabilidade,
  Botao,
  Definicao,
  Folha,
  Secao,
  SeloEstado,
  T,
  Tela,
} from "../../../../../componentes/ui";
import { useDados } from "../../../../../dados/estado";
import { codigos, VERSAO_VIGENTE } from "../../../../../dados/ilustrativo";

// M5, Item e Classificação: ler, confirmar, corrigir (histórias 48, 49, 95 e 96). Confirmar só age no Item
// aberto, com a base legal e a Versão das tabelas na primeira dobra e o botão fixo no rodapé: nunca em
// linha de lista (D9, Q7). A confirmação é ato do profissional e mostra quem e quando.
export default function ItemDaEmpresa() {
  const { empresaId, itemId } = useLocalSearchParams<{ empresaId: string; itemId: string }>();
  const router = useRouter();
  const { itens, confirmar, reabrir, manterConfirmada, corrigir } = useDados();
  const [corrigindo, setCorrigindo] = useState(false);
  const [aviso, setAviso] = useState("");
  const i = itens.find((x) => x.id === itemId && x.empresaId === empresaId);
  const voltar = () => router.back();
  if (!i)
    return (
      <Tela titulo="Item não encontrado" voltar="Itens" aoVoltar={voltar}>
        <T>Este Item não existe nesta Empresa atendida.</T>
      </Tela>
    );
  const estado = i.aRevisar ? "a-revisar" : i.estado;
  const alternativas = codigos.cclasstrib.slice(0, 4);
  const temClassificacao = i.estado !== "sem-classificacao" && i.codigos && i.baseLegal;
  const afetado = !!i.afetadoPor;

  const rodape = !temClassificacao ? (
    <T v="legenda">Peça a Classificação deste Item na web. O app só consulta e confirma.</T>
  ) : i.estado === "confirmada" ? (
    <>
      {afetado ? (
        <Botao
          variante="primario"
          rotulo={`Manter confirmada, revisada na Versão ${VERSAO_VIGENTE.id}`}
          onPress={() => {
            manterConfirmada(i.id);
            setAviso(`Mantida confirmada, revisada na Versão ${VERSAO_VIGENTE.id}.`);
          }}
        />
      ) : null}
      <Botao
        variante={afetado ? "secundario" : "primario"}
        rotulo="Reabrir a Classificação"
        onPress={() => {
          reabrir(i.id);
          setAviso("Classificação reaberta: voltou a sugerida.");
        }}
      />
    </>
  ) : (
    <>
      <Botao
        variante="primario"
        rotulo="Confirmar Classificação"
        onPress={() => {
          confirmar(i.id);
          setAviso("Classificação confirmada por Você.");
        }}
      />
      <Botao variante="secundario" rotulo="Corrigir" onPress={() => setCorrigindo(true)} />
    </>
  );

  return (
    <View className="flex-1">
      <Tela titulo="Item" voltar="Itens" aoVoltar={voltar} rodape={rodape}>
        <View className="gap-2">
          <T v="bloco">{i.descricao}</T>
          <SeloEstado estado={temClassificacao ? estado : "sem-classificacao"} origem={i.origem} />
        </View>
        <View accessibilityLiveRegion="polite">
          {aviso ? <Aviso tom="sucesso" titulo={aviso} /> : null}
        </View>
        {i.aRevisar ? <Aviso titulo="A revisar">{i.aRevisar}</Aviso> : null}
        {afetado ? (
          <Aviso titulo={`Afetado pela Versão ${i.afetadoPor}`}>
            A regra deste código mudou na Versão das tabelas mais nova. Mantenha a Classificação
            como confirmada, registrando a revisão, ou reabra.
          </Aviso>
        ) : null}
        {i.revisadaNa ? (
          <T v="legenda">Revisada na Versão {i.revisadaNa}, por Você, em 20/11/2026.</T>
        ) : null}

        {temClassificacao && i.codigos && i.baseLegal ? (
          <>
            <BlocoRastreabilidade
              versao={VERSAO_VIGENTE}
              linhas={[
                {
                  rotulo: "Base legal",
                  valor: (
                    <T v="tabela" className="text-nota underline">
                      {i.baseLegal.norma}, {i.baseLegal.dispositivo}
                    </T>
                  ),
                },
                {
                  rotulo: "Origem",
                  valor: <T>{i.origem === "regra" ? "Regra da tabela" : "IA"}</T>,
                },
                ...(i.estado === "confirmada" && i.confirmadaPor
                  ? [
                      {
                        rotulo: "Confirmada por",
                        valor: (
                          <T>
                            {i.confirmadaPor}, <T v="codigo">{i.confirmadaEm}</T>
                          </T>
                        ),
                      },
                    ]
                  : []),
              ]}
            />
            <Secao titulo="Classificação">
              <Definicao rotulo="NCM ou NBS">
                <T v="codigo">{i.codigos.ncmNbs}</T>
              </Definicao>
              <Definicao rotulo="CST">
                <T v="codigo">{i.codigos.cst}</T>
              </Definicao>
              <Definicao rotulo="cClassTrib">
                <T v="codigo">{i.codigos.cClassTrib}</T>
              </Definicao>
              {i.confianca ? (
                <Definicao rotulo="Confiança">
                  <T>{i.confianca}</T>
                </Definicao>
              ) : null}
            </Secao>
            <Secao titulo="Base legal">
              <T v="corpo" className="bg-painel px-3 py-2">
                “{i.baseLegal.trecho}”
              </T>
            </Secao>
            {i.justificativa ? (
              <Secao titulo="Justificativa">
                <T v="corpo">{i.justificativa}</T>
              </Secao>
            ) : null}
            {i.estado === "sugerida" ? <AvisoResponsabilidade /> : null}
          </>
        ) : (
          <Aviso tom="info" titulo="Este Item ainda não tem Classificação">
            Pedir a Classificação gasta o limite do Plano e é feito na web, onde dá para conferir a
            descrição e o NCM antes.
          </Aviso>
        )}
      </Tela>

      <Folha
        aberta={corrigindo}
        titulo="Corrigir o cClassTrib"
        aoFechar={() => setCorrigindo(false)}
      >
        <T v="legenda">
          Escolha o código certo. A Classificação volta a sugerida, e você a confirma em seguida.
        </T>
        <View>
          {alternativas.map((a) => (
            <Pressable
              key={a.codigo}
              accessibilityRole="button"
              accessibilityLabel={`Usar o cClassTrib ${a.codigo}, ${a.descricao}`}
              onPress={() => {
                corrigir(i.id, a.codigo);
                setCorrigindo(false);
                setAviso(`Corrigida para o cClassTrib ${a.codigo}. Confirme para concluir.`);
              }}
              className="min-h-12 justify-center border-b border-divisor py-2 active:bg-realce"
            >
              <T v="codigo">{a.codigo}</T>
              <T v="legenda">{a.descricao}</T>
            </Pressable>
          ))}
        </View>
      </Folha>
    </View>
  );
}
