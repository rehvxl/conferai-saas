import { useState } from "react";
import { Aviso } from "../../componentes/ui/aviso";
import { Botao } from "../../componentes/ui/botao";
import {
  Campo,
  CampoCnpj,
  CampoTexto,
  Checkbox,
  Combobox,
  Select,
} from "../../componentes/ui/campo";
import { mensagemDoCnpj, problemaDoCnpj } from "../../componentes/ui/cnpj";
import { Amostra, Estados, Nota } from "../amostra";
import { empresas } from "../exemplos";
import { Pagina, Secao } from "../ui";

export default { title: "Componentes/Campos" };

const regimes = [
  { valor: "simples", rotulo: "Simples Nacional" },
  { valor: "presumido", rotulo: "Lucro Presumido" },
  { valor: "real", rotulo: "Lucro Real" },
];

const opcoesEmpresas = empresas.map((e) => ({
  valor: e.id,
  rotulo: e.razaoSocial,
  detalhe: e.cnpj,
}));

export const Texto = () => (
  <Pagina titulo="Campo de texto, estados">
    <Nota>
      Rótulo sempre visível acima, ajuda e erro ligados ao campo por aria-describedby. O erro diz o
      problema e a saída, com ícone, texto e borda em magenta.
    </Nota>
    <Estados colunas="18rem">
      <Amostra titulo="Padrão">
        <Campo rotulo="Razão social" ajuda="Como consta no cartão do CNPJ.">
          {(a) => <CampoTexto {...a} defaultValue="Empresa Exemplo 01 Ltda" />}
        </Campo>
      </Amostra>
      <Amostra titulo="Vazio com placeholder">
        <Campo rotulo="Nome fantasia" opcional>
          {(a) => <CampoTexto {...a} placeholder="Como você chama esta Empresa atendida" />}
        </Campo>
      </Amostra>
      <Amostra titulo="Foco">
        <Campo rotulo="Razão social">
          {(a) => <CampoTexto {...a} data-simular="foco" defaultValue="Empresa Exemplo 01 Ltda" />}
        </Campo>
      </Amostra>
      <Amostra titulo="Hover">
        <Campo rotulo="Razão social">
          {(a) => <CampoTexto {...a} data-simular="hover" defaultValue="Empresa Exemplo 01 Ltda" />}
        </Campo>
      </Amostra>
      <Amostra titulo="Desabilitado">
        <Campo rotulo="Razão social">
          {(a) => <CampoTexto {...a} disabled defaultValue="Empresa Exemplo 01 Ltda" />}
        </Campo>
      </Amostra>
      <Amostra titulo="Somente leitura">
        <Campo rotulo="Regime">
          {(a) => <CampoTexto {...a} readOnly defaultValue="Lucro Presumido" />}
        </Campo>
      </Amostra>
      <Amostra titulo="Carregando">
        <Campo rotulo="Razão social" ajuda="Buscando os dados públicos do CNPJ.">
          {(a) => <CampoTexto {...a} carregando defaultValue="" placeholder="Consultando…" />}
        </Campo>
      </Amostra>
      <Amostra titulo="Erro">
        <Campo
          rotulo="Razão social"
          erro="Informe a razão social. Ela aparece nas exportações para o cliente final."
        >
          {(a) => <CampoTexto {...a} defaultValue="" />}
        </Campo>
      </Amostra>
    </Estados>
  </Pagina>
);

const CnpjInterativo = ({
  inicial = "",
  validarAoMontar = false,
}: {
  inicial?: string;
  validarAoMontar?: boolean;
}) => {
  const [valor, setValor] = useState(inicial);
  const [tocado, setTocado] = useState(validarAoMontar);
  const p = problemaDoCnpj(valor);
  return (
    <Campo
      rotulo="CNPJ"
      ajuda="Letras e números são aceitos, como no CNPJ alfanumérico."
      erro={tocado && p ? mensagemDoCnpj(p) : undefined}
    >
      {(a) => <CampoCnpj {...a} value={valor} onChange={setValor} onBlur={() => setTocado(true)} />}
    </Campo>
  );
};

