import { limparCnpj, type ProblemaCnpj, problemaDoCnpj } from "@conferai/contratos/cnpj";

// CNPJ com máscara 00.000.000/0000-00. A validação (numérico e alfanumérico, módulo 11) é a mesma da API e
// vive em `@conferai/contratos/cnpj`; aqui ficam só a máscara e as mensagens da interface.
export { limparCnpj, type ProblemaCnpj, problemaDoCnpj };

// Termo de busca com cara de CNPJ, completo ou parcial: 8+ caracteres de CNPJ e ao menos 4 dígitos. Ele
// nunca vai à URL (Q4); na dúvida, vale como CNPJ, o que só custa não ficar no endereço da página.
export const pareceCnpj = (texto: string) => {
  const c = limparCnpj(texto);
  return c.length >= 8 && c.replace(/\D/g, "").length >= 4;
};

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

// Mensagens que dizem o problema e a saída (DESIGN.md, Campos).
export const mensagemDoCnpj = (p: ProblemaCnpj) =>
  ({
    incompleto: "O CNPJ está incompleto. Digite os 14 caracteres, no formato 00.000.000/0000-00.",
    repetido: "Esse CNPJ repete o mesmo caractere. Confira o número no cartão do CNPJ.",
    digitoVerificador:
      "Os dígitos verificadores não conferem. Confira o número no cartão do CNPJ ou na nota fiscal.",
  })[p];
