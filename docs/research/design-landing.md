# Pesquisa de design: landing do Conferai

Data: 2026-11-20. Pesquisa de apoio à redesenho da landing (modo Persuade, `PRODUCT.md`). Não é decisão de marca nem aprova tela: a marca e os tokens pertencem ao agente `designer` e ao `DESIGN.md`, e nenhuma tela entra antes da trilha de design aprovada (ADR 0006).

**Como ler a verificação.** "Texto" quer dizer que o trecho foi lido no conteúdo indexado da página. "Visual não verificado" quer dizer que não fiz captura, então tipografia, grid e motion daquele site não foram confirmados. Nada aqui foi copiado de capturas de tela.

---

## Resumo para decisão

- **Direção recomendada: "documento conferido".** A landing é um documento de uma Empresa atendida que passa de sem Classificação a Sugerida a Confirmada, guiada pela rolagem. É a síntese das duas direções pedidas (formulário e caderno) e é a que mais se apoia no que já foi aprovado (Carimbo, "nota de rodapé", documento vivo).
- **Risco principal, que vem de fonte primária:** o guia de frontend da Anthropic lista como sinal de página gerada o "creme quente + serifa de alto contraste + acento terracota" e o "layout de jornal com filetes e cantos retos". O papel quente, a Literata e o tijolo do Conferai caem nesse primeiro item, e o caderno de jornal cai no segundo. A saída não é trocar a paleta, e sim fazer o assunto (o documento fiscal, a Classificação, a Versão das tabelas) carregar a identidade.
- **Verde zebrado conflita com o estado Confirmada.** O verde `#25633a` já significa "confirmada" no `DESIGN.md`. Uma faixa verde decorativa na landing ensina um sinal falso. Recomendo zebra em tons neutros (`painel`, `divisor`) e o verde só como estado de Item.
- **Fontes:** o projeto já tem famílias OFL (Literata, Atkinson Hyperlegible Next, JetBrains Mono). Para a direção de formulário, IBM Plex Mono tem `OFL.txt` no repositório do Google Fonts. **Não encontrei nenhuma fonte de autor brasileiro com licença livre que eu consiga verificar.** Cinzel é de um designer português, e as famílias de busca que apareceram são argentinas.
- **Referências mais úteis para o Conferai:** Dext (escritórios contábeis, foto de mesa com pastas de papel, "onde a IA termina e o seu julgamento começa"), Valor Econômico (observatório tributário sobre a reforma) e Aos Fatos (prova visível). O restante serve a princípios, não a identidade.
- **Motion:** GSAP com ScrollTrigger em `scrub`, ligado ao estado do Item, e não a efeitos de texto em cada título. Movimento reduzido mostra os passos parados, como o `DESIGN.md` já prevê.
- **Limites:** não capturei as páginas de referência, só o texto indexado; três sites bloquearam o acesso (Clio, Land-book, Siteinspire); e a pesquisa sobre DARF e sobre a história visual dos jornais ficou parcial.

---

## Referências

Seleção: sites de dados, fiscal/contábil, jornalismo econômico e de checagem, editorial impresso, e estúdios de motion. O critério era resolver bem uma destas coisas: tabela ou documento como imagem principal, dado como argumento, motion a serviço do conteúdo.

