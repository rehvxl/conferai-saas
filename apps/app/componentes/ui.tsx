import type { ReactNode } from "react";
import {
  FlatList,
  type FlatListProps,
  Pressable,
  type PressableProps,
  ScrollView,
  Text,
  TextInput,
  type TextInputProps,
  type TextProps,
  View,
} from "react-native";
import { useDados } from "../dados/estado";
import { ULTIMA_SINCRONIZACAO } from "../dados/ilustrativo";
import type { EstadoDoItem, Origem, VersaoTabelas } from "../dados/tipos";
import {
  IconeARevisar,
  IconeConfirmada,
  IconeDivergente,
  IconeInfo,
  IconeSeta,
  IconeSugerida,
} from "./icones";
import { useCores, useMargens, usePlataforma } from "./tema";

// Primitivas do app com os tokens via NativeWind (classes de `tailwind.config.ts`): nenhum valor visual
// solto. Mesmas regras do web: números e códigos em mono, estado em ícone, rótulo e cor, plano e sem
// sombra, cantos em esquadro. Alvo de toque de 48 (`min-h-12`), acima dos 44 pt do iOS e dos 48 dp do
// Android.
const estilos = {
  titulo: ["font-titulo text-2xl leading-tight", "text-tinta"],
  tituloAndroid: ["font-titulo text-xl leading-tight", "text-tinta"],
  secao: ["font-titulo text-xl leading-snug", "text-tinta"],
  bloco: ["font-ui-forte text-lg leading-snug", "text-tinta"],
  corpo: ["font-ui text-base leading-normal", "text-tinta"],
  rotulo: ["font-ui-medio text-sm leading-snug", "text-tinta"],
  tabela: ["font-ui text-sm leading-snug", "text-tinta"],
  legenda: ["font-ui text-sm leading-snug", "text-grafite"],
  numero: ["font-mono text-sm", "text-tinta"],
  codigo: ["font-mono text-sm", "text-tinta"],
  numeroGrande: ["font-mono-medio text-xl", "text-tinta"],
} as const;

// A cor padrão do estilo só vale quando quem usa não passou a sua (`text-nota`, `text-acao-texto`): duas
// classes de cor no mesmo texto brigam e a ordem do CSS decide, o que apagou o rótulo do botão primário.
const tamanhos = /^text-(xs|sm|base|lg|xl|2xl|3xl)$/;
const temCor = (className?: string) =>
  (className ?? "").split(/\s+/).some((c) => c.startsWith("text-") && !tamanhos.test(c));

export const T = ({
  v = "corpo",
  className,
  ...p
}: TextProps & { v?: keyof typeof estilos; className?: string }) => (
  <Text
    className={`${estilos[v][0]} ${temCor(className) ? "" : estilos[v][1]} ${className ?? ""}`}
    {...p}
  />
);

// ---- Aviso offline e cabeçalho da tela ----------------------------------------------------------

export const Aviso = ({
  tom = "aviso",
  titulo,
  children,
}: {
  tom?: "aviso" | "erro" | "sucesso" | "info";
  titulo: string;
  children?: ReactNode;
}) => {
  const c = {
    aviso: { f: "bg-aviso-fundo", t: "text-aviso-texto", I: IconeARevisar, cor: "aviso" },
    erro: { f: "bg-erro-fundo", t: "text-erro-texto", I: IconeDivergente, cor: "erro" },
    sucesso: { f: "bg-sucesso-fundo", t: "text-sucesso-texto", I: IconeConfirmada, cor: "sucesso" },
    info: {
      f: "bg-estado-sugerida-fundo",
      t: "text-estado-sugerida-texto",
      I: IconeInfo,
      cor: "info",
    },
  }[tom];
  const cores = useCores();
  const cor =
    tom === "aviso"
      ? cores.aviso.texto
      : tom === "erro"
        ? cores.erro.texto
        : tom === "sucesso"
          ? cores.sucesso.texto
          : cores.estado.sugerida.texto;
  return (
    <View
      accessibilityRole={tom === "erro" ? "alert" : undefined}
      accessibilityLiveRegion="polite"
      className={`flex-row gap-3 rounded-sm px-3 py-2 ${c.f}`}
    >
      <View className="mt-0.5">
        <c.I cor={cor} />
      </View>
      <View className="flex-1 gap-0.5">
        <T v="rotulo" className={c.t}>
          {titulo}
        </T>
        {children ? (
          <T v="legenda" className={c.t}>
            {children}
          </T>
        ) : null}
      </View>
    </View>
  );
};

