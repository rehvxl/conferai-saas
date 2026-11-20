import Link from "next/link";
import { Botao } from "../componentes/ui/botao";

// Serve a rota de outra Conta e a inexistente do mesmo jeito: não confirma que o recurso existe
// (arquitetura de informação, 5.1, regra 6).
export default function NaoEncontrado() {
  return (
    <main
      id="conteudo"
      className="mx-auto flex min-h-dvh max-w-prose flex-col items-start justify-center gap-4 p-6"
    >
      <h1 className="texto-titulo-pagina">Não encontrado</h1>
      <p className="texto-corpo text-grafite">
        Esta página não existe ou não está na sua Conta. Confira o endereço ou volte às Empresas
        atendidas.
      </p>
      <Botao variante="primario" asChild>
        <Link href="/empresas">Ir para Empresas atendidas</Link>
      </Botao>
    </main>
  );
}