| # | Site | Por que entra | O que copiar (princípio) | Verificação |
|---|---|---|---|---|
| 1 | [Dext](https://www.dext.com/) | Software de escritórios contábeis (`Accounting & bookkeeping firms`). Usa foto real de mesa de contador com pastas de papel. A frase "Overqualified for the admin, irreplaceable for everything else. Where AI ends and your judgement begins." diz o limite da IA com as palavras do profissional. | Fotografia de documento real como imagem principal. Dizer onde a automação para e o julgamento começa, o que bate com o princípio 3 do `PRODUCT.md`. | Texto. Visual não verificado. |
| 2 | [Valor Econômico](https://valor.globo.com/) | Jornal econômico de referência. A home traz o `OBSERVATÓRIO TRIBUTÁRIO`: uma live com o secretário da Receita para acompanhar a reforma. | Projeto editorial que acompanha a reforma no tempo, em vez de só noticiar. Relevante para o Conferai, que sincroniza tabelas e avisa mudanças. | Texto. Visual não verificado. |
| 3 | [Fonts In Use: Valor Econômico](https://www.fontsinuse.com/uses/15725/valor-economico) | Registro do uso tipográfico do Valor. | Documentar a tipografia de um jornal de dados. Dado: Coranto 2 (Gerard Unger) em títulos e texto corrido; desenho original de Simon Esterson, Silas Botelho, John Belknap e Ally Palmer, lançado em 2000 em São Paulo. | Verificado na página. |
| 4 | [Aos Fatos](https://www.aosfatos.org/) | Checagem de fatos. Título de checagem com imagem de capa por matéria. A promessa "Valorize o que é real". | Prova visível e nomeada antes da afirmação. Isso é o "a fonte ao alcance do olho" do `DESIGN.md`. | Texto. Visual não verificado. |
| 5 | [Our World in Data](https://ourworldindata.org/) | Dados como conteúdo principal, com páginas-tema e autoria nomeada (Hannah Ritchie e outros pesquisadores). | Autoria e fonte em cada número. Dado como argumento, não como enfeite. | Texto. Visual não verificado. |
| 6 | [The Pudding](https://pudding.cool/) | Publicação digital de ensaios com dados. | Uma pergunta por página, e o dado responde a ela. | Texto. Visual não verificado. |
| 7 | [Stripe Press](https://press.stripe.com/) | Catálogo de livros, com títulos e capas como vitrine. | Objeto impresso como metáfora: a landing é um catálogo de uma coisa só. | Texto. Visual não verificado. |
| 8 | [Monocle](https://www.monocle.com/) | Revista impressa de assuntos globais, cultura e design. | Editorial de revista: hierarquia de matéria, não de card. | Texto. Visual não verificado. |
| 9 | [Pennylane](https://www.pennylane.com/) | SaaS de finanças e contabilidade, em francês. Headline: "L'outil qui réunit vos finances, votre comptabilité et votre Compte Pro". | Linguagem direta que fala com o dono da empresa e com a contabilidade ao mesmo tempo. | Texto. Visual não verificado. |
| 10 | [Pentagram](https://pentagram.com/) | Estúdio de design. Trabalhos de "bespoke typography and motion" (ex.: Firaxis Games) e a identidade de London Design Festival, que se baseia em poucos elementos repetidos: tipografia, uma cor de assinatura e um monograma. | Sistema pequeno e repetido: poucos elementos, cada um com um papel. Serve à regra de "cada matiz diz uma coisa só". | Texto. Visual não verificado. |
| 11 | [Collins](https://www.wearecollins.com/) | Estúdio com prêmios AdAge. Headline curta, "Rewrite your worth.", e motion em vídeo. | Frase curta e pouca decoração. | Texto. Visual não verificado. |
| 12 | [Typewolf](https://www.typewolf.com/) | Galeria de Site of the Day que lista as fontes de cada site. Ex.: Daylight (14/12/2025), com Grenette e Styrene. | Achar pares tipográficos reais, não tendências. | Texto. Verificado na página. |
| 13 | [Fonts In Use](https://www.fontsinuse.com/) | Galeria de usos reais de tipografia, com designers por uso. | Ver a tipografia em uso, com contexto, antes de escolher. | Texto. Verificado na página. |
| 14 | [Awwwards](https://www.awwwards.com/) | Galeria de prêmios. Site of the Day em 20/11/2026: "197 Historias Ilustradas", nota 7.3. | Triagem, não referência: a maioria dos vencedores é de marca e de portfólio, não de B2B. | Texto. Verificado na página. |
| 15 | [PIU Piscinas (referência do dono)](https://nasseryousef.com.br/piupiscinas/) | Referência de motion pedida pelo dono (GSAP, ScrollTrigger, SplitText, Lenis). É um site de piscinas, não de B2B. | Motion de rolagem em site comercial. A biblioteca usada (GSAP, SplitText, Lenis) vem do pedido do dono e **não foi confirmada** no texto indexado. | Texto. Biblioteca não verificada. |

**Não consegui abrir:** [Clio](https://www.clio.com/) (HTTP 403), [Land-book](https://land-book.com/) (HTTP 403), [Siteinspire](https://www.siteinspire.com/) (HTTP 429), [Nexo Jornal](https://www.nexojornal.com.br/) (sem conteúdo indexado, provavelmente renderizado por JavaScript), [Tipos Latinos](https://www.tipos.com.br/) (erro de certificado), e as páginas de fonte do Google Fonts (sem conteúdo indexado). **Galerias:** Land-book e Siteinspire bloquearam o acesso, e Godly não foi consultado. As galerias que uso são só Typewolf, Fonts In Use e Awwwards, todas abertas.

**Ferramenta:** o `WebFetch` foi redirecionado pelo hook de contexto desta sessão. Usei `ctx_fetch_and_index` e `ctx_search`, então o texto citado vem do índice e não de uma leitura direta.

---

## Herança brasileira

### Design moderno: ESDI e a escola de Ulm

- **Escola de Ulm (HfG).** Fundada em 1953, em Ulm, Alemanha, com caráter racionalista e funcionalista. Foi a principal referência pedagógica dos cursos brasileiros, como a ESDI. Dez brasileiros frequentaram a escola, entre eles Alexandre Wollner, Almir Mavignier e Mary Vieira. Fechou em 1968. Fonte: [Memórias do Design ESPM, verbete "Escola Superior da Forma de Ulm"](https://memoriasdodesign.espm.br/verbetes/). **Texto.**
- **ESDI (Rio de Janeiro).** Criada com base no currículo de Ulm. Karl Heinz Bergmiller, que tinha relação com Ulm, ajudou a criar o projeto. A data de criação varia entre as fontes de busca (dezembro de 1962 a 1963), então não cito dia. Fontes: [Wikipédia, "Design no Brasil"](https://pt.wikipedia.org/wiki/Design_no_Brasil) e [Memórias do Design ESPM](https://memoriasdodesign.espm.br/verbetes/). **Texto.**
- **Alexandre Wollner.** Desenvolvia projetos de identidade corporativa de empresas em São Paulo, e foi professor na ESDI. Fonte: [Wikipédia, "Design no Brasil"](https://pt.wikipedia.org/wiki/Design_no_Brasil). **Texto.**
- **Aloísio Magalhães (1927–1982).** Pioneiro do design gráfico no Rio. Em 1960 fundou o escritório MNP. Em 1964 venceu o concurso para o símbolo do IV Centenário do Rio. Desenvolveu a identidade corporativa da Petrobras e as cédulas do cruzeiro. Fontes: [Memórias do Design ESPM](https://memoriasdodesign.espm.br/verbetes/) e [Wikipédia, "Design no Brasil"](https://pt.wikipedia.org/wiki/Design_no_Brasil). **Texto.**
- **O que copiar (princípio, não identidade):** sistema de sinais e grid de programa visual, em que cada elemento tem função. É o oposto do "tema padrão", que o `DESIGN.md` já proíbe.

### Formulário contínuo e impressos fiscais

- **Nota fiscal modelo 1 em formulário contínuo.** Uma norma de São Paulo lista o modelo 1 em formulário contínuo mecanizado. A norma de Santa Catarina permite até 5 cm de margem superior em branco quando a impressão é matricial, e fixa o tamanho mínimo de 21 × 28 cm. Fonte: [Anexo AIDF, SEFAZ-SP](https://portal.fazenda.sp.gov.br/servicos/aidf/Downloads/Anexos%20AIDF.pdf) e [RICMS-SC, Anexo 5](https://legislacao.sef.sc.gov.br/html/regulamentos/icms/ricms_01_05.htm). **Texto de busca, não aberto integralmente.**
- **Formulário de cinco vias com DARE.** Uma instrução normativa de 2000 descreve um formulário contínuo de 432 × 242 mm com o modelo 1 e um comprovante de pagamento anexado. Fonte: [IN 558/2000 (anexos)](https://appasp.economia.go.gov.br/legislacao/arquivos/Secretario/IN/ANEXOS_DA_IN_558_GSF.htm). **Texto de busca.**
- **Fim do talão.** Com a NF-e (modelo 55), o talão de papel (modelos 1 e 1-A) deixou de ser a regra e virou exceção. Fonte: [OnClick, "O talão de nota fiscal ainda é válido?"](https://onclick.com.br/blog/o-talao-de-nota-fiscal-ainda-e-valido-veja-agora-mesmo/). **Texto de busca.**
- **DARF.** O DARF comum é o formulário preto de uso desde 1997, com campos numerados de 01 a 11. O DARF-Simples é impresso em formulário contínuo, com duas vias lado a lado. Fonte: [Receita Federal, "DARF: impressão para preenchimento manual"](https://www.gov.br/receitafederal/pt-br/assuntos/orientacao-tributaria/pagamentos-e-parcelamentos/darf-impressao-para-preenchimento-manual-1). **Texto de busca.** Não encontrei nenhuma especificação de DARF para impressora matricial. A numeração dos campos varia entre fontes, então use só o gov.br.
- **Por que importa para o Conferai:** o contador lê esses formulários todo dia. Um campo com rótulo pequeno, valor à direita e linha de conferência já é a linguagem dele. Copiar a estrutura, não a aparência do impresso oficial (o `DESIGN.md` proíbe imitar o gov.br).

### Design de jornais econômicos

- **Gazeta Mercantil (1920 a 2009).** Começou como boletim mimeografado. Passou à tipografia nos anos 1950. A grande reformulação veio nos anos 1970, sob Roberto Müller Filho, e o layout se manteve até os anos 2000. Preto e branco, oito colunas, bico-de-pena como ilustração principal. A inspiração era o *The Wall Street Journal*, com a regra de no mínimo 60% de conteúdo. Em 2005 ganhou fotos coloridas e infográficos. Deixou de circular em 29 de maio de 2009. Fontes: [Observatório da Imprensa, "Gazeta Mercantil, um final melancólico"](https://www.observatoriodaimprensa.com.br/feitos-desfeitas/gazeta_mercantil_um_final_melancolico/) e [artigo acadêmico, revista Eco-Pós](https://revistaecopos.eco.ufrj.br/eco_pos/article/download/1111/1052/1944). **Texto de busca, não abri os artigos.**
- **Valor Econômico (desde 2000).** Lançado pelo Grupo Folha e pelas Organizações Globo. A tipografia é Coranto 2 (Gerard Unger), usada em títulos e texto corrido. Revisão em 2010 pelo Esterson Associates, mantendo a linha original. Fontes: [Fonts In Use, Valor Econômico](https://www.fontsinuse.com/uses/15725/valor-economico), verificado na página, e a busca para a revisão de 2010. **Coranto 2 é comercial**, então não serve como fonte para a landing.
- **O que copiar:** a regra de que a página é preenchida de conteúdo real (a Gazeta tinha a regra dos 60%), e o uso de colunas e hierarquia de matéria. **Não copiar:** o filete decorativo e o "cosplay" de jornal, que é o tell número 3 da Anthropic (ver Anti-padrões).
- **Não pesquisei** Jornal da Tarde nem Folha, que seriam a próxima etapa se o dono quiser um caderno mais ousado.

### Tipografia brasileira: lacuna

- Não encontrei nenhum tipógrafo brasileiro com fonte de licença livre que eu consiga verificar nesta rodada.
- **Cinzel**, do Google Fonts, é de Natanael Gama, que as fontes de busca descrevem como português (não brasileiro). Além disso, é caixa alta inscricional, o que contraria a regra de sem caixa alta do `DESIGN.md`. **Não recomendo.**
- **Ruluko** (Ana Sanfelippo) e **Gilda Display** (Eduardo Tunni) são argentinas, segundo as buscas.
- **Playwrite Brasil** existe no Google Fonts sob OFL, mas não é uma família de texto de design, e não identifiquei o autor.
- **Próximo passo, se o dono quiser:** uma pesquisa dedicada no catálogo do Google Fonts, filtrando por designer e conferindo a nacionalidade em cada página de autor.

---

## Anti-padrões de IA

Cada padrão tem fonte. Os três primeiros são a base; os outros vêm das análises de design citadas. Vários já estão proibidos no `DESIGN.md`, e isso está marcado.

| Padrão | Fonte | Situação no Conferai |
|---|---|---|
| **Creme quente + serifa de alto contraste + acento terracota** | [Anthropic, `frontend-design` (SKILL.md)](https://github.com/anthropics/skills/blob/main/skills/frontend-design/SKILL.md), tell 1. Verificado no texto. | **Risco real.** Papel `#f6f2e9`, Literata e tijolo `#b1361a` caem aqui. Ver Recomendações. |
| **Broadsheet com filetes, cantos retos e colunas de jornal** | Anthropic, tell 3. Verificado no texto. | **Risco para a direção 2.** Só funciona com conteúdo real e filete que separa, não que decora. |
| **Cards SaaS iguais, sombra cinza `rgba(0,0,0,.1)`, gradiente de fundo** | Anthropic, tell 4. Verificado no texto. | Já proibido pelo `DESIGN.md` ("sem sombra em cartão", "nada de cartão dentro de cartão"). |
| **Eyebrow em caixa alta espaçada acima de todo título** | Anthropic, tell 5. Verificado. Também no [Developers Digest, padrão 16](https://www.developersdigest.tech/blog/ai-design-slop-and-how-to-spot-it). | Já proibido ("No-Caps Rule", "nada de eyebrow"). |
| **Meta de texto com ponto médio ("A · B · C")** | Anthropic, tell 5. Verificado. | Já proibido ("Don't encadear com ponto médio"). |
| **Palavra isolada em itálico ou em outra cor no título** | Anthropic, "Typography" (lista de tratamentos a evitar). Verificado. | Evitar no h1 da landing. |
| **Monoespaçada em rótulos pequenos decorativos** | Anthropic, tell 5. Verificado. | **Atenção.** A mono do Conferai é para código e número fiscal (NCM, CST), não para rótulo. Manter essa regra. |
| **Número grande + rótulo pequeno + gradiente de acento** | Anthropic, "Design principles": "the default treatment". Verificado. | Evitar. O preço da landing é a exceção do `DESIGN.md`, sem gradiente. |
| **Passos numerados "1, 2, 3" e faixa de estatísticas** | [Developers Digest, padrões 13 e 14](https://www.developersdigest.tech/blog/ai-design-slop-and-how-to-spot-it). Verificado. | Usar só se o passo for um fluxo real (Classificação, Auditoria). |
| **Cartão com borda colorida na esquerda** | Developers Digest, padrão de "colored left border". Verificado. | Cartão já proibido; sem essa borda. |
| **Badge acima do h1** | Developers Digest, padrão 10. Verificado. | Evitar. |
| **Ícone de emoji na navegação** | Developers Digest, padrão 15. Verificado. | Já proibido ("emoji como ícone"). |
| **Inter e roxo-azul, gradiente índigo** | [925 Studios, "AI Slop Fonts and Gradients"](https://www.925studios.co/blog/ai-slop-design-tells). A origem no índigo-500 do Tailwind aparece nessa análise; as fontes divergem sobre o ano. | Evitar. O `DESIGN.md` já proíbe o tema padrão sem customização. |
| **Três cards com ícone em grade** | 925 Studios; [prg.sh, "Why Your AI Keeps Building the Same Purple Gradient Website"](https://prg.sh/ramblings/Why-Your-AI-Keeps-Building-the-Same-Purple-Gradient-Website) (resumo de busca, não aberto). | Evitar. |
| **Gráfico de rosca, KPI decorativo e "robô" de IA** | `PRODUCT.md`, "Anti-referências", e `DESIGN.md`, "Do's and Don'ts". Já no projeto. | Já proibido. |

**Tese da Anthropic que vale citar:** "All traits are legitimate for some briefs, but they are defaults rather than choices, and they appear regardless of subject." Ou seja: o problema não é o padrão em si, é ele aparecer sem decisão ligada ao assunto. O critério para o Conferai é: cada escolha visual precisa vir do documento fiscal, da Classificação ou da Versão das tabelas.

---

## Tipografia

Famílias candidatas para as duas direções. A licença de cada uma está dita com a fonte da verificação.

| Família | Papel | Licença e origem | Verificação | Direção |
|---|---|---|---|---|
| **Literata** | Display e texto de leitura, com eixo óptico | SIL OFL 1.1 (conforme o `DESIGN.md`) | Já é a família do projeto. Página do Google Fonts não abriu. | 2, 3 |
| **Atkinson Hyperlegible Next** | Corpo e interface | SIL OFL 1.1 (conforme o `DESIGN.md`) | Já é a família do projeto. | 1, 2, 3 |
| **JetBrains Mono** | Números e códigos (NCM, CST, cClassTrib) | SIL OFL 1.1 (conforme o `DESIGN.md`) | Já é a família do projeto. | 1, 3 |
| **IBM Plex Mono** | Valores de formulário, tabular | SIL OFL (pasta do Google Fonts tem `OFL.txt` e `METADATA.pb`) | Pasta verificada. Página do Google Fonts não abriu. | 1 (alternativa à JetBrains) |
| **Newsreader** | Serifa de texto e display, de jornal | Google Fonts, licença a confirmar no arquivo de licença | Pasta existe no repositório do Google Fonts. Não confirmei a licença. | 2 (alternativa à Literata) |
| **Courier Prime** | Máquina de escrever, estilo impresso | Google Fonts, licença a confirmar | Pasta existe no repositório. **Não recomendo** como fonte de corpo: o efeito de máquina de escrever é nostálgico demais para o público. | Não usar |
| **Cinzel** | Caixa alta inscricional | OFL (busca), de Natanael Gama (português) | Não recomendo: contraria "sem caixa alta". | Não usar |

**Observações:**

- Todas as famílias OFL permitem uso comercial, e a licença proíbe vender a fonte isolada. Para o Conferai, basta manter o `OFL.txt` no pacote.
- Para escolher entre Literata e Newsreader, teste as duas no título da landing, com o mesmo texto, em papel e em tela. A Literata já está no projeto e tem coerência com os documentos exportados. Mudar só se o teste mostrar ganho claro.
- **Não há fonte brasileira nesta lista.** Se o dono quiser uma, a pesquisa é outra.

---

## Recomendações para o Conferai

Três direções concretas. A 3 é a recomendada, porque usa as duas pesquisas do dono dentro do que já foi aprovado.

### Direção 1: formulário contínuo (estudo 1, literal)

- **Ideia:** a landing inteira é um formulário contínuo de uma Empresa atendida. O cabeçalho tem os campos (CNPJ, Período, Versão das tabelas). Cada seção é um bloco de campos. Itens aparecem em linhas zebradas.
- **Tipografia:** Literata só no h1. Valores em IBM Plex Mono ou JetBrains Mono, tabular, à direita. Texto em Atkinson, sem caixa alta.
- **Cor:** papel `#f6f2e9`. Faixas zebradas em `painel` (`#ece6d9`) e `divisor`. **Sem verde de estado.** Tinta para ação primária, uma por tela.
- **Motion:** a linha "preenche" o campo ao rolar (scrub). Nada de efeito decorativo.
- **Imagem principal:** o próprio formulário, com um Item real e base legal visível.
- **Risco:** nostalgia de "retrô", e zebra que vira enfeite (tell 4 e 5 da Anthropic). Zebra precisa ter função: separar linhas de tabela, sem carregar significado.
- **Veredito:** forte para a amostra do produto, fraca como página inteira.

### Direção 2: caderno de economia (estudo 2)

- **Ideia:** a página é um caderno de economia de jornal: 6 a 8 colunas, manchetes que são afirmações verificáveis, e uma coluna de notas de rodapé com base legal e Versão das tabelas.
- **Tipografia:** Literata em títulos de matéria e texto corrido, Atkinson em legenda e nota. Newsreader como alternativa testável.
- **Cor:** papel e tinta. Filetes só onde separam matérias. Sem cartão, sem gradiente.
- **Motion:** a nota de rodapé aparece ao rolar, ligada ao texto que ela explica.
- **Exemplo de manchete:** "Um resultado sem fonte é um defeito", que é o princípio 1 do `PRODUCT.md`, escrito como manchete.
- **Risco:** é o tell 3 da Anthropic (broadsheet com filetes e cantos retos). Vira cosplay sem conteúdo real. Copiar a regra da Gazeta (conteúdo cheio), não o visual, que já saiu de circulação.
- **Veredito:** bom para as seções de texto e confiança, como "por que confiar". Não é a página inteira.

### Direção 3: documento conferido (recomendada)

- **Ideia:** a primeira dobra é um documento com um Item real: NCM, Classificação sugerida, LC 214/2025, Versão das tabelas. Ao rolar, o mesmo Item passa de sem Classificação a Sugerida e a Confirmada (o "documento vivo" do `DESIGN.md`). O carimbo da Confirmada entra uma vez.
- **Estrutura:** o formulário aparece só na amostra. O texto do método segue o registro de caderno (colunas, Literata, notas). Sem cartão e sem gradiente.
- **Tipografia:** Literata no h1, Atkinson no corpo, JetBrains Mono para códigos. Mesma base das outras direções, sem família nova.
- **Cor:** papel e tinta. Os fundos de estado (`sugerida.fundo`, `confirmada.fundo`) aparecem só como estado do Item, nunca como decoração. Tijolo fica na marca.
- **Motion:** GSAP com ScrollTrigger em `scrub`, ligado ao estado. Não animar um efeito de texto por título. Movimento reduzido mostra os três estados parados, como o `DESIGN.md` já prevê.
- **Dado obrigatório:** a amostra vem do motor, com a Versão e a data. Se não vier, é marcada como exemplo (regra do `DESIGN.md`). Nunca usar o exemplo do `PRODUCT.md` ("cClassTrib 200034, redução de 60%") em página pública.
- **Risco:** a palavra "documento" pode virar metáfora vazia, se a amostra não for real. E o creme e o tijolo continuam sendo o tell 1 da Anthropic. A saída é o assunto, não a paleta.
- **Veredito:** é a que mais se apoia no que já foi aprovado e na tese "documento conferido".

### Decisões para o dono

1. **Zebra verde ou neutra?** Recomendo neutra, porque o verde é o estado Confirmada e a landing não deve ensinar um sinal falso. Se o verde for inegociável, use um verde que não esteja nos tokens de estado, e não o use em nenhuma tela do painel.
2. **Aceitar o risco do creme e do tijolo?** O tell 1 da Anthropic vale para papel quente, serifa e terracota juntos. O Conferai já tem tudo isso, e a identidade foi aprovada. Minha recomendação: manter, e fazer o teste de "cara de IA" com a landing sem o logo, só com o conteúdo. Se a landing não se distinguir pelo conteúdo, o problema é o conteúdo, não a paleta.
3. **Fonte brasileira?** Não há nenhuma verificada. Recomendo fechar com as famílias OFL já no projeto, e tratar a herança brasileira como princípio (grid, função, sinal), não como fonte.

### Próximos passos (para quem for executar)

- Abrir as referências 1, 2, 4, 5, 8 e 10 no navegador e capturar tipografia, grid e motion, porque esta pesquisa não as viu visualmente.
- Passar as três direções ao agente `designer` para o registro de marca. Nenhuma tela antes da trilha de design aprovada (ADR 0006).
- Revisar a landing com `impeccable` e `hallmark` (uma revisando a outra), como o `AGENTS.md` exige.

### O que não foi verificado

- Tipografia, grid e motion das referências 1, 2, 4, 5, 6, 7, 8, 9, 10 e 11: só texto indexado, sem captura.
- Biblioteca de motion do site do dono (GSAP, SplitText, Lenis): pedido do dono, não confirmado.
- Licença de Newsreader e Courier Prime: não confirmada no arquivo de licença.
- Especificação de DARF para matricial e a história visual completa da Gazeta Mercantil: não encontradas.
- Jornal da Tarde, Folha e tipógrafos brasileiros com fonte livre: não pesquisados ou não encontrados.
