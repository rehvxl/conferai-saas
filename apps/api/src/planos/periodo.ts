// O mês de consumo e a renovação seguem o calendário de Brasília, onde o contador vive: um instante UTC
// de 22h do último dia ainda é daquele mês.
const FUSO = "America/Sao_Paulo";
const formato = new Intl.DateTimeFormat("en-CA", {
  timeZone: FUSO,
  year: "numeric",
  month: "2-digit",
  day: "2-digit",
});

// Data civil (AAAA-MM-DD) do instante em Brasília.
export const dataCivil = (instante: Date) => formato.format(instante);

// Primeiro dia do mês do instante: chave do consumo mensal.
export const inicioDoMes = (instante: Date) => `${dataCivil(instante).slice(0, 7)}-01`;

// Primeiro dia do mês seguinte: quando o consumo zera.
export const renovacaoDoMes = (instante: Date) => {
  const [ano = 0, mes = 0] = dataCivil(instante).split("-").map(Number);
  return mes === 12 ? `${ano + 1}-01-01` : `${ano}-${String(mes + 1).padStart(2, "0")}-01`;
};
