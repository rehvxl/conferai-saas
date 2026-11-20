# @conferai/motor

Cálculo de CBS/IBS portado da [`calculadora-rtc-regime-regular`](https://github.com/ReceitaFederal/calculadora-rtc-regime-regular) da Receita Federal (MIT) para TypeScript puro (ADR 0001).

- Sem rede, banco, sistema de arquivos ou APIs de Node em `src/` (o `tsconfig.json` do pacote não carrega os tipos do Node). As tabelas entram como parâmetro.
- Valores com `decimal.js` e a política numérica da versão fixada do JAR (ADR 0007): conta exata (só a divisão tem limite, 34 dígitos significativos) e **um único arredondamento HALF_EVEN por número publicado**, que é o que entra na conta seguinte: base a 2 casas, alíquota e alíquota efetiva a 4, valor a 2, e `vIBS` somando os valores já arredondados. Saída com 2 casas (valores) e 2 a 4 casas (alíquotas).

## O que está portado

`calcularCbsIbs(entrada, tabelas)` calcula CBS, IBS estadual e IBS municipal de um item. É o núcleo de `CalculoCbsIbsService.calcularCbsIbs` do JAR mais a consolidação da compra governamental de `CalculoTributoService`:

- **Alíquota por tipo**: Padrão e Uniforme nacional (referência), Uniforme setorial e Fixa (por classificação, em `ALIQUOTA_AD_VALOREM`) e Sem alíquota. A alíquota nominal informada (obrigatória de 2027 em diante, proibida antes) vale mais que a da tabela.
- **Fórmulas do tratamento**: alíquota, alíquota efetiva (com redução de alíquota e redutor de compra governamental), base (com redução de base), valor calculado e valor devido, com a política numérica acima; grupo de redução (`gRed`).
- **Compra governamental** (`enteGovernamental`): redutor vigente (`REDUTOR_COMPRA_GOVERNAMENTAL`) na alíquota efetiva e, de 2027 em diante, a redistribuição entre os entes com o percentual de transferência da CBS vigente (`TRANSFERENCIA_CBS_ENTE_GOV`). O resultado traz o detalhe de antes da redistribuição (`compraGovernamental`, o `gTribCompraGov` do JAR).
- **Diferimento** (510001, 515001): `pDif` publicado a 4 casas, `vDif = arred2(tributo exato × pDif)` e devido = calculado − `vDif` (piso em zero); com compra governamental, `vDif` e o devido saem da alíquota redistribuída (o bruto é recalculado dessa alíquota, não tirado do detalhe, que antes de 2027 já traz o diferimento).
- **Suspensão** (550xxx, 200022, 200024): o cClassTrib só diz que há suspensão e a entrada precisa trazer `tributacaoRegular` (`cst` e `cClassTrib`); quem calcula é a classificação regular. O grupo principal sai zerado e o que seria devido vai para `tributacaoRegular` (`gTribRegular`); com ente governamental a redistribuição vai para a regular, o grupo de redução nasce zerado e `compraGovernamental` sai zerado.
- **Imposto Seletivo** (`calcularTributos`, que chama o cálculo acima com o `vIS` já publicado): alíquota ad valorem e ad rem por NCM (prefixo mais longo, com exceção) ou nominais informadas, que prevalecem. As duas são publicadas a 4 casas antes da conta; a ad valorem vira fração e a ad rem fica por unidade. A base (`vBCIS`) sai a 2 casas e o valor é a expressão do tratamento — nas classificações com cálculo, `base × ad valorem + quantidade × ad rem` — arredondada uma vez. Esse `vIS` entra na base de CBS/IBS no lugar do informado (`base − imposto informado + vIS`). Sem ad valorem nem ad rem resolvidos, o grupo não é calculado.
- Devolve `null` quando a situação tributária não gera grupo de IBS/CBS (isenção, imunidade).

### Fronteira com os outros tickets do motor

| Fora do núcleo | Ticket | Situação |
| --- | --- | --- |
| Ajuste (220001–220003, 221002–221004, 800xxx, 810001, 811001–811003, 830001; 20 classificações com recusa conferida na bateria), monofasia (620001–620007) e transferência de crédito | #6 | **Não há o que portar:** o JAR 1.7.2 recusa todo tratamento com `possuiAjuste` (HTTP 422, "ainda não possui tratamento tributário implementado") e `getTransferenciaCredito`/`getAjusteCompetencia` devolvem `null` (TODO no código oficial). O motor recusa igual (`CalculoForaDoEscopo`) e a bateria confere a recusa. Quando a Receita implementar, a bateria acusa e o motor passa a portar. |
| Tipo "Alíquotas Combinadas" no núcleo de CBS/IBS | — | o ramo do JAR 1.7.2 está vazio (`// para fazer`) e nenhuma classificação de CBS/IBS usa o tipo; o motor recusa. O cálculo combinado é o do Imposto Seletivo |
| Validação da operação (NCM/NBS aplicável, CST, componentes da base, alíquotas nominais obrigatórias, tributação regular ausente ou incompatível com suspensão) e memória de cálculo | #8 | o gerador só produz combinações válidas |

As reduções de alíquota e de base valem para todos os cClassTrib: a bateria cobre as 173 classificações com linha em `PERCENTUAL_REDUCAO` (as 59 com redução > 0 e grupo de IBS/CBS têm caso direto com `gRed`; as demais respondem "sem grupo", são suspensão ou recusa).

As alíquotas de IS na tabela oficial (V0073) estão todas nulas: a bateria manda a nominal e por isso não distingue uma busca por NCM errada. O teste unitário cobre prefixo mais longo, exceção, valor nulo que não cai para o prefixo seguinte e nominal que prevalece sobre a tabela. A alíquota ad valorem de IS com mais de 4 casas também só aparece no teste unitário: o JAR recusa a entrada (o leiaute aceita até 4).

Limitações conhecidas: a Alíquota padrão por UF/município (`ALIQUOTA_PADRAO`), a alíquota ad valorem de serviços por NBS (`ALIQUOTA_AD_VALOREM_SERVICO`) e as tabelas de IS de serviço (`ALIQUOTA_AD_REM_SERVICO` e as exceções de serviço) vêm vazias e não estão portadas; a extração do oráculo falha se qualquer uma deixar de ser vazia. O percentual de transferência da CBS só é buscado com ente governamental (o JAR o busca sempre e falha fora de 2026–2033). A validação da operação (NCM obrigatório, CST do IS, quantidade e unidade da ad rem, base de CBS consistente com a do IS) é do #8: o gerador só produz combinações que o JAR aceita.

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

Fluxo: o banco de tabelas vem dos scripts SQL (`flyway/sql`) do repositório oficial no commit fixado, então tabelas e casos são reproduzíveis. Os casos cobrem cada classificação suportada × datas antes e depois de 2027 × bases e alíquotas nominais variadas (até 4 casas, o limite do JAR), com NCM/NBS aceitos pelos anexos da classificação; mais cada ente governamental × datas de 2026 a 2033 (a transferência da CBS muda de 2029 a 2033); para as situações sem grupo de IBS/CBS, a resposta "sem grupo" (`null`); cada suspensão × classificações regulares (rotativas, mais uma Padrão, uma com redução e uma com diferimento), com e sem ente governamental; a recusa do JAR nos tratamentos com ajuste/monofasia; e o Imposto Seletivo (cada classificação de IS × ad valorem, ad rem, as duas e ad valorem zero, com compra governamental, diferimento e suspensão). O JAR responde a cada caso; um HTTP de erro do JAR é bug do gerador e também falha, mostrando a entrada.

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

Fixada em `oraculo/versao.env`: tag `1.7.2` (banco V0073, igual à produção da calculadora online em 19/11/2026), Java 25. A 1.7.2 trocou a política numérica (ADR003 do repositório oficial) de "8 casas HALF_EVEN em cada passo" para conta exata com um arredondamento por número publicado; o motor a segue desde o ADR 0007 e a bateria (22.949 casos) bate 100% com o JAR. O Lombok do repositório oficial (1.18.48) compila no Java 25 sem ajuste.

Para acompanhar uma versão nova da Receita, a bateria decide: troque a tag e o commit em `versao.env` (e o `java-version` do job `motor-oraculo`, se o Java mudar), rode `pnpm --filter @conferai/motor oraculo` e `test:diferencial`, e porte o que divergir até ficar 100% idêntico. Se mudar a política numérica ou o JDK, atualize também `CODING_STANDARDS.md` e o ADR (critério completo no ADR 0007).

Verificação de que a bateria pega os erros (feita à mão, não automatizada). Na bateria de 22.512, antes do Imposto Seletivo: trocar HALF_EVEN por HALF_UP em `src/decimal.ts` falha 35; não arredondar a alíquota efetiva, 426; na compra governamental, trocar Estado e Município falha 3.150 e não arredondar a CBS cedida, 125. No #6: diferimento sem descontar o `vDif` falha 281 e sem recalcular o `vDif` na compra governamental, 168; suspensão com valor devido não zerado falha 2.513, com a alíquota não zerada 7.382, com a regular sem a redução 2.873, com a regular sem arredondar a 4 casas 110, com `gTribCompraGov` não zerado 2.358, com a regular não redistribuída 2.145, com o `gRed` não zerado 2.976, criando `gRed` na suspensão sem ente 372, calculando pela classificação principal 8.742; ajuste que deixa de ser recusado, 80. No Imposto Seletivo, de 22.949: não somar o `vIS` na base de CBS/IBS falha 181; não subtrair o imposto informado, 116; usar a quantidade do item no lugar da quantidade do IS, 120; arredondar o `vIS` com HALF_UP, 2. Não publicar a alíquota ad valorem a 4 casas antes da conta falha 0 casos (as nominais da bateria já têm até 4 casas; o teste unitário com 1,23455% é que pega).

**O que a bateria não discrimina** (a tabela oficial só tem diferimento de 100%, e o motor tem teste unitário para cada um): `vDif` sobre o tributo exato e não o arredondado, `pDif` publicado a 4 casas, o bruto da compra governamental com diferimento antes de 2027 (a bateria devolve sempre devido zero) e a recusa pelas flags de grupo monofásico (os tratamentos monofásicos já são recusados pelo ajuste). Fora do repositório, o diferimento foi conferido com o JAR real com a tabela alterada (quatro rodadas com `pDif` de 33,33%/50%, 45%/12,34%, 99,99%/0,01% e 7%/66,67% nos tratamentos 20 e 21, `vDif = tributoCalculado × percentualDiferimento`): 663 casos, 0 divergências em cada rodada, e foi esse experimento que achou o erro do bruto pré-2027.
