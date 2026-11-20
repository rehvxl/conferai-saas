import type { Metadata } from "next";
import { RecuperarSenha } from "../../../componentes/telas/acesso";

export const metadata: Metadata = { title: "Recuperar senha" };

export default function Recuperar() {
  return <RecuperarSenha />;
}
