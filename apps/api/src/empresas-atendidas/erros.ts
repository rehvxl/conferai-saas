import { ErroDeDominio } from "../erros.ts";

export class CnpjNaoEncontrado extends ErroDeDominio {
  readonly codigo = "cnpj_nao_encontrado";
  readonly status = 404;
  readonly titulo = "Não encontramos este CNPJ nos dados públicos";
}

export class FonteDeCnpjIndisponivel extends ErroDeDominio {
  readonly codigo = "fonte_de_cnpj_indisponivel";
  readonly status = 503;
  readonly titulo = "Não foi possível consultar os dados públicos do CNPJ agora";
}

export class CnpjBaixado extends ErroDeDominio {
  readonly codigo = "cnpj_baixado";
  readonly status = 422;
  readonly titulo = "Este CNPJ está baixado na Receita. Não cadastramos Empresa atendida com ele.";
}

export class EmpresaAtendidaNaoEncontrada extends ErroDeDominio {
  readonly codigo = "empresa_atendida_nao_encontrada";
  readonly status = 404;
  readonly titulo = "Empresa atendida não encontrada";
}

export class EmpresaAtendidaJaCadastrada extends ErroDeDominio {
  readonly codigo = "empresa_atendida_ja_cadastrada";
  readonly status = 409;
  readonly titulo = "Esta Conta já tem uma Empresa atendida com este CNPJ";
}

export class EmpresaAtendidaArquivada extends ErroDeDominio {
  readonly codigo = "empresa_atendida_arquivada";
  readonly status = 409;
  readonly titulo = "Empresa atendida arquivada é só leitura. Desarquive para editar.";
}
