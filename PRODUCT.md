# Product

<!-- impeccable:product-schema 1 -->

Contexto durável de produto do Conferai. Responde a "para quem, para quê e com que princípios"; não define visual (isso é o `DESIGN.md`, etapa seguinte da trilha do ADR 0006). Termos do domínio seguem o `GLOSSARY.md`. Quando um fato vem de pesquisa, a fonte está citada; o que é suposição está marcado com **[suposição]** e listado no fim.

## Platform

web

O painel é `web`. O app iOS e Android (Expo, onda 4) é uma segunda superfície, de plataforma **adaptive**, reavaliada na #19 (`docs/design/app-onda4.md`): estrutura, navegação e interação seguem a HIG no iPhone e o Material 3 no Android, e a marca entra pelo que as plataformas deixam aberto (cor, tipo, forma e conteúdo, vindos de `ui-tokens`). O produto segue registrado como `web` porque o trabalho está no painel; o app é consulta, confirmação de Classificação e Simulação, sem venda de Assinatura.

## Users

**Contador brasileiro em escritório pequeno**, que atende de dezenas a centenas de **Empresas atendidas** (CNPJs) e precisa prepará-las para a Reforma Tributária (CBS, IBS e Imposto Seletivo, transição de 2026 a 2033).

- Carteira: média de cerca de 70 a 114 CNPJs por escritório; os 50% menores atendem em média 46, os 20% maiores, 313; 28% têm até 20 clientes (`docs/design/pesquisa-identidade.md` §3, PNEC 2017, Panorama 2023, Contábeis/HubCount).
- Escritório pequeno e profissional experiente: 67,3% têm de 1 a 5 colaboradores e 67,7% dos respondentes atuam há mais de 10 anos (idem, Cora, Mapa dos Contadores).
- IA já é rotina, sem preparo: 78% usam IA ao menos uma vez por semana, 62% declaram conhecimento básico e 68% não recebem treinamento (idem, IOB, Fenacon e CFC, 393 respondentes, ago/2026). Daí a sugestão precisar vir com justificativa verificável.
- Excel segue sendo o destino final do trabalho; WhatsApp é canal de trabalho (idem; observações de fornecedores e sites, não pesquisas).
- A Conta equivale a uma pessoa por ora (`GLOSSARY.md`). Equipe e permissões por Empresa atendida não existem no escopo atual.

Audiências secundárias, de fora do painel: **o cliente final do contador** (lê PDFs e planilhas exportados; a conscientização dos clientes é o ponto mais fraco do preparo para a reforma, com 23% "moderadamente preparados", segundo Thomson Reuters 2025, em `pesquisa-identidade.md` §3), o **visitante** que experimenta o Simulador público sem Conta e, na onda 4, o **desenvolvedor de ERP** que usa a API.

## Product Purpose

Ajudar o contador a classificar Itens, simular tributos e auditar documentos fiscais com a Reforma Tributária, a partir das soluções públicas da Receita Federal, e a **justificar cada resultado** ao cliente ou ao fisco. Sucesso é o contador confirmar uma Classificação vendo a base legal e a Versão das tabelas na mesma tela e, depois, conseguir explicar o resultado a quem não é do ramo. Nenhuma meta de tempo foi medida **[suposição]**.