const BannerSemInternet = () => {
  const { offline } = useDados();
  if (!offline) return null;
  return (
    <Aviso tom="aviso" titulo="Sem internet">
      Você vê os dados da última sincronização, em {ULTIMA_SINCRONIZACAO}. Simulações rodam neste
      aparelho.
    </Aviso>
  );
};

// iOS: título grande nas telas de topo, em linha nas de detalhe, e o voltar é o nome da tela anterior.
// Android: barra superior com título à esquerda e seta de voltar. A navegação do sistema (gesto de
// voltar) continua ativa: o `Stack` do expo-router a mantém; o cabeçalho só desenha.
export const Cabecalho = ({
  titulo,
  voltar,
  aoVoltar,
}: {
  titulo: string;
  voltar?: string;
  aoVoltar?: () => void;
}) => {
  const p = usePlataforma();
  const ios = p === "ios";
  return (
    <View className="gap-1">
      {voltar && ios ? (
        <Pressable
          onPress={aoVoltar}
          accessibilityRole="link"
          accessibilityLabel={`Voltar para ${voltar}`}
          className="-ml-2 min-h-12 flex-row items-center self-start pr-3"
        >
          <IconeSeta tamanho={20} />
          <T v="corpo" className="text-nota">
            {voltar}
          </T>
        </Pressable>
      ) : null}
      <View className="flex-row items-center gap-1">
        {voltar && !ios ? (
          <Pressable
            onPress={aoVoltar}
            accessibilityRole="link"
            accessibilityLabel={`Voltar para ${voltar}`}
            className="-ml-3 size-12 items-center justify-center"
          >
            <IconeSeta tamanho={24} />
          </Pressable>
        ) : null}
        <T
          v={ios && !voltar ? "titulo" : ios ? "secao" : "tituloAndroid"}
          accessibilityRole="header"
          className="flex-1"
        >
          {titulo}
        </T>
      </View>
    </View>
  );
};

export const Tela = ({
  titulo,
  voltar,
  aoVoltar,
  children,
  rodape,
}: {
  titulo: string;
  voltar?: string;
  aoVoltar?: () => void;
  children: ReactNode;
  rodape?: ReactNode;
}) => {
  const m = useMargens();
  return (
    <View className="flex-1 bg-papel" style={{ paddingTop: m.top }}>
      <ScrollView
        contentContainerClassName="w-full max-w-xl gap-4 self-center px-4 pb-6"
        keyboardShouldPersistTaps="handled"
        automaticallyAdjustKeyboardInsets
      >
        <Cabecalho titulo={titulo} voltar={voltar} aoVoltar={aoVoltar} />
        <BannerSemInternet />
        {children}
      </ScrollView>
      {rodape ? (
        <View className="gap-2 border-t border-divisor bg-papel px-4 py-3">{rodape}</View>
      ) : null}
    </View>
  );
};

