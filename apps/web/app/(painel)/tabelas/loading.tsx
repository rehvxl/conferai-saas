import { EstadoRegiao } from "../../../componentes/ui/estado-regiao";

// Carregando de toda a seção Tabelas: o estado é o mesmo componente das outras regiões com dados (7.2).
export default function Carregando() {
  return (
    <div className="flex flex-col gap-4 px-4 py-6 xl:px-8">
      <EstadoRegiao
        tipo="carregando"
        titulo="Carregando as tabelas"
        forma="tabela"
        colunas={3}
        linhas={20}
      />
    </div>
  );
}
