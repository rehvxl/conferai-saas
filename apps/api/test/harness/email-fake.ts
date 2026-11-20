import type { MensagemDeEmail, Portas } from "../../src/portas.ts";

// Fake da porta de e-mail: guarda o que seria enviado para o teste inspecionar.
export const criarEmailFake = () => {
  const enviados: MensagemDeEmail[] = [];
  const porta: Portas["email"] = {
    enviar: async (mensagem) => {
      enviados.push(mensagem);
    },
  };
  return { porta, enviados };
};

// O link do e-mail termina em `?token=...`; é o que a web repassa à API.
export const tokenDoEmail = (mensagem: MensagemDeEmail) => {
  const token = /[?&]token=([^\s&]+)/.exec(mensagem.texto)?.[1];
  if (!token) throw new Error("e-mail sem token");
  return token;
};