// Lista virtualizada: catálogos têm centenas de Itens (carteira de dezenas a centenas de Empresas).
export const TelaLista = <Dado,>({
  titulo,
  voltar,
  aoVoltar,
  cabecalho,
  ...lista
}: Omit<FlatListProps<Dado>, "ListHeaderComponent"> & {
  titulo: string;
  voltar?: string;
  aoVoltar?: () => void;
  cabecalho?: ReactNode;
}) => {
  const m = useMargens();
  return (
    <View className="flex-1 bg-papel" style={{ paddingTop: m.top }}>
      <FlatList
        contentContainerClassName="w-full max-w-xl gap-0 self-center pb-6"
        keyboardShouldPersistTaps="handled"
        ListHeaderComponent={
          <View className="gap-4 px-4 pb-2">
            <Cabecalho titulo={titulo} voltar={voltar} aoVoltar={aoVoltar} />
            <BannerSemInternet />
            {cabecalho}
          </View>
        }
        {...lista}
      />
    </View>
  );
};

// ---- Blocos -------------------------------------------------------------------------------------

export const Secao = ({ titulo, children }: { titulo: string; children: ReactNode }) => (
  <View className="gap-2">
    <T v="bloco" accessibilityRole="header" className="border-b border-divisor pb-1">
      {titulo}
    </T>
    {children}
  </View>
);

export const Botao = ({
  variante = "secundario",
  rotulo,
  ...p
}: Omit<PressableProps, "children"> & {
  variante?: "primario" | "secundario" | "destrutivo" | "fantasma";
  rotulo: string;
}) => {
  const classes = {
    primario: "bg-acao-fundo border border-acao-fundo active:bg-grafite",
    secundario: "border border-borda active:bg-realce",
    destrutivo: "bg-erro-texto border border-erro-texto active:bg-erro-fundo",
    fantasma: "border border-transparent active:bg-realce",
  }[variante];
  const texto = {
    primario: "text-acao-texto",
    secundario: "text-tinta",
    destrutivo: "text-papel",
    fantasma: "text-nota underline",
  }[variante];
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={rotulo}
      accessibilityState={{ disabled: !!p.disabled }}
      className={`min-h-12 items-center justify-center rounded-sm px-4 ${classes} ${p.disabled ? "border-dashed border-borda bg-transparent" : ""}`}
      {...p}
    >
      <T v="rotulo" className={p.disabled ? "text-grafite" : texto}>
        {rotulo}
      </T>
    </Pressable>
  );
};

export const Linha = ({
  aoPressionar,
  children,
}: {
  aoPressionar: () => void;
  children: ReactNode;
}) => (
  // O nome acessível é o próprio conteúdo da linha, na ordem do que se vê (WCAG 2.5.3).
  <Pressable
    onPress={aoPressionar}
    accessibilityRole="link"
    className="min-h-12 flex-row items-center gap-3 border-b border-divisor px-4 py-3 active:bg-realce"
  >
    <View className="flex-1 gap-1">{children}</View>
    <IconeSeta direita tamanho={16} />
  </Pressable>
);

export const Definicao = ({ rotulo, children }: { rotulo: string; children: ReactNode }) => (
  <View className="flex-row items-baseline gap-4">
    <T v="rotulo" className="w-28 text-grafite">
      {rotulo}
    </T>
    <View className="flex-1">{children}</View>
  </View>
);

// ---- Estado da Classificação --------------------------------------------------------------------

const visual = {
  sugerida: {
    rotulo: "Sugerida",
    Icone: IconeSugerida,
    box: "bg-estado-sugerida-fundo border-dashed border-estado-sugerida-texto",
    texto: "text-estado-sugerida-texto",
  },
  "a-revisar": {
    rotulo: "A revisar",
    Icone: IconeARevisar,
    box: "bg-estado-a-revisar-fundo border-transparent",
    texto: "text-estado-a-revisar-texto",
  },
  confirmada: {
    rotulo: "Confirmada",
    Icone: IconeConfirmada,
    box: "bg-estado-confirmada-fundo border-estado-confirmada-texto",
    texto: "text-estado-confirmada-texto",
  },
} as const;

