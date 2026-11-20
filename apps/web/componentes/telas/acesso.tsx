"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { type FormEvent, type ReactNode, useEffect, useRef, useState } from "react";
import {
  aceitarTermos,
  cadastrar,
  confirmarEmail,
  ErroDaApi,
  entrar,
  esqueciASenha,
  iniciarGoogle,
  redefinirSenha,
  reenviarConfirmacao,
  sair,
} from "../../dominio/contas";
import { rotaInterna } from "../../dominio/rota-interna";
import { Aviso } from "../ui/aviso";
import { Botao } from "../ui/botao";
import { Campo, CampoTexto, Checkbox } from "../ui/campo";

const emailValido = (e: string) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(e);
const SENHA_MINIMA = 8;
const CHAVE_EMAIL = "conferai:email-cadastro";

const lembrar = (valor: string) => {
  try {
    sessionStorage.setItem(CHAVE_EMAIL, valor);
  } catch {
    // Sem sessionStorage: a próxima tela pede o e-mail de novo.
  }
};
const lembrado = () => {
  try {
    return sessionStorage.getItem(CHAVE_EMAIL) ?? "";
  } catch {
    return "";
  }
};

const Titulo = ({ children, descricao }: { children: ReactNode; descricao?: ReactNode }) => (
  <div className="flex flex-col gap-2">
    <h1 className="texto-titulo-pagina text-balance">{children}</h1>
    {descricao && <p className="texto-corpo text-grafite">{descricao}</p>}
  </div>
);

const Separador = ({ children }: { children: ReactNode }) => (
  <p className="texto-legenda flex items-center gap-3 text-grafite before:h-px before:flex-1 before:bg-divisor after:h-px after:flex-1 after:bg-divisor">
    {children}
  </p>
);

const link = "text-nota underline underline-offset-2 rounded-sm";

// Falha que a tela não sabe localizar num campo (rede, servidor): aviso no topo do formulário.
const AvisoDeFalha = () => (
  <Aviso tom="erro" titulo="Não foi possível concluir agora">
    O servidor não respondeu como esperado. Nada foi alterado; tente de novo em instantes.
  </Aviso>
);

const CampoSenha = ({
  rotulo,
  valor,
  aoMudar,
  erro,
  ajuda,
  novo,
  mostrar,
}: {
  rotulo: string;
  valor: string;
  aoMudar: (v: string) => void;
  erro?: string;
  ajuda?: ReactNode;
  novo?: boolean;
  mostrar: boolean;
}) => (
  <Campo rotulo={rotulo} erro={erro} ajuda={ajuda}>
    {(p) => (
      <CampoTexto
        {...p}
        type={mostrar ? "text" : "password"}
        autoComplete={novo ? "new-password" : "current-password"}
        value={valor}
        onChange={(e) => aoMudar(e.target.value)}
      />
    )}
  </Campo>
);

// Entrar com o Google: o botão não leva a marca do Google (sem logo de terceiros no protótipo). Só existe
// quando a API tem as credenciais do Google (`GOOGLE_CLIENT_ID`/`GOOGLE_CLIENT_SECRET`).
const BotaoGoogle = ({
  rotulo,
  proximo,
  simulado,
}: {
  rotulo: string;
  proximo?: string;
  // Modo de desenvolvimento: o botão leva a uma tela de consentimento local, não ao Google.
  simulado?: boolean;
}) => {
  const [indo, setIndo] = useState(false);
  const [falhou, setFalhou] = useState(false);
  return (
    <>
      {falhou && <AvisoDeFalha />}
      <Botao
        variante="secundario"
        carregando={indo}
        className="w-full"
        onClick={async () => {
          setIndo(true);
          setFalhou(false);
          try {
            window.location.assign((await iniciarGoogle(proximo)).url);
          } catch {
            setIndo(false);
            setFalhou(true);
          }
        }}
      >
        {rotulo}
      </Botao>
      {simulado && (
        <p className="texto-legenda text-grafite">
          Google simulado: o botão abre uma tela local de desenvolvimento, sem credenciais reais.
        </p>
      )}
    </>
  );
};

