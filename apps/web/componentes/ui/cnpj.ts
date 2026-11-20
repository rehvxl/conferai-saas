// CNPJ com máscara 00.000.000/0000-00. Aceita o formato alfanumérico (12 caracteres de A-Z e 0-9
// e 2 dígitos verificadores), que a Receita adota para cadastros novos a partir de julho de 2026.
const SO_VALIDOS = /[^0-9A-Z]/g;

export const limparCnpj = (texto: string) =>
  texto.toUpperCase().replace(SO_VALIDOS, "").slice(0, 14);

export const mascararCnpj = (texto: string) => {
  const c = limparCnpj(texto);
  const partes = [c.slice(0, 2), c.slice(2, 5), c.slice(5, 8), c.slice(8, 12), c.slice(12, 14)];
  return [
    partes[0],
    partes[1] && `.${partes[1]}`,
    partes[2] && `.${partes[2]}`,
    partes[3] && `/${partes[3]}`,
    partes[4] && `-${partes[4]}`,
  ]
    .filter(Boolean)
    .join("");
};

const dv = (base: string) => {
  const pesos =
    base.length === 12
      ? [5, 4, 3, 2, 9, 8, 7, 6, 5, 4, 3, 2]
      : [6, 5, 4, 3, 2, 9, 8, 7, 6, 5, 4, 3, 2];
  const soma = [...base].reduce((s, ch, i) => s + (ch.charCodeAt(0) - 48) * (pesos[i] ?? 0), 0);
  const resto = soma % 11;
  return resto < 2 ? 0 : 11 - resto;
};

export type ProblemaCnpj = "incompleto" | "digitoVerificador" | "repetido";

// Devolve o problema ou null quando o CNPJ é válido. Formato (letras só nas 12 primeiras posições)
// e dígitos verificadores seguem o cálculo módulo 11 da Receita.
export const problemaDoCnpj = (texto: string): ProblemaCnpj | null => {
  const c = limparCnpj(texto);
  if (!/^[0-9A-Z]{12}[0-9]{2}$/.test(c)) return "incompleto";
  if (/^(.)\1+$/.test(c)) return "repetido";
  const d1 = dv(c.slice(0, 12));
  const d2 = dv(c.slice(0, 12) + d1);
  return c.slice(12) === `${d1}${d2}` ? null : "digitoVerificador";
};

// Mensagens que dizem o problema e a saída (DESIGN.md, Campos).
export const mensagemDoCnpj = (p: ProblemaCnpj) =>
  ({
    incompleto: "O CNPJ está incompleto. Digite os 14 caracteres, no formato 00.000.000/0000-00.",
    repetido: "Esse CNPJ repete o mesmo caractere. Confira o número no cartão do CNPJ.",
    digitoVerificador:
      "Os dígitos verificadores não conferem. Confira o número no cartão do CNPJ ou na nota fiscal.",
  })[p];