A Receita publicou calculadoras oficiais (MIT), mas elas só calculam: não dizem qual NCM/NBS → CST/cClassTrib vale para cada Item, não guardam nada por Empresa atendida e não mostram qual versão das tabelas gerou o resultado (spec, issue #1; `docs/research/mercado-e-hostinger.md`, "Contexto"). O cálculo virou commodity; o valor está na Classificação com base legal e trilha de auditoria (mesma pesquisa, "Lacunas e oportunidades", inferência).

## Positioning

Nenhum concorrente analisado mostra, na home, base legal citada, Versão das tabelas ou memória de cálculo; Btax e LaraTax mostram números finais, não o porquê (`pesquisa-identidade.md` §1, inferência a partir dos prints). No Conferai todo resultado carrega a base legal, a Versão das tabelas que o gerou e, quando houver, quem o confirmou e quando. Copiar isso obriga um concorrente a expor a versão da tabela e a fonte de cada sugestão, o que muda o produto dele (inferência).

Concorrentes e preços de mercado estão em `docs/research/mercado-e-hostinger.md`; este documento não repete valores nem define preço.

## Operating Context

- Trabalho em desktop, no expediente, em sessões longas e repetitivas (classificar lote, conferir divergências); celular é consulta e decisão curta (confirmar uma Classificação, simular), não operação em volume (`pesquisa-identidade.md` §3, **inferência a validar com entrevistas**: não há pesquisa brasileira sobre vários monitores, atalhos ou celular).
- Carteira grande exige **trocar de Empresa atendida** com frequência; a Empresa ativa precisa estar sempre clara.
- O resultado sai do produto em **PDF** (memória de cálculo, relatório do Simulador, Auditoria) e **planilha** (XLSX/CSV) para o cliente final, e entra por **planilha** e **XML de NF-e/NFS-e** (spec, histórias 32, 62, 68, 70, 77).
- O motor é o da Receita portado para TypeScript, com oráculo do JAR oficial nos testes (ADR 0001); toda Classificação cita a LC 214/2025, o regulamento ou a tabela.

## Tarefas principais

Em ordem de frequência esperada **[suposição]**: nenhuma pesquisa mede a frequência.

1. **Classificar Itens** de uma Empresa atendida: pedir, ler base legal, justificativa e confiança, corrigir e **confirmar** (histórias 43 a 53).
2. **Trocar de Empresa atendida** e retomar de onde parou, com busca por CNPJ ou razão social (24 a 30).
3. **Simular** CBS/IBS/IS com memória de cálculo e, na onda 2, a transição ano a ano até 2033 (56 a 62; 63 a 68).
4. **Consultar tabelas oficiais** e ver o que mudou entre duas Versões das tabelas (36 a 39).
5. **Exportar** para o cliente final em PDF e planilha (62, 68, 77).
6. **Auditar** XML de NF-e e NFS-e contra a Classificação confirmada e a Simulação esperada (onda 3, histórias 70 a 79).
7. **Gerir Conta, Plano e Assinatura**; uso e limites sempre à vista (1 a 23; Plano Gratuito: 1 Empresa atendida, 20 Classificações e 20 Simulações por mês).

## Capabilities and Constraints

- Ondas 1 a 4 conforme a spec (issue #1): Conta, Planos, Empresas atendidas, catálogo de Itens, Versões das tabelas, Classificação, Simulação; depois Simulador da Reforma, Auditoria e DANFSe, API e lote.
- **Classificação** nasce **sugerida** (IA ou regra) e só o contador a torna **confirmada**, com registro de quem e quando; pode ser reaberta. Sugestão sem validação ou com baixa confiança fica "a revisar". Quando a tabela dá resposta única para o NCM, a Classificação vem da regra, sem IA (histórias 44, 47, 48, 50).
- Toda Classificação, Simulação e Auditoria registra a **Versão das tabelas** que a gerou (história 40).
- Simulação com Item apenas sugerido avisa isso (59); Simples Nacional avisa o que ainda não cobre (93).
- Acessibilidade WCAG 2.2 AA e algarismos tabulares alinhados à direita em tabelas (`CODING_STANDARDS.md`, Frontend). Tema claro e escuro desde o início (ADR 0006).
- Português do Brasil, com acentuação correta, em toda a interface (`CODING_STANDARDS.md`, Idioma).
- Plano Gratuito não pede cartão (história 12). O Pro custa R$ 99 por mês, sem plano anual e sem teste automático no MVP (decisão do Douglas, PR #67); os limites do Pro (Empresas atendidas ilimitadas, 1.000 Classificações com IA por mês, Simulações ilimitadas e histórico completo de Versões das tabelas) foram decididos na revisão do PR #75, por delegação do Douglas, e estão na página de preços.
- Simulador público: limites decididos nos protótipos da onda 2 (`docs/design/prototipos-onda2.md`), a aprovar: até 3 linhas, enquadramento em lista de quatro, transição de 2026 a 2033 com Versão das tabelas e premissas, sem memória de cálculo, base legal por dispositivo, PDF nem Conta, 10 Simulações por hora por navegador.
- Indefinido: preço do Plano de API (história 89), equipe por Conta, idiomas além do português.
- Indefinido: uso do verbo "conferir" na copy (vem do nome) frente ao `_Avoid_` "conferência" da Auditoria no `GLOSSARY.md`.

## Brand Commitments

- **Nome: Conferai**, uma palavra, de "conferir"; domínio `conferai.com.br`. "Confer AI" separado foi evitado por colidir com o Confer, assistente de IA do criador do Signal; Contabilizai e ClaraTributo foram descartados (`docs/design/pesquisa-nome.md`, Decisão; issue #9). O nome está em uso, mas **não há parecer jurídico de marca**: a busca de colidência por profissional de PI continua pendente.
- **Direção de identidade aprovada pelo Douglas** (issues #9 e #11): território A "Nota de rodapé" na marca e nos documentos exportados, com a densidade e o teclado-primeiro do território C "Planilha que pensa" dentro do painel. Aqui só o fato; paleta, tipografia e forma pertencem ao `DESIGN.md` e à marca (agente `designer`).
- Sem persona de assistente com nome próprio: o nome "Clara" saiu justamente por saturação (Clara-Tax, Clara CNT, Clara AI; `pesquisa-identidade.md` §4) e os concorrentes já têm Lana e Lara. **[suposição, derivada do descarte do nome]**

## Tom de voz

- **Preciso, sem adjetivos, sempre com a fonte.** Direção A: "cClassTrib 200034, redução de 60%, LC 214/2025, Anexo VII, tabelas de 01/10/2026" (exemplo **ilustrativo e não verificado** de `pesquisa-identidade.md` §5.A: o código e a redução não foram conferidos contra a tabela; nunca usar em página pública antes de o motor gerá-lo; pontuação a decidir no `DESIGN.md`).
- **Seco e operacional no painel.** Direção C: "312 Itens, 47 sugeridos, 3 divergentes", atalhos à mostra.
- **Explicador, não professoral, na ajuda e nos documentos para o cliente final.** O leitor é inteligente e de outra área.
- Usa os termos do `GLOSSARY.md` e nunca os listados em _Avoid_: Empresa atendida (não "cliente", "empresa"), Item (não "produto"), Classificação (não "enquadramento"), Versão das tabelas (não "base", "release"), Simulação (não "cálculo", "estimativa"), Auditoria (não "validação", "conferência").
- Diz o que não sabe: "a revisar", "sugerida", "não coberto" no lugar de um número limpo que esconde a incerteza.
- Tratamento por "você", sem gírias, sem emoji, sem exclamações, sem superlativos ("1º do Brasil", "super poderes" aparecem nos concorrentes e ficam de fora) e sem o vocabulário genérico de software ("robusto", "potencialize", "solução completa", "inteligente", "otimize", "revolucione"). **[suposição]**

## Product Principles

1. **Rastreabilidade sempre visível.** Base legal e Versão das tabelas aparecem em todo resultado e em toda exportação, não escondidas num detalhe, em tela, PDF e planilha. Um resultado sem fonte é um defeito, não um estado válido.
2. **Sugerida nunca se passa por confirmada.** O estado da Classificação é inequívoco, sem depender só de cor (WCAG 2.2), e a origem (regra ou IA) é dita. A confirmação é um ato do profissional, com data.
3. **A responsabilidade é do profissional.** O produto propõe e mostra o porquê; o contador decide e responde. O aviso de que a Classificação é sugestão e a responsabilidade é do profissional (história 54) aparece onde há Classificação sugerida, não em telas sem ela.
4. **O produto declara seus limites.** Confiança baixa, tabela desatualizada, cobertura parcial do Simples Nacional e Simulação com Item não confirmado são ditos onde o número aparece.
5. **Feito para volume e repetição.** Teste: trocar de Empresa atendida, confirmar uma Classificação e exportar devem ser possíveis só com o teclado, e a densidade nunca pode esconder a base legal nem a Versão das tabelas (1).

## Superfícies e modos

O modo diz o que é sucesso do visitante naquela superfície (vocabulário do Impeccable). O `init` do Impeccable prefere guardar o modo num brief por superfície (`.impeccable/surfaces/`); registramos aqui por pedido da issue #10 e a divergência está descrita no PR.

| Superfície | Modo | Sucesso |
|---|---|---|
| **Painel** (web logado: Empresas atendidas, catálogo, Classificação, Simulação, Auditoria, tabelas, Conta e Plano) | **Operate** | O contador completa a tarefa com poucos gestos. Escaneabilidade, consistência e teclado pesam mais que expressão; a marca vive em detalhes precisos. Direção C. |
| **Landing e preços** | **Persuade** | O visitante entende o diferencial (o porquê do resultado) e começa no Plano Gratuito. Mostra uma Classificação gerada pelo motor (oráculo do JAR, ADR 0001) e conferida contra a tabela da Versão exibida, em vez de promessa; até o motor existir, a amostra é marcada como exemplo. Direção A. Nenhuma métrica, depoimento ou logo inventados: hoje **não há** nenhum. |
| **Simulador público limitado** (sem Conta, onda 2) | **Persuade**, com ferramenta interativa **[suposição]** | O visitante experimenta e se cadastra; a ferramenta é a prova. |
| **App iOS e Android** (consulta de Empresas atendidas, Itens, Classificações, Simulações e tabelas; confirmar Classificação; avisos) | **Operate**, plataforma `adaptive` | O contador consulta e decide no celular com a rastreabilidade à vista, mesmo sem internet na Simulação. Troca de Empresa é a lista, não a paleta; sem lote, sem importação, sem venda de Assinatura. |
| **Documentação e ajuda** (ajuda do produto, termos de uso e privacidade; documentação da API, onda 4) | **Read** | O leitor entende e volta ao trabalho. Estrutura para compreensão primeiro. |
| **Documentos exportados** (PDF de memória de cálculo, relatório do Simulador e da Auditoria; planilhas) **[suposição]** | **Read** | O cliente final entende o resultado e confia nele. Direção A (Nota de rodapé); base legal e Versão das tabelas em cada página. |

Fora de escopo até a trilha chegar: e-mails transacionais e painel interno do dono do produto, exceto a administração mínima de Contas, Conta de teste e uso de IA (histórias 20 a 23), que entra nos protótipos da onda 1 (#15).

## Anti-referências

Do que a pesquisa mostrou que o Conferai não quer ser (visuais ficam para o `DESIGN.md`; ver `pesquisa-identidade.md` §2):

- **Número final sem o porquê.** O padrão de mockup de dashboard com donuts e KPIs decorativos (Btax, LaraTax, Conta Azul, Taxcel) que não diz de onde vem o valor.
- **IA como caixa-preta ou como espetáculo.** "Robô", "super poderes", hologramas e circuitos (LaraTax, Reforma33), "1º do Brasil". Com 62% de conhecimento básico e 68% sem treinamento em IA, a sugestão sem fonte gera desconfiança.
- **Template sem personalização.** Tema padrão do Tailwind/shadcn sem customização (Reforma33, ZapTax), mesmo usando shadcn por baixo (ADR 0006).
- **Imitar o gov.br.** O contador conhece a autoridade da Receita; o produto precisa ser compatível com ela sem copiá-la (`pesquisa-identidade.md` §1, nota da Receita).
- **Assistente com nome próprio e foto de atendente** (Lana, Lara, Clara).
- **Prometer garantia.** Nada de "classificação garantida" ou "sem erro": contradiz o princípio 3. **[suposição]**

## Evidence on Hand

- Pesquisas versionadas: `docs/design/pesquisa-identidade.md`, `docs/design/pesquisa-nome.md`, `docs/research/mercado-e-hostinger.md`, `docs/research/receita-federal.md`.
- Números de pesquisa de terceiros (78%, 62%, 68%, 67,3%, 23%) descrevem o público, não provam o produto: são contexto interno; em página pública só entram com fonte e data e nunca como prova do Conferai.
- **Ausências que o trabalho futuro não pode fabricar:** clientes, depoimentos, logos de clientes, métricas de uso, logo e fotos do Conferai, pessoa ou razão social que assina a página, e-mail de contato, texto dos termos e da privacidade, preço do Plano de API, entrevistas com contadores (nenhuma foi feita), resultado da avaliação da Classificação com Itens reais (prevista na estratégia de implementação, ainda não rodou).
- A diferenciação de mercado é **inferência** a partir de páginas públicas de 19/11/2026; preços de concorrentes mudam e parte vem de busca, não da fonte.

## Accessibility & Inclusion

WCAG 2.2 AA como exigência do projeto: contraste 4,5:1 em texto e 3:1 em componentes, foco visível e não encoberto, alvos de pelo menos 24 por 24 px, navegação por teclado completa, `prefers-reduced-motion`, rótulos em todo campo. Nunca depender só de cor para distinguir sugerida, confirmada e divergente. Público com mais de 10 anos de profissão: possível perda visual, letra legível por padrão (`pesquisa-identidade.md` §3, inferência).

## Suposições a validar

Marcadas com **[suposição]** acima; nenhuma tem pesquisa por trás:

1. Ordem de frequência das tarefas principais.
2. Tratamento por "você", ausência de emoji, exclamação e superlativos.
3. Sem persona de assistente com nome próprio.
4. O Simulador público é Persuade com ferramenta; os documentos exportados são Read.
5. A anti-referência "prometer garantia".
6. Uso em desktop, celular só para consulta (a pesquisa diz expressamente que não há dado).
7. Sem meta de tempo para confirmar uma Classificação; a lista de palavras genéricas banidas no Tom de voz.