// O Better Auth devolve a Entrar com `?error=<código>` quando o login com o Google não se completa.
const AvisoDoGoogle = ({ erro }: { erro: string }) => {
  if (erro === "access_denied")
    return (
      <Aviso tom="info" titulo="Você cancelou a entrada com o Google">
        Tente de novo ou entre com e-mail e senha.
      </Aviso>
    );
  if (["account_not_linked", "unable_to_create_user", "email_not_verified"].includes(erro))
    return (
      <Aviso tom="erro" titulo="Não ligamos o login do Google a nenhuma Conta">
        O Google não verificou este e-mail, ou a Conta com ele ainda não foi confirmada. Por
        segurança, não ligamos esse login a nenhuma Conta. Entre com e-mail e senha.
      </Aviso>
    );
  return (
    <Aviso tom="erro" titulo="Não foi possível entrar com o Google">
      Tente de novo ou entre com e-mail e senha.
    </Aviso>
  );
};

// Aceite dos termos: o texto com os dois links, igual em A1 e A2.
const RotuloDoAceite = (
  <>
    Li e aceito os{" "}
    <Link href="/termos" className={link}>
      Termos de uso
    </Link>{" "}
    e a{" "}
    <Link href="/privacidade" className={link}>
      Política de privacidade
    </Link>
    .
  </>
);

// ---- A1 Cadastro -------------------------------------------------------------------------------

export const FormularioCadastro = ({
  google,
  googleSimulado,
}: {
  google: boolean;
  googleSimulado?: boolean;
}) => {
  const router = useRouter();
  const [nome, setNome] = useState("");
  const [email, setEmail] = useState("");
  const [senha, setSenha] = useState("");
  const [mostrar, setMostrar] = useState(false);
  const [aceite, setAceite] = useState(false);
  const [erros, setErros] = useState<Record<string, string>>({});
  const [falhou, setFalhou] = useState(false);
  const [enviando, setEnviando] = useState(false);

  const enviar = async (e: FormEvent) => {
    e.preventDefault();
    const novos: Record<string, string> = {};
    if (!nome.trim()) novos.nome = "Digite o seu nome.";
    if (!emailValido(email)) novos.email = "Digite um e-mail válido, como nome@escritorio.com.br.";
    if (senha.length < SENHA_MINIMA)
      novos.senha = `A senha tem menos de ${SENHA_MINIMA} caracteres. Use pelo menos ${SENHA_MINIMA}.`;
    if (!aceite)
      novos.aceite = "Aceite os Termos de uso e a Política de privacidade para criar a Conta.";
    setErros(novos);
    setFalhou(false);
    if (Object.keys(novos).length) return;
    setEnviando(true);
    try {
      await cadastrar({ nome, email, senha, aceiteTermos: true });
      lembrar(email);
      router.push("/confirmar-email");
    } catch (erro) {
      setEnviando(false);
      // Erro de validação do servidor vai ao campo certo; o resto é falha geral.
      const doServidor: Record<string, string> = {};
      if (erro instanceof ErroDaApi)
        for (const [campo, chave] of [
          ["nome", "nome"],
          ["email", "email"],
          ["senha", "senha"],
          ["aceiteTermos", "aceite"],
        ] as const) {
          const mensagem = erro.campo(campo);
          if (mensagem) doServidor[chave] = mensagem;
        }
      setErros(doServidor);
      setFalhou(Object.keys(doServidor).length === 0);
    }
  };

  return (
    <>
      <Titulo descricao="Plano Gratuito, sem cartão: 1 Empresa atendida, 20 Classificações e 20 Simulações por mês.">
        Criar Conta
      </Titulo>
      {google && (
        <>
          <BotaoGoogle rotulo="Continuar com o Google" simulado={googleSimulado} />
          <Separador>ou use e-mail e senha</Separador>
        </>
      )}
      <form noValidate onSubmit={enviar} className="flex flex-col gap-4">
        {falhou && <AvisoDeFalha />}
        <Campo rotulo="Nome" erro={erros.nome}>
          {(p) => (
            <CampoTexto
              {...p}
              autoComplete="name"
              value={nome}
              onChange={(e) => setNome(e.target.value)}
            />
          )}
        </Campo>
        <Campo rotulo="E-mail" erro={erros.email}>
          {(p) => (
            <CampoTexto
              {...p}
              type="email"
              autoComplete="email"
              inputMode="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
            />
          )}
        </Campo>
        <CampoSenha
          novo
          rotulo="Senha"
          valor={senha}
          aoMudar={setSenha}
          mostrar={mostrar}
          erro={erros.senha}
          ajuda={`Pelo menos ${SENHA_MINIMA} caracteres.`}
        />
        <Checkbox
          rotulo="Mostrar senha"
          checked={mostrar}
          onCheckedChange={(v) => setMostrar(v === true)}
        />
        <div className="flex flex-col gap-1">
          <Checkbox
            checked={aceite}
            onCheckedChange={(v) => setAceite(v === true)}
            aria-describedby="aceite-ajuda"
            rotulo={RotuloDoAceite}
          />
          <p id="aceite-ajuda" className="texto-legenda text-grafite">
            A data do aceite fica registrada na sua Conta.
          </p>
          {erros.aceite && (
            <p role="alert" className="texto-legenda text-erro-texto">
              {erros.aceite}
            </p>
          )}
        </div>
        <Botao variante="primario" type="submit" carregando={enviando}>
          Criar Conta
        </Botao>
      </form>
      <p className="texto-corpo">
        Já tem Conta?{" "}
        <Link href="/entrar" className={link}>
          Entrar
        </Link>
      </p>
    </>
  );
};

