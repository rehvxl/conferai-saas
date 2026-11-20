# Simples Nacional: recorte do port, aviso do PGDAS-D e oráculo próprio

O motor passa a calcular CBS e IBS do Simples Nacional, portando a `calculadora-rtc-simples-nacional` (MIT) da Receita, tag 1.0.2 (Java 25, Spring Boot 4.1.2), pelo mesmo caminho do ADR 0001: TypeScript puro, política numérica do ADR 0007 e o JAR oficial como oráculo no CI. Este ADR registra o que ficou dentro, o que ficou fora e por quê.

## Decisões

1. **Portamos o cálculo não assistido, a consulta de atividades e a consulta de classificação por data.** O não assistido recebe a linha de alíquotas efetivas na entrada e é o que o produto tem como dado. O **clássico** (alíquotas por item) é obsoleto na própria Receita e o **assistido** lê a Tabela de Alíquotas Efetivas do PGDAS por CNPJ e período, que não está no banco público: não há o que portar nem o que conferir. Quando a Receita liberar a consulta autenticada (Release 16 do roadmap dela), é outro ticket.
2. **A alíquota efetiva do PGDAS-D não é coberta, e o resultado diz isso.** A Receita não calcula a alíquota efetiva (RBT12, faixa, dedução); o motor também não. Todo `ResultadoSimples` traz `pgdasD: { aliquotaEfetivaCoberta: false, aviso }` e a tela tem de exibi-lo. É Simulação (GLOSSARY), nunca apuração. O motor não confere a linha informada contra o contribuinte.
3. **O oráculo do Simples tem versão própria** (`oraculo/simples/versao.env`), independente da do regime regular, porque os repositórios são lançados à parte (o Simples é 1.0.2 de 18/11/2026; o regime regular, 1.7.2 de 19/11/2026). As tabelas que o motor recebe (`TabelasSimples`) vêm do banco do regime regular, no commit fixado em `oraculo/versao.env`.
4. **O banco do oráculo é o do regime regular.** O repositório do Simples não tem `flyway/` e o `pom.xml` não declara o plugin do Flyway (o ADR009 dele diz o contrário); o `README` do 1.0.2 manda copiar a pasta do regime regular, e `./mvnw flyway:migrate` então funciona porque o Maven resolve o plugin pelo parent do Spring Boot. O banco assim gerado é idêntico ao do oráculo de CBS/IBS (só muda o instante de instalação). `construir-jar.sh` reaproveita esse banco em vez de migrar duas vezes.
5. **Duas baterias contra o JAR.** A oficial, sobre o banco como a Receita publica, e uma **alterada** (`alteracoes.sql`), porque o banco oficial só tem vigências abertas desde 2027-01-01, sem empate e sem fim, e a lógica de vigência do motor ficaria sem prova. O JAR responde sobre o banco alterado e o motor recebe as mesmas tabelas; as duas têm de ficar 100% idênticas.
6. **Erros iguais aos do JAR, sem a URL.** O motor devolve `code`, `title`, `pointer` e `detail` dos erros VSN, na mesma ordem e com o mesmo texto; o `type` (URL do catálogo de erros) é da API que hospeda o motor.

## Consequências

- Acompanhar a Receita no Simples segue o critério do ADR 0007: trocar o commit em `oraculo/simples/versao.env`, rodar `pnpm --filter @conferai/motor oraculo:simples` e portar o que divergir; a comparação nunca é afrouxada.
- O CI do oráculo passa a construir dois JAR (cache por `versao.env` dos dois) e a rodar 51 mil comparações do Simples, além das do regime regular.
- As telas do Simples (issue #54) dependem desta entrega e da trilha de design da onda 4 (ADR 0006).
