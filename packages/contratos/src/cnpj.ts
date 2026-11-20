// Validação do CNPJ, numérico ou alfanumérico (formato da Receita a partir de julho de 2026): 12 caracteres
// de A-Z e 0-9 e 2 dígitos verificadores, módulo 11. Fica numa entrada própria (`@conferai/contratos/cnpj`)
// para o cliente da web validar sem carregar o Zod; é a mesma regra que a API aplica.
const SO_VALIDOS = /[^0-9A-Z]/g;

export const limparCnpj = (texto: string) =>
  texto.toUpperCase().replace(SO_VALIDOS, "").slice(0, 14);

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

// Devolve o problema ou null quando o CNPJ é válido. Letras só nas 12 primeiras posições.
export const problemaDoCnpj = (texto: string): ProblemaCnpj | null => {
  const c = limparCnpj(texto);
  if (!/^[0-9A-Z]{12}[0-9]{2}$/.test(c)) return "incompleto";
  if (/^(.)\1+$/.test(c)) return "repetido";
  const d1 = dv(c.slice(0, 12));
  const d2 = dv(c.slice(0, 12) + d1);
  return c.slice(12) === `${d1}${d2}` ? null : "digitoVerificador";
};