// ---- A2 Termos após o Google -------------------------------------------------------------------

export const AceiteDosTermos = ({ email, proximo }: { email: string; proximo?: string }) => {
  const router = useRouter();
  const [aceite, setAceite] = useState(false);
  const [erro, setErro] = useState("");
  const [enviando, setEnviando] = useState(false);
  const [falhou, setFalhou] = useState(false);
  return (
    <>
      <Titulo descricao="Falta um passo para usar a Conta: aceitar a versão vigente dos termos.">
        Aceite os termos
      </Titulo>
      <form
        noValidate
        className="flex flex-col gap-4"
        onSubmit={async (e) => {
          e.preventDefault();
          if (!aceite)
            return setErro("Aceite os Termos de uso e a Política de privacidade para continuar.");
          setEnviando(true);
          setFalhou(false);
          try {
            await aceitarTermos();
            router.push(rotaInterna(proximo));
          } catch {
            setEnviando(false);
            setFalhou(true);
          }
        }}
      >
        {falhou && <AvisoDeFalha />}
        <Campo rotulo="E-mail do Google" ajuda="Verificado pelo Google.">
          {(p) => <CampoTexto {...p} readOnly value={email} />}
        </Campo>
        <div className="flex flex-col gap-1">
          <Checkbox
            checked={aceite}
            onCheckedChange={(v) => {
              setAceite(v === true);
              setErro("");
            }}
            rotulo={RotuloDoAceite}
          />
          {erro && (
            <p role="alert" className="texto-legenda text-erro-texto">
              {erro}
            </p>
          )}
        </div>
        <div className="flex flex-wrap gap-2">
          <Botao variante="primario" type="submit" carregando={enviando}>
            Aceitar e continuar
          </Botao>
          {/* Sem aceite não há Conta em uso: cancelar encerra a sessão aberta pelo Google. */}
          <Botao
            variante="secundario"
            onClick={async () => {
              await sair().catch(() => undefined);
              router.push("/entrar");
            }}
          >
            Cancelar
          </Botao>
        </div>
      </form>
    </>
  );
};

// ---- A3 Confirmar e-mail -----------------------------------------------------------------------

type FaseDaConfirmacao = "aguardando" | "verificando" | "verificado" | "invalido";

