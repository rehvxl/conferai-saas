import "@fontsource-variable/atkinson-hyperlegible-next/wght.css";
import "@fontsource-variable/jetbrains-mono/wght.css";
import "@fontsource-variable/literata/opsz.css";
import type { Metadata } from "next";
import type { ReactNode } from "react";
import "./globals.css";

export const metadata: Metadata = {
  metadataBase: new URL("https://conferai.com.br"),
  title: { default: "Conferai", template: "%s, Conferai" },
  openGraph: { siteName: "Conferai", locale: "pt_BR", type: "website" },
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="pt-BR">
      <body className="bg-papel text-tinta" data-densidade="confortavel">
        <a href="#conteudo" className="pular">
          Pular para o conteúdo
        </a>
        {children}
      </body>
    </html>
  );
}