export const Cnpj = () => (
  <Pagina titulo="Campo de CNPJ com máscara">
    <Nota>
      A máscara 00.000.000/0000-00 entra enquanto você digita, em mono tabular. O dígito verificador
      é conferido ao sair do campo. CNPJs de exemplo, inventados.
    </Nota>
    <Estados colunas="18rem">
      <Amostra titulo="Vazio">
        <CnpjInterativo />
      </Amostra>
      <Amostra titulo="Válido">
        <CnpjInterativo inicial="11.222.333/0001-81" validarAoMontar />
      </Amostra>
      <Amostra titulo="Alfanumérico válido">
        <CnpjInterativo inicial="12.ABC.345/01DE-35" validarAoMontar />
      </Amostra>
      <Amostra titulo="Erro, incompleto">
        <CnpjInterativo inicial="11.222.333" validarAoMontar />
      </Amostra>
      <Amostra titulo="Erro, dígito verificador">
        <CnpjInterativo inicial="11.222.333/0001-82" validarAoMontar />
      </Amostra>
      <Amostra titulo="Desabilitado">
        <Campo rotulo="CNPJ">
          {(a) => <CampoCnpj {...a} value="11.222.333/0001-81" onChange={() => {}} disabled />}
        </Campo>
      </Amostra>
      <Amostra titulo="Carregando (consulta de dados públicos)">
        <Campo rotulo="CNPJ" ajuda="Buscando os dados públicos.">
          {(a) => <CampoCnpj {...a} value="11.222.333/0001-81" onChange={() => {}} carregando />}
        </Campo>
      </Amostra>
    </Estados>
  </Pagina>
);

export const SelectECombobox = () => (
  <Pagina titulo="Select e combobox">
    <Nota>
      Select para poucas opções, combobox quando há busca (Empresas atendidas, códigos). Setas,
      Enter e Esc; a digitação filtra o combobox por razão social ou CNPJ. A lista flutua sobre a
      superfície elevada, com sombra e sem borda.
    </Nota>
    <Secao titulo="Select">
      <Estados colunas="18rem">
        <Amostra titulo="Padrão">
          <Campo rotulo="Regime">
            {(a) => <Select {...a} opcoes={regimes} defaultValue="presumido" />}
          </Campo>
        </Amostra>
        <Amostra titulo="Sem escolha">
          <Campo rotulo="Regime">{(a) => <Select {...a} opcoes={regimes} />}</Campo>
        </Amostra>
        <Amostra titulo="Foco">
          <Campo rotulo="Regime">
            {(a) => <Select {...a} opcoes={regimes} data-simular="foco" />}
          </Campo>
        </Amostra>
        <Amostra titulo="Desabilitado">
          <Campo rotulo="Regime">{(a) => <Select {...a} opcoes={regimes} disabled />}</Campo>
        </Amostra>
        <Amostra titulo="Carregando">
          <Campo rotulo="Regime">{(a) => <Select {...a} opcoes={regimes} carregando />}</Campo>
        </Amostra>
        <Amostra titulo="Erro">
          <Campo rotulo="Regime" erro="Escolha o regime. Ele define o que a Simulação cobre.">
            {(a) => <Select {...a} opcoes={regimes} />}
          </Campo>
        </Amostra>
      </Estados>
    </Secao>
    <Secao titulo="Combobox">
      <Estados colunas="18rem">
        <Amostra titulo="Padrão">
          <Campo rotulo="Empresa atendida">
            {(a) => (
              <Combobox
                {...a}
                opcoes={opcoesEmpresas}
                defaultValue="3"
                buscar="Buscar razão social ou CNPJ"
              />
            )}
          </Campo>
        </Amostra>
        <Amostra titulo="Sem escolha">
          <Campo rotulo="Empresa atendida">
            {(a) => (
              <Combobox {...a} opcoes={opcoesEmpresas} buscar="Buscar razão social ou CNPJ" />
            )}
          </Campo>
        </Amostra>
        <Amostra titulo="Desabilitado">
          <Campo rotulo="Empresa atendida">
            {(a) => <Combobox {...a} opcoes={opcoesEmpresas} disabled />}
          </Campo>
        </Amostra>
        <Amostra titulo="Erro">
          <Campo rotulo="Empresa atendida" erro="Escolha a Empresa atendida da Simulação.">
            {(a) => <Combobox {...a} opcoes={opcoesEmpresas} />}
          </Campo>
        </Amostra>
      </Estados>
    </Secao>
  </Pagina>
);

export const ComboboxAberto = () => (
  <Pagina titulo="Combobox aberto">
    <div className="min-h-96 max-w-sm">
      <Campo rotulo="Empresa atendida">
        {(a) => (
          <Combobox
            {...a}
            abertoInicial
            opcoes={opcoesEmpresas}
            value="3"
            buscar="Buscar razão social ou CNPJ"
          />
        )}
      </Campo>
    </div>
  </Pagina>
);