export const ConfirmarEmail = ({ token }: { token?: string }) => {
  const [fase, setFase] = useState<FaseDaConfirmacao>(token ? "verificando" : "aguardando");
  const [reenviado, setReenviado] = useState(false);
  const [falhou, setFalhou] = useState(false);
  // E-mail do cadastro, guardado só na aba. Sem ele (outro aparelho, aba nova) a tela o pergunta.
  const [lembradoNaAba, setLembradoNaAba] = useState<string | undefined>();
  const [digitado, setDigitado] = useState("");
  const [erroDoEmail, setErroDoEmail] = useState("");
  const usado = useRef(false);

  // O token vale uma vez só: o ref impede que o modo estrito do React o consuma duas vezes.
  useEffect(() => {
    if (!token || usado.current) return;
    usado.current = true;
    confirmarEmail(token).then(
      () => setFase("verificado"),
      () => setFase("invalido"),
    );
  }, [token]);
  useEffect(() => setLembradoNaAba(lembrado()), []);

  const reenviar = async () => {
    const email = lembradoNaAba || digitado;
    if (!emailValido(email)) return setErroDoEmail("Digite o e-mail usado no cadastro.");
    setErroDoEmail("");
    setFalhou(false);
    try {
      await reenviarConfirmacao(email);
      setReenviado(true);
    } catch {
      setFalhou(true);
    }
  };

  if (fase === "verificando")
    return (
      <>
        <Titulo>Confirmando seu e-mail</Titulo>
        <p role="status" className="texto-corpo text-grafite">
          Só um instante.
        </p>
      </>
    );
  if (fase === "verificado")
    return (
      <>
        <Titulo>E-mail confirmado</Titulo>
        <Aviso tom="sucesso" titulo="Pronto, a Conta está confirmada">
          Você já entrou. Comece no Plano Gratuito.
        </Aviso>
        <Botao asChild variante="primario">
          <Link href="/empresas">Abrir o painel</Link>
        </Botao>
      </>
    );
  const invalido = fase === "invalido";
  return (
    <>
      <Titulo
        descricao={
          invalido
            ? undefined
            : "Enviamos um link para o e-mail informado no cadastro. Abra o link para confirmar a Conta."
        }
      >
        {invalido ? "Este link não vale mais" : "Confirme seu e-mail"}
      </Titulo>
      {invalido && (
        <Aviso tom="erro" titulo="O link expirou ou já foi usado">
          Peça um novo e-mail de confirmação abaixo.
        </Aviso>
      )}
      {reenviado && (
        <Aviso tom="sucesso" titulo="Enviamos outro e-mail">
          Confira também a caixa de spam. O link anterior deixa de valer.
        </Aviso>
      )}
      {falhou && <AvisoDeFalha />}
      {lembradoNaAba === "" && (
        <Campo rotulo="E-mail" erro={erroDoEmail}>
          {(p) => (
            <CampoTexto
              {...p}
              type="email"
              autoComplete="email"
              inputMode="email"
              value={digitado}
              onChange={(e) => setDigitado(e.target.value)}
            />
          )}
        </Campo>
      )}
      <div className="flex flex-wrap gap-2">
        <Botao variante={invalido ? "primario" : "secundario"} onClick={reenviar}>
          Reenviar e-mail de confirmação
        </Botao>
        <Botao asChild variante="fantasma">
          <Link href="/entrar">Voltar para Entrar</Link>
        </Botao>
      </div>
      <p className="texto-legenda text-grafite">Sem a confirmação, a Conta não acessa o painel.</p>
    </>
  );
};

// ---- A4 Entrar ---------------------------------------------------------------------------------

