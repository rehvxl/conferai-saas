# Simples Nacional no motor

`calcularSimples`, `listarAtividades`/`buscarAtividade` e `consultarClassificacao` (em `src/simples/`) portam a [`calculadora-rtc-simples-nacional`](https://github.com/ReceitaFederal/calculadora-rtc-simples-nacional) (MIT), tag 1.0.2, com a mesma política numérica do restante do motor (o `ArredondamentoUtils` dela é byte a byte o do regime regular). Tudo recebe as tabelas (`TabelasSimples`) como parâmetro.

**A alíquota efetiva do PGDAS-D não é coberta.** A Receita não calcula a alíquota efetiva do Simples (RBT12, faixa, dedução): ela vem do PGDAS-D, e a calculadora só aplica a que recebe. O motor faz o mesmo: o cálculo usa a linha de alíquotas efetivas que quem chama informa (`aliquotasEfetivas`, em pontos percentuais, como texto) e **todo resultado traz `pgdasD: { aliquotaEfetivaCoberta: false, aviso }`** para a tela exibir. É Simulação, não apuração.

O que está portado, conferido com o JAR do Simples:

- **Cálculo** (`POST .../simples-nacional/nao-assistido` do JAR): validação global da operação (`OperacaoSimplesRecusada`, os erros VSN do JAR, HTTP 422) e por item (`INCONSISTENCIA_ENTRADA`, `NAO_IMPLEMENTADO`, `NAO_CALCULADO` com o motivo); regime de apuração por documento (CRT ou NFS-e); tipo de receita bruta pelo cClassTrib; atividade (`cAtivSN`) e escolha do anexo, do fator r e do par de alíquotas (com ou sem redistribuição do ISS); compra governamental (deslocamento CBS↔IBS pelo fator de transição); IBS e CBS devidos e pendentes/suspensos; totais e memória de cálculo em português.
- **Crítica de NCM e NBS** contra a classificação e o documento, com as mesmas mensagens do JAR.
- **Consulta de atividades** (`GET .../simples-nacional/atividades` e `/{codigo}`): disponibilidade por anexos configurados, documento e classificação, modo do fator r. Entrada inválida é `EntradaRecusada` (HTTP 400); código inexistente devolve `undefined` (o 404 do JAR).
- **Classificação por data** (`consultarClassificacao`): a classificação do grupo da CBS vigente na data com o `tpRBSN`, o efeito dele na receita bruta (linha do vocabulário do documento antes da padrão), se o documento a admite e se o tratamento ainda não foi implementado.

Fora do escopo, de propósito: o endpoint clássico do JAR (alíquotas por item, **obsoleto** na própria Receita); o cálculo **assistido** (lê a Tabela de Alíquotas Efetivas do PGDAS por CNPJ e período, dado que não está no banco público); o catálogo de erros por código (`/erros?codigo=`, o motor devolve código e título) e a versão da aplicação. O motor não tem `type` nas respostas de erro: é a URL da API que o hospeda.

## Oráculo do Simples

```
oraculo/simples/versao.env         tag e commit fixados do repositório do Simples (e o Java que ele exige)
oraculo/simples/construir-jar.sh   baixa o commit e empacota o JAR com o banco do regime regular
oraculo/simples/tabelas.ts         lê o banco e extrai o recorte de tabelas que o motor recebe
oraculo/simples/casos.ts           gera os casos (determinístico, semente fixa): cálculos e consultas
oraculo/simples/jar.ts             sobe o JAR e pergunta cada caso
oraculo/simples/comparar.ts        compara a resposta do JAR com a do motor
oraculo/simples/alteracoes.sql     vigências alteradas para a segunda bateria
oraculo/simples/alterar.ts         copia o banco e aplica as alterações
test/simples/diferencial.test.ts   compara motor × JAR nas duas baterias
```

**De onde vem o banco.** O repositório do Simples não tem a pasta `flyway/` (o `README` do 1.0.2 manda copiar a do regime regular) e o `pom.xml` não declara o plugin do Flyway (o ADR009 dele diz que declara; o Maven resolve `flyway:migrate` pelo parent do Spring Boot). Com a pasta `flyway/` do regime regular copiada, `./mvnw flyway:migrate -Dflyway.configFiles=./flyway/flyway-pro.conf` gera o banco com as tabelas do Simples (V0047 a V0071) e a versão V0073 do regime regular 1.7.2. Conferido: o banco que esse caminho gera é idêntico ao que o oráculo do regime regular já gera do mesmo commit (só muda o instante de instalação em `VERSAO_BASE_DADO`). Por isso `construir-jar.sh` reaproveita o banco do oráculo de CBS/IBS (`.oraculo/rtc/`, construindo-o se faltar) em vez de migrar de novo, e só empacota o JAR do Simples (Java 25, como o regime regular).

Duas baterias, 25.578 casos cada, 100% iguais ao JAR: a primeira sobre o banco oficial; a segunda sobre uma cópia com vigências alteradas (`alteracoes.sql`), porque o banco oficial só tem vigências abertas desde 2027-01-01, sem empate e sem fim, e assim não discrimina a lógica de vigência. O JAR responde sobre o banco alterado e o motor recebe as mesmas tabelas alteradas. Cobertura da primeira: 3.760 itens calculados, 6.369 não calculados (por regime, atividade ausente, desconhecida ou inadmissível no documento), 582 não implementados, 2.890 recusas de NCM/NBS, todos os códigos VSN alcançáveis pelo endpoint, regimes de CRT e de NFS-e, ISS (retenção, não incidência, isenção, sublimite), fator r, compra governamental em todos os degraus de 2027 a 2033, `cAtivSN` com um dígito, formatos inválidos de data, base, Imposto Seletivo e alíquota, e as consultas de atividades com todos os filtros.

Rodar localmente (Java 25 ou Docker, como o do regime regular):

```bash
pnpm --filter @conferai/motor oraculo           # regime regular, depois o Simples (as duas baterias)
pnpm --filter @conferai/motor oraculo:simples   # só o Simples (constrói o que faltar)
pnpm --filter @conferai/motor test:diferencial  # motor × JAR, as três baterias
```

Verificação de que as baterias pegam os erros (feita à mão, não automatizada): 53 mutações no motor do Simples, e o número é o de casos que falham na primeira bateria que a acusa. Valor do tributo com HALF_UP, 6; fator da receita ignorado, 640; União sem somar o IBS na CBS, 37; Distrito Federal tratado como União, 36; Estado com `(1 + f)` no lugar de `(1 − f)`, 40; arredondamento da alíquota do leiaute (NFS-e) removido, 1.486; pendente/suspenso invertido, 2.485; `totalItem` sem o IS, 126; IS compondo a receita, 706; ordem das regras do ISS trocada, 6; impedimento pelo sublimite ignorado, 124; `cAtivSN` de um dígito sem zero, 852; exceção de NCM ignorada, 18; NCM e NBS sem a vigência, 15 e 4; situação sem a vigência na crítica de nomenclatura, 619; tratamento (VSN-027), regime e vínculo atividade × documento sem a vigência, 90, 331 e 332; linha do vocabulário do documento depois da padrão, 454; transição sobreposta, 40; classificação sem o filtro do grupo da CBS, 8.044; ano bissexto sem a regra dos séculos, 10; dia do mês não conferido, 40; mensagem do máximo de itens, 2.375; total sem os itens `NAO_CALCULADO`, 5.483. Só sobrevivem quatro mutantes, abaixo.

**O que a bateria não discrimina**, e como está coberto: a ordenação numérica (e não de texto) dos documentos admissíveis da atividade, porque todos os `tpDoc` do banco têm 2 dígitos (teste unitário com `tpDoc` 9 e 100 em `test/simples/simples.test.ts`, que usa tabelas sintéticas); a recusa por falta de transição de compra governamental vigente (VSN-025) e de efeito do tipo de receita (VSN-026), que o banco oficial não deixa acontecer (testes unitários). Três mutantes são **equivalentes**, ou seja, não mudam nenhuma saída: `vBC` e `vRBSNitem` sem o arredondamento explícito (o formatador de saída arredonda igual e a base tem no máximo 2 casas) e a precedência do regime `SOMENTE_RECEITA` sobre o motivo do item (o motivo do item só é calculado quando o regime calcula). Não alcançáveis por este endpoint: VSN-028 e VSN-029 (assistido) e VSN-046 (modo rígido da nomenclatura, que o Simples não usa).

Limitações conhecidas: o campo `detail` dos erros `FALHA_TECNICA` repete a mensagem da exceção do JAR só nos casos que a bateria alcança (classificação sem situação vigente, resultado não único); o JAR é o oráculo e não a calculadora online (ADR 0001); a linha de alíquotas não é conferida contra o contribuinte (é o aviso do PGDAS-D).

