import type { CriarFake } from "../fake.ts";

const fake: CriarFake = ({ contarEmpresas }) => ({
  dependencias: { contarEmpresas },
  expor: undefined,
});
export default fake;
