import { useEffect, useState } from "react";
import { Botao } from "../../componentes/ui/botao";
import { DialogoConfirmacaoDestrutiva } from "../../componentes/ui/dialogo-confirmacao";
import {
  type EstadoTarefa,
  ProvedorToasts,
  ToastTarefa,
  ViewportToasts,
} from "../../componentes/ui/toast-tarefa";
import { Nota } from "../amostra";
import { versao } from "../exemplos";
import { Pagina } from "../ui";

export default { title: "Componentes/Diálogo e toast" };

const DialogoDemo = ({
  inicial = false,
  digitar,
  executando,
}: {
  inicial?: boolean;
  digitar?: string;
  executando?: boolean;
}) => {
  const [aberto, setAberto] = useState(inicial);
  return (
    <DialogoConfirmacaoDestrutiva
      aberto={aberto}
      aoMudarAberto={setAberto}
      gatilho={
        <Botao variante="destrutivo">{digitar ? "Excluir Conta" : "Apagar chave de exemplo"}</Botao>
      }
      titulo={digitar ? "Excluir a Conta" : "Apagar a chave de exemplo"}
      descricao={
        digitar
          ? "A Conta e tudo o que está vinculado a ela serão apagados. Isso não tem desfazer."
          : "A chave deixa de funcionar na hora. Isso não tem desfazer."
      }
      consequencias={
        digitar
          ? [
              "Empresas atendidas, Itens, Classificações e Simulações serão apagados.",
              "A Assinatura ativa será cancelada ao fim do período pago.",
            ]
          : undefined
      }
      rotuloConfirmar={digitar ? "Excluir Conta" : "Apagar chave"}
      digitar={digitar}
      executando={executando}
      aoConfirmar={() => setAberto(false)}
    />
  );
};

export const Fechado = () => (
  <Pagina titulo="Confirmação destrutiva, gatilho">
    <Nota>
      Só para o que não tem desfazer. O foco abre em Cancelar, Esc cancela e o foco volta ao botão.
      Excluir Item usa desfazer em vez de diálogo.
    </Nota>
    <div>
      <DialogoDemo />
    </div>
  </Pagina>
);

export const Aberto = () => (
  <Pagina titulo="Confirmação destrutiva, aberta">
    <DialogoDemo inicial />
  </Pagina>
);

export const AbertoComDigitacao = () => (
  <Pagina titulo="Confirmação destrutiva, com digitação (Excluir Conta)">
    <DialogoDemo inicial digitar="EXCLUIR" />
  </Pagina>
);

export const AbertoExecutando = () => (
  <Pagina titulo="Confirmação destrutiva, executando">
    <DialogoDemo inicial executando />
  </Pagina>
);

export const ToastsDeTarefa = () => {
  const estados: EstadoTarefa[] = [
    { tipo: "andamento", feitos: 47, total: 312 },
    { tipo: "concluida", total: 312 },
    { tipo: "falhas", total: 312, falharam: 3 },
  ];
  const titulos = [
    "Classificando todos os Itens",
    "Classificação concluída",
    "Classificação concluída com falhas",
  ];
  return (
    <Pagina titulo="Toast de tarefa em segundo plano">
      <Nota>
        Diz o que está fazendo e a Versão das tabelas usada, mostra a contagem e deixa sair da tela.
        Ao concluir, resultado e, se houver falhas, repetir só o que falhou.
      </Nota>
      <ProvedorToasts>
        {estados.map((e, i) => (
          <ToastTarefa
            key={e.tipo}
            titulo={titulos[i] as string}
            versaoId={versao.id}
            estado={e}
            aberto
            aoMudarAberto={() => {}}
            aoCancelar={() => {}}
            aoRepetir={() => {}}
          />
        ))}
        <ToastTarefa
          titulo="Auditoria 0005 concluída"
          versaoId="T-0043"
          unidade="documentos"
          estado={{ tipo: "concluida", total: 60 }}
          aberto
          aoMudarAberto={() => {}}
        />
        <ViewportToasts className="static w-96" />
      </ProvedorToasts>
    </Pagina>
  );
};

export const TarefaSimulada = () => {
  const [iniciada, setIniciada] = useState(false);
  const [feitos, setFeitos] = useState(0);
  const total = 20;
  useEffect(() => {
    if (!iniciada || feitos >= total) return;
    const t = setTimeout(() => setFeitos((f) => f + 1), 400);
    return () => clearTimeout(t);
  }, [iniciada, feitos]);
  return (
    <Pagina titulo="Toast de tarefa, simulada">
      <Nota>
        Inicie a tarefa e continue usando a tela. Em andamento o toast não some sozinho; concluído,
        some em alguns segundos.
      </Nota>
      <div>
        <Botao
          variante="primario"
          disabled={iniciada && feitos < total}
          onClick={() => {
            setFeitos(0);
            setIniciada(true);
          }}
        >
          Classificar todos os Itens
        </Botao>
      </div>
      <ProvedorToasts>
        <ToastTarefa
          titulo={feitos < total ? "Classificando todos os Itens" : "Classificação concluída"}
          versaoId={versao.id}
          estado={
            feitos < total ? { tipo: "andamento", feitos, total } : { tipo: "concluida", total }
          }
          aberto={iniciada}
          aoMudarAberto={setIniciada}
          aoCancelar={() => setIniciada(false)}
        />
        <ViewportToasts />
      </ProvedorToasts>
    </Pagina>
  );
};