export const SeloEstado = ({ estado, origem }: { estado: EstadoDoItem; origem?: Origem }) => {
  const c = useCores();
  if (estado === "sem-classificacao")
    return (
      <View className="self-start rounded-sm border border-dashed border-borda px-2 py-0.5">
        <T v="rotulo" className="text-grafite">
          Sem Classificação
        </T>
      </View>
    );
  const v = visual[estado];
  const cor =
    estado === "confirmada"
      ? c.estado.confirmada.texto
      : estado === "a-revisar"
        ? c.estado.aRevisar.texto
        : c.estado.sugerida.texto;
  return (
    <View className="flex-row items-center gap-2 self-start">
      {/* A confirmada leva a moldura dupla de carimbo: filete de fora a 2 px de vão. */}
      <View
        className={
          estado === "confirmada"
            ? "rounded-sm border border-estado-confirmada-texto p-0.5"
            : "rounded-sm"
        }
      >
        <View className={`flex-row items-center gap-1 rounded-sm border px-2 py-0.5 ${v.box}`}>
          <v.Icone cor={cor} tamanho={14} />
          <T v="rotulo" className={v.texto}>
            {v.rotulo}
          </T>
        </View>
      </View>
      {estado === "sugerida" && origem ? (
        <T v="legenda">{origem === "regra" ? "por regra" : "por IA"}</T>
      ) : null}
    </View>
  );
};

// Bloco de rastreabilidade (assinatura do produto): filete de 2 px por 64, duas colunas, mesmo conteúdo
// do web. Sem ele o resultado é um defeito (princípio 1).
export const BlocoRastreabilidade = ({
  versao,
  linhas,
}: {
  versao: VersaoTabelas;
  linhas?: { rotulo: string; valor: ReactNode }[];
}) => (
  <View accessible accessibilityLabel="Rastreabilidade do resultado" className="gap-3 py-2">
    <View className="h-0.5 w-16 bg-tinta" />
    <View className="gap-2">
      <Definicao rotulo="Versão das tabelas">
        <T v="codigo">
          {versao.id}, {versao.data}
        </T>
      </Definicao>
      {linhas?.map((l) => (
        <Definicao key={l.rotulo} rotulo={l.rotulo}>
          {l.valor}
        </Definicao>
      ))}
    </View>
  </View>
);

export const AvisoResponsabilidade = () => (
  <T v="legenda">
    A Classificação sugerida é uma proposta. A decisão e a responsabilidade por ela são do
    profissional que a confirma.
  </T>
);

// ---- Controles ----------------------------------------------------------------------------------

export const CampoTexto = ({
  rotulo,
  ajuda,
  erro,
  ...p
}: TextInputProps & { rotulo: string; ajuda?: string; erro?: string }) => {
  const c = useCores();
  return (
    <View className="gap-1">
      <T v="rotulo">{rotulo}</T>
      <TextInput
        accessibilityLabel={rotulo}
        placeholderTextColor={c.grafite}
        className={`min-h-12 rounded-sm border bg-painel px-3 font-ui text-base text-tinta ${erro ? "border-erro-texto" : "border-borda"}`}
        {...p}
      />
      {ajuda ? <T v="legenda">{ajuda}</T> : null}
      {erro ? (
        <T v="legenda" className="text-erro-texto" accessibilityRole="alert">
          {erro}
        </T>
      ) : null}
    </View>
  );
};

// Filtros por estado com a contagem (arquitetura de informação, 6.3); a ativa leva contorno de tinta.
export const Filtros = ({
  rotulo,
  opcoes,
  valor,
  aoMudar,
}: {
  rotulo: string;
  opcoes: { valor: string; rotulo: string; contagem?: number }[];
  valor: string;
  aoMudar: (v: string) => void;
}) => (
  <View role="radiogroup" aria-label={rotulo}>
    <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerClassName="gap-2">
      {opcoes.map((o) => {
        const ativo = o.valor === valor;
        return (
          <Pressable
            key={o.valor}
            onPress={() => aoMudar(o.valor)}
            role="radio"
            aria-checked={ativo}
            className={`min-h-12 flex-row items-center gap-2 rounded-sm border px-3 ${ativo ? "border-tinta bg-realce" : "border-borda"}`}
          >
            <T v="rotulo">{o.rotulo}</T>
            {o.contagem !== undefined ? <T v="numero">{o.contagem}</T> : null}
          </Pressable>
        );
      })}
    </ScrollView>
  </View>
);