export const FormularioEntrar = ({
  google,
  googleSimulado,
  erroDoGoogle,
  proximo,
}: {
  google: boolean;
  googleSimulado?: boolean;
  // Código `?error=` do retorno do Google, quando a tentativa não se completou.
  erroDoGoogle?: string;
  proximo?: string;
}) => {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [senha, setSenha] = useState("");
  const [mostrar, setMostrar] = useState(false);
  const [erros, setErros] = useState<Record<string, string>>({});
  const [resultado, setResultado] = useState<"credenciais" | "nao-confirmado" | "falha">();
  const [enviando, setEnviando] = useState(false);
  const destino = rotaInterna(proximo);

  const enviar = async (e: FormEvent) => {
    e.preventDefault();
    const novos: Record<string, string> = {};
    if (!emailValido(email)) novos.email = "Digite o e-mail da Conta, como nome@escritorio.com.br.";
    if (!senha) novos.senha = "Digite a senha.";
    setErros(novos);
    setResultado(undefined);
    if (Object.keys(novos).length) return;
    setEnviando(true);
    try {
      await entrar(email, senha);
      router.push(destino);
      router.refresh();
    } catch (erro) {
      setEnviando(false);
      if (erro instanceof ErroDaApi && erro.codigo === "credenciais_invalidas")
        return setResultado("credenciais");
      if (erro instanceof ErroDaApi && erro.codigo === "email_nao_confirmado") {
        lembrar(email);
        return setResultado("nao-confirmado");
      }
      setResultado("falha");
    }
  };

  return (
    <>
      <Titulo>Entrar</Titulo>
      {resultado === "credenciais" && (
        // A mensagem não revela se o e-mail existe (arquitetura de informação, 13.1).
        <Aviso tom="erro" titulo="E-mail ou senha incorretos">
          Confira os dados ou{" "}
          <Link href="/recuperar-senha" className={link}>
            redefina a senha
          </Link>
          .
        </Aviso>
      )}
      {resultado === "nao-confirmado" && (
        <Aviso tom="aviso" titulo="Confirme seu e-mail para entrar">
          Enviamos um link quando você criou a Conta. Mandamos outro agora.{" "}
          <Link href="/confirmar-email" className={link}>
            Reenviar o e-mail de confirmação
          </Link>
          .
        </Aviso>
      )}
      {resultado === "falha" && <AvisoDeFalha />}
      {erroDoGoogle && <AvisoDoGoogle erro={erroDoGoogle} />}
      {google && (
        <>
          <BotaoGoogle
            rotulo="Entrar com o Google"
            proximo={proximo && destino}
            simulado={googleSimulado}
          />
          <Separador>ou use e-mail e senha</Separador>
        </>
      )}
      <form noValidate onSubmit={enviar} className="flex flex-col gap-4">
        <Campo rotulo="E-mail" erro={erros.email}>
          {(p) => (
            <CampoTexto
              {...p}
              type="email"
              autoComplete="email"
              inputMode="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
            />
          )}
        </Campo>
        <CampoSenha
          rotulo="Senha"
          valor={senha}
          aoMudar={setSenha}
          mostrar={mostrar}
          erro={erros.senha}
        />
        <Checkbox
          rotulo="Mostrar senha"
          checked={mostrar}
          onCheckedChange={(v) => setMostrar(v === true)}
        />
        <Botao variante="primario" type="submit" carregando={enviando}>
          Entrar
        </Botao>
      </form>
      <p className="texto-corpo flex flex-col gap-1">
        <Link href="/recuperar-senha" className={link}>
          Esqueci a senha
        </Link>
        <span>
          Ainda não tem Conta?{" "}
          <Link href="/cadastro" className={link}>
            Criar Conta
          </Link>
        </span>
      </p>
    </>
  );
};

// ---- A5 Recuperar senha ------------------------------------------------------------------------

export const RecuperarSenha = () => {
  const [email, setEmail] = useState("");
  const [erro, setErro] = useState("");
  const [falhou, setFalhou] = useState(false);
  const [enviada, setEnviada] = useState(false);
  if (enviada)
    return (
      <>
        <Titulo>Confira seu e-mail</Titulo>
        {/* Sempre a mesma resposta, exista ou não a Conta (13.1). */}
        <Aviso tom="info" titulo="Se houver uma Conta com este e-mail, enviamos o link">
          O link vale por pouco tempo e só pode ser usado uma vez.
        </Aviso>
        <Botao asChild variante="secundario">
          <Link href="/entrar">Voltar para Entrar</Link>
        </Botao>
      </>
    );
  return (
    <>
      <Titulo descricao="Digite o e-mail da Conta. Enviaremos um link para criar uma senha nova.">
        Recuperar senha
      </Titulo>
      <form
        noValidate
        className="flex flex-col gap-4"
        onSubmit={async (e) => {
          e.preventDefault();
          setFalhou(false);
          if (!emailValido(email))
            return setErro("Digite um e-mail válido, como nome@escritorio.com.br.");
          setErro("");
          try {
            await esqueciASenha(email);
            setEnviada(true);
          } catch (falha) {
            const doServidor = falha instanceof ErroDaApi ? falha.campo("email") : undefined;
            if (doServidor) setErro(doServidor);
            else setFalhou(true);
          }
        }}
      >
        {falhou && <AvisoDeFalha />}
        <Campo rotulo="E-mail" erro={erro}>
          {(p) => (
            <CampoTexto
              {...p}
              type="email"
              autoComplete="email"
              inputMode="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
            />
          )}
        </Campo>
        <Botao variante="primario" type="submit">
          Enviar link
        </Botao>
      </form>
      <Link href="/entrar" className={`${link} texto-corpo`}>
        Voltar para Entrar
      </Link>
    </>
  );
};

