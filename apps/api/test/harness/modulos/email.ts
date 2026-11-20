import { criarEmailFake } from "../email-fake.ts";
import type { CriarFake } from "../fake.ts";

declare module "../fake.ts" {
  interface FakesDosModulos {
    email: ReturnType<typeof criarEmailFake>;
  }
}

const fake: CriarFake<ReturnType<typeof criarEmailFake>> = () => {
  const email = criarEmailFake();
  return { portas: { email: email.porta }, expor: email };
};
export default fake;
