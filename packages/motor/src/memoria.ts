import type { Valor } from "./decimal.ts";

/** Um passo da memória: a expressão do tratamento e o resultado publicado na hora em que ela rodou. */
export interface PassoMemoria {
  passo:
    | "aliquota"
    | "aliquotaEfetiva"
    | "baseCalculo"
    | "tributoCalculado"
    | "percentualDiferimento"
    | "valorDiferimento"
    | "tributoDevido";
  expressao: string;
  /** Moeda com 2 casas ou alíquota com 2 a 4, no formato de saída do JAR (ponto decimal). */
  resultado: string;
}

/**
 * O que o JAR lê para montar o texto da memória, mais o tributo calculado e o devido
 * (valores intermediários que o texto não cita, mas o passo a passo precisa).
 * Na suspensão a alíquota e o devido publicados aqui são zero, como o grupo que o JAR formata
 * antes da compra governamental.
 */
export interface MemoriaTributo {
  baseCalculo: Valor;
  aliquota: Valor;
  percentualReducao: Valor | null;
  percentualDiferimento: Valor | null;
  valorDiferimento: Valor | null;
  tributoCalculado: Valor;
  tributoDevido: Valor;
  passos: PassoMemoria[];
}

export interface MemoriaImpostoSeletivo {
  classificacaoId: number;
  baseCalculo: Valor;
  aliquotaAdValorem: Valor | null;
  aliquotaAdRem: Valor | null;
  /** Texto da quantidade, como o `BigDecimal.toString` do JAR; vazio quando o grupo não traz. */
  quantidade: string;
  unidade: string;
  valor: Valor | null;
  passos: PassoMemoria[];
}

export interface MemoriaCalculo {
  /** Identificador da Versão das tabelas recebido na entrada; `null` se quem chamou não informou. */
  versaoTabelas: string | null;
  /** Classificação do texto (a do item; na suspensão, a da suspensão, não a regular). */
  classificacaoId: number;
  quantidade: string;
  unidade: string;
  cbs: MemoriaTributo;
  ibsEstadual: MemoriaTributo;
  ibsMunicipal: MemoriaTributo;
  impostoSeletivo: MemoriaImpostoSeletivo | null;
}
