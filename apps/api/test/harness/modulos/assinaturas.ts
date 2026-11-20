import type { CriarFake } from "../fake.ts";
import { criarStripeFake, PRECO_PRO, SEGREDO_DO_WEBHOOK } from "../stripe-fake.ts";

declare module "../fake.ts" {
  interface FakesDosModulos {
    assinaturas: ReturnType<typeof criarStripeFake>;
  }
}

const fake: CriarFake<ReturnType<typeof criarStripeFake>> = ({ semStripe = false }) => {
  const stripe = criarStripeFake();
  return semStripe
    ? { expor: stripe }
    : {
        portas: { stripe: stripe.porta },
        dependencias: {
          assinaturas: { precoPro: PRECO_PRO, segredoDoWebhook: SEGREDO_DO_WEBHOOK },
        },
        expor: stripe,
      };
};
export default fake;
