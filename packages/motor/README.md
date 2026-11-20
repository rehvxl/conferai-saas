# @conferai/motor

Cálculo de CBS/IBS portado da [`calculadora-rtc-regime-regular`](https://github.com/ReceitaFederal/calculadora-rtc-regime-regular) da Receita Federal (MIT) para TypeScript puro (ADR 0001).

- Sem rede, banco, sistema de arquivos ou APIs de Node em `src/` (o `tsconfig.json` do pacote não carrega os tipos do Node). As tabelas entram como parâmetro.
- Valores com `decimal.js` e a política numérica da versão fixada do JAR (ADR 0007): conta exata (só a divisão tem limite, 34 dígitos significativos) e **um único arredondamento HALF_EVEN por número publicado**, que é o que entra na conta seguinte: base a 2 casas, alíquota e alíquota efetiva a 4, valor a 2, e `vIBS` somando os valores já arredondados. Saída com 2 casas (valores) e 2 a 4 casas (alíquotas).

## O que está portado

`calcularCbsIbs(entrada, tabelas)` calcula CBS, IBS estadual e IBS municipal de um item (`CalculoCbsIbsService.calcularCbsIbs` do JAR) para classificações de tratamento "simples": alíquota do tipo Padrão, Uniforme nacional (referência) ou Sem alíquota, com ou sem redução de alíquota ou de base. Alíquotas nominais informadas (obrigatórias de 2027 em diante) ou, antes disso, a alíquota de referência das tabelas.

Fora do escopo (os tickets #5–#8 cuidam do resto): Imposto Seletivo, compra governamental, monofasia, diferimento, ajuste, tributação regular (suspensão), alíquotas fixas e setoriais, memória de cálculo e as validações da operação (NCM/NBS aplicável, CST, componentes da base). Esses casos lançam `CalculoForaDoEscopo`; o motor nunca devolve valor aproximado.

Limitação conhecida: a Alíquota padrão por UF/município (`ALIQUOTA_PADRAO`) vem vazia nas tabelas oficiais e não está portada. A extração do oráculo falha se ela deixar de ser vazia.

## Oráculo: o JAR oficial como teste

A cada mudança, uma bateria de casos gerados das tabelas oficiais passa pelo motor e pelo JAR oficial; qualquer divergência falha o build e mostra o caso (entrada, esperado pelo JAR, obtido pelo motor).

```
oraculo/versao.env       tag e commit fixados do repositório oficial (e o Java que ele exige)
oraculo/construir-jar.sh baixa o commit, gera o banco SQLite com o Flyway e empacota o JAR
oraculo/tabelas.ts       lê o banco e extrai o recorte de tabelas que o motor recebe
oraculo/casos.ts         gera os casos (determinístico, semente fixa)
oraculo/jar.ts           sobe o JAR e pergunta cada caso
oraculo/oraculo.ts       junta tudo e grava .oraculo/{tabelas,casos}.json
test/diferencial.test.ts compara motor × JAR em toda a bateria
```

Fluxo: o banco de tabelas vem dos scripts SQL (`flyway/sql`) do repositório oficial no commit fixado, então tabelas e casos são reproduzíveis. Os casos cobrem cada classificação suportada × datas antes e depois de 2027 × bases e alíquotas nominais variadas (até 4 casas, o limite do JAR), com NCM/NBS aceitos pelos anexos da classificação. O JAR responde a cada caso; um HTTP de erro do JAR é bug do gerador e também falha, mostrando a entrada.

### Rodar localmente

Precisa de Java 25 (o `RTC_JAVA` de `versao.env`, o que o `pom.xml` do repositório oficial exige) **ou** Docker (usa `eclipse-temurin:25-jdk`), Git, Node 22 e pnpm:

```bash
pnpm install
pnpm --filter @conferai/motor oraculo           # constrói o JAR (1ª vez, ~2 min), gera e responde a bateria (~10 s)
pnpm --filter @conferai/motor test:diferencial  # compara motor × JAR
```

Com vários JDKs instalados, aponte o certo: `RTC_JAVA_HOME=/caminho/do/jdk-25 pnpm --filter @conferai/motor oraculo`. `RTC_M2` reaproveita um repositório Maven existente; `ORACULO_PORTA` troca a porta do JAR (18080). Saídas ficam em `.oraculo/` (fora do git).

`pnpm test` roda só os testes unitários e não precisa do JAR. No CI, o job `motor-oraculo` faz os dois passos acima.

### Versão do oráculo

Fixada em `oraculo/versao.env`: tag `1.7.2` (banco V0073, igual à produção da calculadora online em 19/11/2026), Java 25. A 1.7.2 trocou a política numérica (ADR003 do repositório oficial) de "8 casas HALF_EVEN em cada passo" para conta exata com um arredondamento por número publicado; o motor a segue desde o ADR 0007 e a bateria (3.696 casos) bate 100% com o JAR. O Lombok do repositório oficial (1.18.48) compila no Java 25 sem ajuste.

Para acompanhar uma versão nova da Receita, a bateria decide: troque a tag e o commit em `versao.env` (e o `java-version` do job `motor-oraculo`, se o Java mudar), rode `pnpm --filter @conferai/motor oraculo` e `test:diferencial`, e porte o que divergir até ficar 100% idêntico. Se mudar a política numérica ou o JDK, atualize também `CODING_STANDARDS.md` e o ADR (critério completo no ADR 0007).

Verificação de que a bateria pega o arredondamento (feita à mão, não automatizada): trocar HALF_EVEN por HALF_UP em `src/decimal.ts` falha 22 casos; deixar de arredondar a alíquota efetiva falha 143.