// Folha de baixo para tarefa curta e dispensável. No aparelho vira `presentation: "formSheet"` do
// expo-router (gesto de arrastar para fechar do sistema); aqui é uma camada sobre a tela, porque o
// `Modal` do navegador sai da raiz e perderia as variáveis do tema.
export const Folha = ({
  aberta,
  titulo,
  aoFechar,
  children,
}: {
  aberta: boolean;
  titulo: string;
  aoFechar: () => void;
  children: ReactNode;
}) => {
  const m = useMargens();
  if (!aberta) return null;
  return (
    <View className="absolute inset-0 justify-end bg-papel/80" accessibilityViewIsModal>
      <Pressable
        onPress={aoFechar}
        accessibilityLabel="Fechar"
        accessibilityRole="button"
        className="flex-1"
      />
      <View
        className="gap-3 rounded-lg bg-elevada px-4 pt-4 shadow-dialogo"
        style={{ paddingBottom: m.bottom + 16 }}
      >
        <View className="flex-row items-center justify-between gap-3">
          <T v="bloco" accessibilityRole="header" className="flex-1">
            {titulo}
          </T>
          <Pressable
            onPress={aoFechar}
            accessibilityRole="button"
            accessibilityLabel="Cancelar"
            className="min-h-12 justify-center px-2"
          >
            <T v="rotulo" className="text-nota">
              Cancelar
            </T>
          </Pressable>
        </View>
        {children}
      </View>
    </View>
  );
};

const milhar = (n: number) => String(n).replace(/\B(?=(\d{3})+(?!\d))/g, ".");

// Consumo do Plano (7.4 da arquitetura de informação): "usadas de limite", a barra e, perto do limite
// (80%), o estado dito em texto com ícone, nunca só cor. Sem limite, o texto diz "ilimitadas".
export const MedidorUso = ({
  rotulo,
  usadas,
  limite,
}: {
  rotulo: string;
  usadas: number;
  limite: number | null;
}) => {
  const perto = limite !== null && usadas / limite >= 0.8;
  return (
    <View className="gap-1">
      <View className="flex-row items-baseline justify-between gap-3">
        <T v="rotulo">{rotulo}</T>
        <T v="numero">
          {limite === null
            ? `${milhar(usadas)} usadas, ilimitadas`
            : `${milhar(usadas)} de ${milhar(limite)}`}
        </T>
      </View>
      {limite !== null ? (
        <View
          accessibilityRole="progressbar"
          accessibilityLabel={`${rotulo}, ${milhar(usadas)} de ${milhar(limite)}`}
          accessibilityValue={{ min: 0, max: limite, now: usadas }}
          className="h-2 overflow-hidden rounded-sm bg-divisor"
        >
          <View
            className={`h-full ${perto ? "bg-aviso-texto" : "bg-acao-fundo"}`}
            style={{ width: `${Math.min(100, (usadas / limite) * 100)}%` }}
          />
        </View>
      ) : null}
      {perto ? (
        <View className="flex-row items-center gap-1">
          <IconeARevisar tamanho={14} />
          <T v="rotulo" className="text-aviso-texto">
            Perto do limite
          </T>
        </View>
      ) : null}
    </View>
  );
};

// Versão das tabelas em mono, com a data, num contorno (selo da web, `SeloVersaoTabelas`).
export const SeloVersao = ({ versao }: { versao: VersaoTabelas }) => (
  <View className="flex-row flex-wrap items-center gap-2 self-start rounded-sm border border-borda px-2 py-0.5">
    <T v="rotulo" className="text-grafite">
      Versão das tabelas
    </T>
    <T v="codigo">
      {versao.id}, {versao.data}
    </T>
  </View>
);
