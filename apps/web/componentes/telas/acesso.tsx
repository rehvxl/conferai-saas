"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { type FormEvent, type ReactNode, useState } from "react";
import { Aviso } from "../ui/aviso";
import { Botao } from "../ui/botao";
import { Campo, CampoTexto, Checkbox } from "../ui/campo";

const emailValido = (e: string) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(e);
const SENHA_MINIMA = 8;

// Só rota interna volta depois do login (arquitetura de informação, 5.1, regra 6).
const rotaInterna = (p?: string) => (p?.startsWith("/") && !p.startsWith("//") ? p : "/empresas");

const lembrar = (chave: string, valor: string) => {
  try {
    sessionStorage.setItem(chave, valor);
  } catch {
    // Sem sessionStorage: a próxima tela pede o e-mail de novo.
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

// Entrar com o Google: o botão não leva a marca do Google (sem logo de terceiros no protótipo).
const BotaoGoogle = ({ aoClicar, rotulo }: { aoClicar: () => void; rotulo: string }) => (
  <Botao variante="secundario" onClick={aoClicar} className="w-full">
    {rotulo}
  </Botao>
);

const AvisoDoGoogle = () => (
  <Aviso tom="erro" titulo="O Google não verificou este e-mail">
    Por segurança, não ligamos esse login a nenhuma Conta. Entre com e-mail e senha.
  </Aviso>
);

// ---- A1 Cadastro -------------------------------------------------------------------------------

export const FormularioCadastro = ({ simulado }: { simulado: string }) => {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [senha, setSenha] = useState("");
  const [mostrar, setMostrar] = useState(false);
  const [aceite, setAceite] = useState(false);
  const [erros, setErros] = useState<Record<string, string>>({});
  const [enviando, setEnviando] = useState(false);

  const enviar = (e: FormEvent) => {
    e.preventDefault();
    const novos: Record<string, string> = {};
    if (!emailValido(email)) novos.email = "Digite um e-mail válido, como nome@escritorio.com.br.";
    if (senha.length < SENHA_MINIMA)
      novos.senha = `A senha tem menos de ${SENHA_MINIMA} caracteres. Use pelo menos ${SENHA_MINIMA}.`;
    if (!aceite)
      novos.aceite = "Aceite os Termos de uso e a Política de privacidade para criar a Conta.";
    setErros(novos);
    if (Object.keys(novos).length) return;
    setEnviando(true);
    lembrar("conferai:email-cadastro", email);
    router.push("/confirmar-email");
  };

  return (
    <>
      <Titulo descricao="Plano Gratuito, sem cartão: 1 Empresa atendida, 20 Classificações e 20 Simulações por mês.">
        Criar Conta
      </Titulo>
      {simulado === "google-nao-verificado" && <AvisoDoGoogle />}
      <BotaoGoogle
        rotulo="Continuar com o Google"
        aoClicar={() => router.push("/cadastro/termos")}
      />
      <Separador>ou use e-mail e senha</Separador>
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
            rotulo={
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
            }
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

export const AceiteDosTermos = () => {
  const router = useRouter();
  const [aceite, setAceite] = useState(false);
  const [erro, setErro] = useState("");
  return (
    <>
      <Titulo descricao="Falta um passo para usar a Conta criada com o Google.">
        Aceite os termos
      </Titulo>
      <form
        noValidate
        className="flex flex-col gap-4"
        onSubmit={(e) => {
          e.preventDefault();
          if (!aceite)
            return setErro("Aceite os Termos de uso e a Política de privacidade para continuar.");
          router.push("/empresas");
        }}
      >
        <Campo rotulo="E-mail do Google" ajuda="Verificado pelo Google.">
          {(p) => <CampoTexto {...p} readOnly value="contador@exemplo.com.br" />}
        </Campo>
        <div className="flex flex-col gap-1">
          <Checkbox
            checked={aceite}
            onCheckedChange={(v) => {
              setAceite(v === true);
              setErro("");
            }}
            rotulo={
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
            }
          />
          {erro && (
            <p role="alert" className="texto-legenda text-erro-texto">
              {erro}
            </p>
          )}
        </div>
        <div className="flex flex-wrap gap-2">
          <Botao variante="primario" type="submit">
            Aceitar e continuar
          </Botao>
          <Botao asChild variante="secundario">
            <Link href="/entrar">Cancelar</Link>
          </Botao>
        </div>
      </form>
    </>
  );
};

// ---- A3 Confirmar e-mail -----------------------------------------------------------------------

export const ConfirmarEmail = ({ simulado }: { simulado: string }) => {
  const [reenviado, setReenviado] = useState(false);
  if (simulado === "verificado")
    return (
      <>
        <Titulo>E-mail confirmado</Titulo>
        <Aviso tom="sucesso" titulo="Pronto, a Conta está confirmada">
          Entre para começar no Plano Gratuito.
        </Aviso>
        <Botao asChild variante="primario">
          <Link href="/entrar">Entrar</Link>
        </Botao>
      </>
    );
  const invalido = simulado === "link-invalido";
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
      <div className="flex flex-wrap gap-2">
        <Botao variante={invalido ? "primario" : "secundario"} onClick={() => setReenviado(true)}>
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

export const FormularioEntrar = ({ simulado, proximo }: { simulado: string; proximo?: string }) => {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [senha, setSenha] = useState("");
  const [mostrar, setMostrar] = useState(false);
  const [erros, setErros] = useState<Record<string, string>>({});
  const [enviando, setEnviando] = useState(false);
  const destino = rotaInterna(proximo);

  const enviar = (e: FormEvent) => {
    e.preventDefault();
    const novos: Record<string, string> = {};
    if (!emailValido(email)) novos.email = "Digite o e-mail da Conta, como nome@escritorio.com.br.";
    if (!senha) novos.senha = "Digite a senha.";
    setErros(novos);
    if (Object.keys(novos).length) return;
    setEnviando(true);
    router.push(destino);
  };

  return (
    <>
      <Titulo>Entrar</Titulo>
      {simulado === "credenciais" && (
        // A mensagem não revela se o e-mail existe (arquitetura de informação, 13.1).
        <Aviso tom="erro" titulo="E-mail ou senha incorretos">
          Confira os dados ou{" "}
          <Link href="/recuperar-senha" className={link}>
            redefina a senha
          </Link>
          .
        </Aviso>
      )}
      {simulado === "nao-confirmado" && (
        <Aviso tom="aviso" titulo="Confirme seu e-mail para entrar">
          Enviamos um link quando você criou a Conta.{" "}
          <Link href="/confirmar-email" className={link}>
            Reenviar o e-mail de confirmação
          </Link>
          .
        </Aviso>
      )}
      {simulado === "google-nao-verificado" && <AvisoDoGoogle />}
      <BotaoGoogle rotulo="Entrar com o Google" aoClicar={() => router.push(destino)} />
      <Separador>ou use e-mail e senha</Separador>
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
        onSubmit={(e) => {
          e.preventDefault();
          if (!emailValido(email))
            return setErro("Digite um e-mail válido, como nome@escritorio.com.br.");
          setEnviada(true);
        }}
      >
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

export const RedefinirSenha = ({ tokenValido }: { tokenValido: boolean }) => {
  const [senha, setSenha] = useState("");
  const [confirmacao, setConfirmacao] = useState("");
  const [mostrar, setMostrar] = useState(false);
  const [erros, setErros] = useState<Record<string, string>>({});
  const [concluida, setConcluida] = useState(false);
  if (!tokenValido)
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
        onSubmit={(e) => {
          e.preventDefault();
          const novos: Record<string, string> = {};
          if (senha.length < SENHA_MINIMA)
            novos.senha = `A senha tem menos de ${SENHA_MINIMA} caracteres. Use pelo menos ${SENHA_MINIMA}.`;
          if (confirmacao !== senha)
            novos.confirmacao = "As senhas não são iguais. Digite a mesma nos dois campos.";
          setErros(novos);
          if (!Object.keys(novos).length) setConcluida(true);
        }}
      >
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
