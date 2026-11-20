# @conferai/motor

Cálculo de CBS/IBS portado da [`calculadora-rtc-regime-regular`](https://github.com/ReceitaFederal/calculadora-rtc-regime-regular) da Receita Federal (MIT) para TypeScript puro (ADR 0001).

- Sem rede, banco, sistema de arquivos ou APIs de Node em `src/` (o `tsconfig.json` do pacote não carrega os tipos do Node). As tabelas entram como parâmetro.
- Valores com `decimal.js` e a política numérica da versão fixada do JAR (ADR 0007): conta exata (só a divisão tem limite, 34 dígitos significativos) e **um único arredondamento HALF_EVEN por número publicado**, que é o que entra na conta seguinte: base a 2 casas, alíquota e alíquota efetiva a 4, valor a 2, e `vIBS` somando os valores já arredondados. Saída com 2 casas (valores) e 2 a 4 casas (alíquotas).

## O que está portado

`calcularCbsIbs(entrada, tabelas)` calcula CBS, IBS estadual e IBS municipal de um item. É o núcleo de `CalculoCbsIbsService.calcularCbsIbs` do JAR mais a consolidação da compra governamental de `CalculoTributoService`:

- **Alíquota por tipo**: Padrão e Uniforme nacional (referência), Uniforme setorial e Fixa (por classificação, em `ALIQUOTA_AD_VALOREM`) e Sem alíquota. A alíquota nominal informada (obrigatória de 2027 em diante, proibida antes) vale mais que a da tabela.
- **Fórmulas do tratamento**: alíquota, alíquota efetiva (com redução de alíquota e redutor de compra governamental), base (com redução de base), valor calculado e valor devido, com a política numérica acima; grupo de redução (`gRed`).
- **Compra governamental** (`enteGovernamental`): redutor vigente (`REDUTOR_COMPRA_GOVERNAMENTAL`) na alíquota efetiva e, de 2027 em diante, a redistribuição entre os entes com o percentual de transferência da CBS vigente (`TRANSFERENCIA_CBS_ENTE_GOV`). O resultado traz o detalhe de antes da redistribuição (`compraGovernamental`, o `gTribCompraGov` do JAR).
- Devolve `null` quando a situação tributária não gera grupo de IBS/CBS (isenção, imunidade).

### Fronteira com os outros tickets do motor

O que o #5 cobre é o que vale para qualquer classificação. O que depende do regime de uma classificação fica de fora e lança `CalculoForaDoEscopo`, nunca valor aproximado:

| Fora do núcleo | Ticket | Sinal no código/tabelas |
| --- | --- | --- |
| Diferimento, suspensão (tributação regular), ajuste, monofasia, transferência de crédito | #6 | `expressaoPercentualDiferimento`, `exigeGrupoDesoneracao`, `possuiAjuste`, `possuiMonofasia`, grupos de monofasia |
| Imposto Seletivo e alíquotas combinadas (ad valorem e ad rem) | #7 | tipo "Alíquotas Combinadas"; entrada de IS ausente |
| Validação da operação (NCM/NBS aplicável, CST, componentes da base, alíquotas nominais obrigatórias) e memória de cálculo | #8 | o gerador só produz combinações válidas |

As reduções de alíquota e de base que o #4 já portava continuam funcionando (a bateria as cobre nas classificações simples); o #6 fecha a cobertura de todos os cClassTrib com redução e os regimes.

Limitações conhecidas: a Alíquota padrão por UF/município (`ALIQUOTA_PADRAO`) e a alíquota ad valorem de serviços por NBS (`ALIQUOTA_AD_VALOREM_SERVICO`) vêm vazias nas tabelas oficiais e não estão portadas; a extração do oráculo falha se qualquer uma deixar de ser vazia. O percentual de transferência da CBS só é buscado com ente governamental (o JAR o busca sempre e falha fora de 2026–2033).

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

Fluxo: o banco de tabelas vem dos scripts SQL (`flyway/sql`) do repositório oficial no commit fixado, então tabelas e casos são reproduzíveis. Os casos cobrem cada classificação suportada × datas antes e depois de 2027 × bases e alíquotas nominais variadas (até 4 casas, o limite do JAR), com NCM/NBS aceitos pelos anexos da classificação; mais cada ente governamental × datas de 2026 a 2033 (a transferência da CBS muda de 2029 a 2033); e, para as situações sem grupo de IBS/CBS, a resposta "sem grupo" (`null`). O JAR responde a cada caso; um HTTP de erro do JAR é bug do gerador e também falha, mostrando a entrada.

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

Fixada em `oraculo/versao.env`: tag `1.7.2` (banco V0073, igual à produção da calculadora online em 19/11/2026), Java 25. A 1.7.2 trocou a política numérica (ADR003 do repositório oficial) de "8 casas HALF_EVEN em cada passo" para conta exata com um arredondamento por número publicado; o motor a segue desde o ADR 0007 e a bateria (13.344 casos) bate 100% com o JAR. O Lombok do repositório oficial (1.18.48) compila no Java 25 sem ajuste.

Para acompanhar uma versão nova da Receita, a bateria decide: troque a tag e o commit em `versao.env` (e o `java-version` do job `motor-oraculo`, se o Java mudar), rode `pnpm --filter @conferai/motor oraculo` e `test:diferencial`, e porte o que divergir até ficar 100% idêntico. Se mudar a política numérica ou o JDK, atualize também `CODING_STANDARDS.md` e o ADR (critério completo no ADR 0007).

Verificação de que a bateria pega o arredondamento (feita à mão, não automatizada): trocar HALF_EVEN por HALF_UP em `src/decimal.ts` falha 35 casos; deixar de arredondar a alíquota efetiva falha 426; na compra governamental, trocar Estado e Município como recebedores falha 3.150 e deixar de arredondar a CBS cedida falha 125.