// ---- A6 Redefinir senha ------------------------------------------------------------------------

export const RedefinirSenha = ({ token }: { token?: string }) => {
  const [senha, setSenha] = useState("");
  const [confirmacao, setConfirmacao] = useState("");
  const [mostrar, setMostrar] = useState(false);
  const [erros, setErros] = useState<Record<string, string>>({});
  const [concluida, setConcluida] = useState(false);
  const [expirou, setExpirou] = useState(false);
  const [falhou, setFalhou] = useState(false);
  if (!token || expirou)
    return (
      <>
        <Titulo>Este link não vale mais</Titulo>
        <Aviso tom="erro" titulo="O link expirou ou já foi usado">
          Peça um link novo para criar a senha.
        </Aviso>
        <Botao asChild variante="primario">
          <Link href="/recuperar-senha">Pedir novo link</Link>
        </Botao>
      </>
    );
  if (concluida)
    return (
      <>
        <Titulo>Senha alterada</Titulo>
        <Aviso tom="sucesso" titulo="Pronto, a senha nova já vale">
          Por segurança, saímos da Conta nos outros dispositivos.
        </Aviso>
        <Botao asChild variante="primario">
          <Link href="/entrar">Entrar</Link>
        </Botao>
      </>
    );
  return (
    <>
      <Titulo>Criar senha nova</Titulo>
      <form
        noValidate
        className="flex flex-col gap-4"
        onSubmit={async (e) => {
          e.preventDefault();
          const novos: Record<string, string> = {};
          if (senha.length < SENHA_MINIMA)
            novos.senha = `A senha tem menos de ${SENHA_MINIMA} caracteres. Use pelo menos ${SENHA_MINIMA}.`;
          if (confirmacao !== senha)
            novos.confirmacao = "As senhas não são iguais. Digite a mesma nos dois campos.";
          setErros(novos);
          setFalhou(false);
          if (Object.keys(novos).length) return;
          try {
            await redefinirSenha(token, senha);
            setConcluida(true);
          } catch (falha) {
            if (falha instanceof ErroDaApi && falha.codigo === "token_invalido")
              return setExpirou(true);
            const doServidor = falha instanceof ErroDaApi ? falha.campo("novaSenha") : undefined;
            if (doServidor) setErros({ senha: doServidor });
            else setFalhou(true);
          }
        }}
      >
        {falhou && <AvisoDeFalha />}
        <CampoSenha
          novo
          rotulo="Senha nova"
          valor={senha}
          aoMudar={setSenha}
          mostrar={mostrar}
          erro={erros.senha}
          ajuda={`Pelo menos ${SENHA_MINIMA} caracteres.`}
        />
        <CampoSenha
          novo
          rotulo="Repita a senha nova"
          valor={confirmacao}
          aoMudar={setConfirmacao}
          mostrar={mostrar}
          erro={erros.confirmacao}
        />
        <Checkbox
          rotulo="Mostrar senhas"
          checked={mostrar}
          onCheckedChange={(v) => setMostrar(v === true)}
        />
        <Botao variante="primario" type="submit">
          Salvar senha nova
        </Botao>
      </form>
    </>
  );
};
