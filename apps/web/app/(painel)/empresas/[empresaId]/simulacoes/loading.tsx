import { EstadoRegiao } from "../../../../../componentes/ui/estado-regiao";

// Carregando de toda a seção Simulações (7.2): o mesmo componente das outras regiões com dados.
export default function Carregando() {
  return (
    <div className="flex flex-col gap-4 px-4 py-6 xl:px-8">
      <EstadoRegiao tipo="carregando" titulo="Carregando a Simulação" forma="bloco" linhas={5} />
    </div>
  );
}