export const ComboboxVazioECarregando = () => (
  <Pagina titulo="Combobox, vazio e carregando">
    <Nota>Sem opções, a lista diz que não há resultado; carregando, diz o que está esperando.</Nota>
    <div className="grid min-h-80 grid-cols-1 gap-8 md:grid-cols-2">
      <Campo rotulo="Empresa atendida, sem opções">
        {(a) => (
          <Combobox {...a} abertoInicial opcoes={[]} vazio="Nenhuma Empresa atendida encontrada." />
        )}
      </Campo>
      <Campo rotulo="Empresa atendida, carregando">
        {(a) => <Combobox {...a} abertoInicial opcoes={[]} carregando />}
      </Campo>
    </div>
  </Pagina>
);

export const SelectAberto = () => (
  <Pagina titulo="Select aberto">
    <div className="min-h-64 max-w-sm">
      <Campo rotulo="Regime">
        {(a) => <Select {...a} abertoInicial opcoes={regimes} defaultValue="presumido" />}
      </Campo>
    </div>
  </Pagina>
);

const Marcavel = ({
  inicial,
  ...p
}: { inicial: boolean | "indeterminate" } & Parameters<typeof Checkbox>[0]) => {
  const [c, setC] = useState(inicial);
  return (
    <Checkbox {...p} checked={c} onCheckedChange={(v) => setC(v === "indeterminate" ? true : v)} />
  );
};

export const Checkboxes = () => (
  <Pagina titulo="Checkbox">
    <Nota>
      Caixa de 20 px dentro de uma linha de 36 px (alvo mínimo de 24 px). Marcado e indeterminado em
      tinta, com o sinal dentro, sem depender de cor.
    </Nota>
    <Estados colunas="16rem">
      <Amostra titulo="Desmarcado">
        <Marcavel rotulo="Incluir arquivadas" inicial={false} />
      </Amostra>
      <Amostra titulo="Marcado">
        <Marcavel rotulo="Incluir arquivadas" inicial />
      </Amostra>
      <Amostra titulo="Indeterminado">
        <Marcavel rotulo="Selecionar todas" inicial="indeterminate" />
      </Amostra>
      <Amostra titulo="Foco">
        <span data-simular="foco" className="rounded-sm">
          <Marcavel rotulo="Incluir arquivadas" inicial={false} />
        </span>
      </Amostra>
      <Amostra titulo="Desabilitado">
        <Checkbox rotulo="Incluir arquivadas" checked={false} disabled />
      </Amostra>
      <Amostra titulo="Desabilitado e marcado">
        <Checkbox rotulo="Incluir arquivadas" checked disabled />
      </Amostra>
    </Estados>
  </Pagina>
);

export const Formulario = () => {
  const [cnpj, setCnpj] = useState("11.222.333/0001-8");
  const [enviado, setEnviado] = useState(false);
  const p = problemaDoCnpj(cnpj);
  return (
    <Pagina titulo="Formulário, Cadastrar Empresa atendida">
      <Nota>
        Um primário por tela. Com erro, um aviso no alto diz quantos campos precisam de atenção e
        cada campo repete o problema e a saída.
      </Nota>
      <form
        noValidate
        onSubmit={(e) => {
          e.preventDefault();
          setEnviado(true);
        }}
        className="flex max-w-md flex-col gap-4"
      >
        {enviado && p && (
          <Aviso tom="erro" titulo="1 campo precisa de atenção">
            Corrija o CNPJ para cadastrar a Empresa atendida.
          </Aviso>
        )}
        <Campo rotulo="CNPJ" erro={enviado && p ? mensagemDoCnpj(p) : undefined}>
          {(a) => <CampoCnpj {...a} value={cnpj} onChange={setCnpj} />}
        </Campo>
        <Campo rotulo="Razão social">
          {(a) => <CampoTexto {...a} defaultValue="Empresa Exemplo 01 Ltda" />}
        </Campo>
        <Campo rotulo="Regime">
          {(a) => <Select {...a} opcoes={regimes} defaultValue="presumido" />}
        </Campo>
        <Checkbox rotulo="Arquivar ao cadastrar" checked={false} />
        <div className="flex gap-2">
          <Botao variante="primario" type="submit">
            Cadastrar Empresa atendida
          </Botao>
          <Botao>Cancelar</Botao>
        </div>
      </form>
    </Pagina>
  );
};
