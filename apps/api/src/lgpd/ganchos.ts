import {
  excluirDadosAssinaturas,
  excluirDadosAvisos,
  excluirDadosCatalogo,
  excluirDadosClassificacao,
  excluirDadosContas,
  excluirDadosEmpresasAtendidas,
  excluirDadosImportacao,
  excluirDadosPlanos,
  excluirDadosSimulacao,
  excluirDadosSugestaoIa,
  exportarDadosAssinaturas,
  exportarDadosAvisos,
  exportarDadosCatalogo,
  exportarDadosClassificacao,
  exportarDadosContas,
  exportarDadosEmpresasAtendidas,
  exportarDadosImportacao,
  exportarDadosPlanos,
  exportarDadosSimulacao,
  exportarDadosSugestaoIa,
} from "./dados-conta.ts";

export const ganchosLgpdContas = {
  exportarDadosDaConta: exportarDadosContas,
  excluirDadosDaConta: excluirDadosContas,
};

export const ganchosLgpdPlanos = {
  exportarDadosDaConta: exportarDadosPlanos,
  excluirDadosDaConta: excluirDadosPlanos,
};

export const ganchosLgpdAssinaturas = {
  exportarDadosDaConta: exportarDadosAssinaturas,
  excluirDadosDaConta: excluirDadosAssinaturas,
};

export const ganchosLgpdEmpresasAtendidas = {
  exportarDadosDaConta: exportarDadosEmpresasAtendidas,
  excluirDadosDaConta: excluirDadosEmpresasAtendidas,
};

export const ganchosLgpdCatalogo = {
  exportarDadosDaConta: exportarDadosCatalogo,
  excluirDadosDaConta: excluirDadosCatalogo,
};

export const ganchosLgpdImportacao = {
  exportarDadosDaConta: exportarDadosImportacao,
  excluirDadosDaConta: excluirDadosImportacao,
};

export const ganchosLgpdClassificacao = {
  exportarDadosDaConta: exportarDadosClassificacao,
  excluirDadosDaConta: excluirDadosClassificacao,
};

export const ganchosLgpdSugestaoIa = {
  exportarDadosDaConta: exportarDadosSugestaoIa,
  excluirDadosDaConta: excluirDadosSugestaoIa,
};

export const ganchosLgpdSimulacao = {
  exportarDadosDaConta: exportarDadosSimulacao,
  excluirDadosDaConta: excluirDadosSimulacao,
};

export const ganchosLgpdAvisos = {
  exportarDadosDaConta: exportarDadosAvisos,
  excluirDadosDaConta: excluirDadosAvisos,
};
