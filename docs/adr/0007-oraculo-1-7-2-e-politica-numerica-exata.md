# Oráculo na versão 1.7.2 da Receita e política numérica de arredondamento único

O oráculo do motor (ADR 0001) passa da tag 1.6.1 (banco V0059, Java 21) para a **1.7.2** (banco V0073, igual à produção da calculadora online em 19/11/2026, Java 25), e o motor adota a política numérica dela (ADR003 do repositório oficial): **conta exata e um único arredondamento por número publicado**, no lugar de "8 casas HALF_EVEN" em cada passo. O produto precisa calcular igual à versão em produção da Receita, e fazer a troca antes de portar o resto do motor (#5 a #8) evita reportar tudo duas vezes.

## A política

Modo único `HALF_EVEN` (ABNT NBR 5891; o empate vai para o par), implementada em `packages/motor/src/decimal.ts`:

1. **Conta exata**: soma, subtração, multiplicação e conversão entre percentual e fração não arredondam. Só a divisão usa 34 dígitos significativos (`CONTEXTO_DIVISAO` do JAR). O avaliador das expressões das tabelas também não arredonda o resultado.
2. **Cada número publicado é arredondado uma vez, na casa do leiaute** (valor com 2 casas, alíquota e percentual com até 4), e **é o número publicado que entra na conta seguinte**:
   - alíquota e alíquota efetiva (`pAliqEfet`): 4 casas em pontos percentuais; a efetiva publicada é a que multiplica a base;
   - base (`vBC`): 2 casas antes de multiplicar;
   - valor calculado e valor devido: 2 casas;
   - `vIBS` do item: soma do IBS estadual e do IBS municipal já publicados.

A diferença só aparece em centavos, quando a alíquota efetiva exata tem mais de 4 casas ou quando a soma de valores não arredondados difere da soma dos arredondados. Exemplo: base 1.000.000,00, CBS de 8,8123% com redução de 60%: `pAliqEfet` 3.5249 e `vCBS` 35249.00 (a política antiga dava 35249.20).

## Critério para acompanhar novas versões da Receita

**A bateria diferencial decide.** O oráculo fica fixado em `oraculo/versao.env` (tag e commit). Para atualizar: trocar o commit, rodar `pnpm --filter @conferai/motor oraculo` (regenera as tabelas e os casos a partir do banco da versão nova) e `test:diferencial`; o que divergir é o que falta portar. Regras:

- A versão nova vira o oráculo quando a bateria fica 100% idêntica ao JAR; só então o PR passa. Nunca se afrouxa a comparação para fazer passar.
- Adotamos a versão publicada mais recente no GitHub da Receita cujo banco acompanhe a produção. Se o GitHub ficar atrás da produção, o oráculo só garante igualdade com a versão publicada, e a defasagem é registrada no PR.
- Mudança de política numérica ou de JDK exige atualizar `CODING_STANDARDS.md` e este ADR (ou um novo) no mesmo PR.
- Comportamento que a bateria não cobre (cálculos ainda não portados) não é adivinhado: o motor lança `CalculoForaDoEscopo`.

## Considered Options

- **Ficar na 1.6.1 até portar tudo**: mais barato agora, mas o motor calcularia centavos diferentes da produção e tudo o que fosse portado depois teria de ser revisto. Rejeitado.
- **Replicar a política antiga por cima da 1.7.2**: impossível, pois a bateria é gerada pelo JAR da versão fixada.

## Consequences

- O oráculo exige **Java 25** (local, no CI e no container `eclipse-temurin:25-jdk`). Com vários JDKs instalados, `RTC_JAVA_HOME` aponta o certo. O Lombok do repositório (1.18.48) compila no Java 25 sem ajuste.
- A regra "Dinheiro e cálculo" do `CODING_STANDARDS.md` passa a descrever a política acima; a de "8 casas" deixa de valer.
- Quem consome o motor recebe o resultado já arredondado; não há "precisão interna" para reaproveitar.
- A bateria passou a ter 3.696 casos (banco V0073) e bate 100% com o JAR 1.7.2. Trocar o modo de arredondamento no motor falha a bateria (HALF_UP: 22 divergências), assim como deixar de arredondar a alíquota efetiva (143).
