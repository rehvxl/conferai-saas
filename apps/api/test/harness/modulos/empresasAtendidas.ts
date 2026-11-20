import { criarCnpjFake } from "../cnpj-fake.ts";
import type { CriarFake } from "../fake.ts";

declare module "../fake.ts" {
  interface FakesDosModulos {
    empresasAtendidas: ReturnType<typeof criarCnpjFake>;
  }
}

const fake: CriarFake<ReturnType<typeof criarCnpjFake>> = () => {
  const cnpj = criarCnpjFake();
  return { portas: { cnpj: cnpj.porta }, expor: cnpj };
};
export default fake;
