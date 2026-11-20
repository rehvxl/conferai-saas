// Telas do protótipo da área "Acesso". Área nova: arquivo novo em `areas/` e uma linha em `rotas.ts`.
import type { TelaPrototipada } from "./comuns";

export const telasAcesso: TelaPrototipada[] = [
  {
    id: "A1",
    titulo: "Cadastro",
    rota: "/cadastro",
    estados: ["completo"],
    grupo: "Acesso",
  },
  {
    id: "A2",
    titulo: "Termos após o Google",
    rota: "/cadastro/termos",
    estados: ["completo"],
    grupo: "Acesso",
  },
  {
    id: "A3",
    titulo: "Confirmar e-mail",
    rota: "/confirmar-email",
    estados: ["completo"],
    grupo: "Acesso",
  },
  {
    id: "A3v",
    titulo: "Confirmar e-mail, link válido",
    rota: "/confirmar-email?token=valido",
    estados: ["completo"],
    grupo: "Acesso",
  },
  {
    id: "A3i",
    titulo: "Confirmar e-mail, link inválido",
    rota: "/confirmar-email?token=expirado",
    estados: ["completo"],
    grupo: "Acesso",
  },
  {
    id: "A4",
    titulo: "Entrar",
    rota: "/entrar",
    estados: ["completo"],
    grupo: "Acesso",
  },
  {
    id: "A4g",
    titulo: "Entrar, Google sem e-mail verificado",
    rota: "/entrar?error=account_not_linked",
    estados: ["completo"],
    grupo: "Acesso",
  },
  {
    id: "A5",
    titulo: "Recuperar senha",
    rota: "/recuperar-senha",
    estados: ["completo"],
    grupo: "Acesso",
  },
  {
    id: "A6",
    titulo: "Redefinir senha",
    rota: "/redefinir-senha?token=valido",
    estados: ["completo"],
    grupo: "Acesso",
  },
  {
    id: "A6i",
    titulo: "Redefinir senha, link inválido",
    rota: "/redefinir-senha",
    estados: ["completo"],
    grupo: "Acesso",
  },
];
