# Pesquisa: identidade visual e UX do ClaraTributo

Coleta em 19/11/2026. Base para decidir a identidade visual e os padrões de UX. Não é decisão: as escolhas vão para um ADR ou para o `DESIGN.md`.

Legenda: **fato** = lido na fonte (página ou CSS); **print** = visto na captura; **inferência** = conclusão minha.

## Método e limites

- **Fontes e cores:** extraídas do HTML e de até 12 folhas CSS de cada home (contagem de `font-family` e de hex `#rrggbb`). As cores listadas são as mais frequentes no CSS. Isso não equivale à área visível, mas aproxima a paleta de marca.
- **Modo escuro:** procurei `prefers-color-scheme: dark` e classes `.dark`/`data-theme=dark` no CSS. A presença desses seletores indica suporte técnico (muitas vezes herdado do Tailwind/shadcn). Não prova que existe um seletor de tema visível ao usuário.
- **Prints:** homes em 1440×900 via Chrome headless, salvas em [`docs/design/pesquisa/`](pesquisa/). Banners de cookies aparecem em vários prints.
- **Limite principal:** vi só as **páginas de marketing**. As telas internas (tabelas, formulários do app) só aparecem nos mockups dos heróis. Para avaliar o produto por dentro, é preciso criar contas de teste (não feito).
- Clara-Tax (clara-tax.com.br) não respondeu ao robô, então ficou sem print e sem CSS.

---

## 1. Concorrentes e vizinhos

### Tabela-resumo

| Produto | Paleta dominante (fato, CSS) | Tipografia (fato, CSS) | Modo escuro (CSS) | Print |
|---|---|---|---|---|
| [Tributei](https://tributei.net/) | Verde-bandeira + preto/cinza (`#1b1b1c`, `#69727d`), mapa do Brasil verde | Montserrat, Roboto, Archivo, Inter (Elementor) | não | [tributei.png](pesquisa/tributei.png) |
| [LaraTax](https://laratax.com.br) | Branco, quase-preto `#021118`, ciano `#07e0ff`/`#00c2ef`, laranja de apoio | Inter + Roboto Mono, Kode Mono, Fragment Mono | sim (media query) | [laratax.png](pesquisa/laratax.png) |
| [ZapTax](https://zaptax.com.br/) | Azul/ciano (`#0077b6`, `#00b4d8`) + slate Tailwind (`#0f172a`, `#64748b`) | Inter | sim | [zaptax.png](pesquisa/zaptax.png) |
| [TaxHub](https://taxhubfiscal.com.br/) | Azul-marinho `#0a0c47`/`#10122e` + dourado `#a68f47`/`#cdb56e` | Roboto, Geist Mono | sim (classes) | [taxhub.png](pesquisa/taxhub.png) |
| [IT Works](https://itworks.com.br/) | Fundo quase-preto `#08090a`, verde-limão `#8fbe26`, azul `#3d8ede` | Figtree | não (site já é escuro) | [itworks.png](pesquisa/itworks.png) |
| [Btax](https://www.btax.com.br/) | Petróleo escuro `#0b2b33`/`#16233c` + verde-menta neon `#11eda4` | Poppins (Google Fonts) | sim | [btax.png](pesquisa/btax.png) |
| [Reforma33](https://reforma33.com.br/) | Branco/slate + azul `#2563eb`/`#3c83f6` (padrão shadcn) | Inter | sim (203 seletores `.dark`; botão de lua no header, print) | [reforma33.png](pesquisa/reforma33.png) |
| [Taxcel](https://taxcel.com.br/) | Azul-marinho `#0d1b4b` + verde `#16a34a`/`#25d366` | Inter, Plus Jakarta Sans | classes `dark:` (Tailwind) | [taxcel.png](pesquisa/taxcel.png) |
| [Receita – Tributação sobre Consumo](https://consumo.tributos.gov.br/) | Azul Bootstrap `#007bff`, cinzas Bootstrap, amarelo/verde gov.br | Rawline (fonte do padrão gov.br), Font Awesome | alternância de contraste (ícone ◐ no header, print) | [receita-calculadora.png](pesquisa/receita-calculadora.png) |
| [Conta Azul](https://contaazul.com/) | Azul-royal `#042193`/`#2687e9`, CTA amarelo | Raleway + "Ping Pong" (display) | sim | [contaazul.png](pesquisa/contaazul.png) |
| [Omie](https://www.omie.com.br/) | Ciano `#00e2f4` + petróleo `#001e27` | Poppins | não | [omie.png](pesquisa/omie.png) |
| [Nibo](https://www.nibo.com.br/) | Azul-marinho `#002d72`, azul `#0072ce`, roxo `#6431e2`, CTA amarelo `#ffe800` | Poppins + Roca (serifada de títulos), Outfit | não | [nibo.png](pesquisa/nibo.png) |
| [Qive](https://qive.com.br/) | Grafite `#1c1c1e`, creme `#fbf4ed`, laranja `#fa4616` | Lexend | não | [qive.png](pesquisa/qive.png) |
| [Clara (fintech)](https://clara.com/pt-br/) | Marinho profundo `#011131`/`#032257`, verde-limão `#86ea63`, azul `#5b9bff` | Inter, DM Sans | sim | [clara-fintech.png](pesquisa/clara-fintech.png) |

### Notas por produto (tom, densidade, padrões de tela, o que parece template)

- **Tributei:** tom comercial e direto ("Hub de Soluções Tributárias para quem opera entre estados", "R$ 15M economizados"). O herói mistura mapa do Brasil verde com cards de alíquota por NCM (print). O site é feito em Elementor/WordPress, com ícones `eicons`. **Cara de template:** sim, um tema Elementor típico com fontes misturadas.
- **LaraTax:** tom de "robô" e superpoder ("1º Robô Tributário do Brasil"). O herói é limpo, mas o mockup é um **dashboard denso**: KPIs em reais, gráficos de barras e tabela (print). As fontes mono (Kode/Fragment Mono) dão um ar "tech". **Cara de template:** pouca; é o mais sóbrio do grupo.
- **ZapTax:** tom casual e de varejo, com emojis nos botões, a assistente virtual "Lana" (foto de atendente com headset) e um modal de tour logo ao abrir (print). Paleta azul/ciano com slate Tailwind padrão. **Cara de template:** alta (Tailwind padrão, foto de banco de imagem, chat flutuante).
- **TaxHub:** tom de consultoria ("Sua empresa paga o imposto certo?", "Diagnóstico gratuito"). Marinho com dourado, foto de escritório escurecida e títulos em caixa alta espaçada (print). **Clichê:** o "dourado premium de escritório de advocacia".
- **IT Works:** tom institucional e de segurança ("Fazemos o difícil para que nossos clientes durmam em paz"). Site escuro com foto de prédio e verde-limão (print). Destaca "+15 milhões de produtos na base própria".
- **Btax:** tom técnico e voltado ao contador ("O software da Reforma Tributária para contadores, advogados tributaristas e consultores"). O herói traz um mockup de relatório com donuts e percentuais (-44,67% / +71,04%) e uma faixa de **prazos obrigatórios em 2026** (print). Paleta petróleo + menta neon. Usa Poppins.
- **Reforma33:** tom de portal ("Plataforma Digital da Reforma Tributária"), com o tema shadcn/ui praticamente sem customização: Inter, slate, azul `#2563eb`, botão de tema claro/escuro e cards ilustrativos com circuitos e hologramas (print). **Cara de template:** a mais alta do grupo.
- **Taxcel:** tom corporativo ("Soluções para Tax que transformam resultados"; "SOC 2 Tipo 2"). Marinho com CTA verde. O mockup mostra o produto TaxSheets, uma grade de módulos (EFD, ECF…) (print). Nasceu como suplemento de Excel (inferência pelo nome TaxSheets).
- **Receita (consumo.tributos.gov.br):** segue o padrão gov.br, com fonte Rawline, Bootstrap, ícones 3D coloridos para cada serviço, foto de pessoas sorrindo e login gov.br (print). Tom institucional ("Acesse gov.br"). É **a referência de autoridade** que o contador já conhece. O produto precisa parecer compatível com ela sem imitá-la.
- **Conta Azul:** tom amigável e de IA ("IA integrada pra facilitar a gestão financeira", com "pra" coloquial). Azul-royal com CTA amarelo. Mostra um dashboard financeiro com cards de valores (print).
- **Omie:** ciano neon sobre petróleo e foto de banco de imagem (print). Tom de "tudo em um só lugar".
- **Nibo:** tom acolhedor ("Simplificamos a rotina de contadores e empresas"). A serifada Roca nos títulos (fato, CSS) humaniza a marca, combinada com recortes de pessoas e badges "+resultados" (print). O público contador é explícito no menu.
- **Qive:** a identidade mais distinta do grupo: grafite, creme e laranja, Lexend e foto editorial quente (print). Mostra que dá para fugir do azul no B2B fiscal.

### Padrões que se repetem (inferência a partir dos prints)

- O herói segue sempre a fórmula "título grande + mockup de dashboard inclinado + 2 CTAs (Agendar demonstração / Teste grátis)".
- O botão flutuante de WhatsApp ou chat aparece em 9 dos 14 prints. Para o contador brasileiro, o WhatsApp é canal de trabalho (a ZapTax vende consulta pelo WhatsApp; a Clara CNT é um assistente de WhatsApp).
- Nenhum site mostra, na home, **base legal citada, versão da tabela ou memória de cálculo**, que são o diferencial do ClaraTributo (ver [GLOSSARY.md](../../GLOSSARY.md)). Btax e LaraTax mostram números finais, não o porquê deles.
- Inter (5 sites) e Poppins (4) dominam. Quase ninguém usa serifa (só a Nibo nos títulos).

---

## 2. Clichês a evitar e territórios livres

### Clichês observados (com prevalência no recorte)

1. **Azul-marinho + verde ou ciano "finanças/tech".** Aparece em Taxcel, Btax, Clara, IT Works, Omie, ZapTax e Conta Azul. É o território mais saturado.
2. **Marinho + dourado "consultoria premium"** (TaxHub).
3. **Tailwind/shadcn sem customização:** slate + azul `#2563eb` + Inter (Reforma33, ZapTax). O usuário reconhece isso como "mais um".
4. **Foto de banco de imagem** (pessoa sorrindo diante do laptop, atendente de headset) em ZapTax, Omie, Qive, Nibo, Conta Azul e Receita.
5. **Mockup de dashboard inclinado com donuts e KPIs decorativos** (Btax, LaraTax, Conta Azul, Taxcel), com gráficos que não dizem nada legível.
6. **Hologramas, circuitos e "IA brilhante"** (Reforma33), além de "robô", "superpoderes" e "1º do Brasil" no texto.
7. **Ícones de balança, calculadora e cifrão**, e o mapa do Brasil verde (Tributei).
8. **Verde-limão ou menta neon como cor de destaque** (Btax, IT Works, Clara). Além de saturado, coincide com a fintech Clara (ver §4).

### Territórios livres (inferência)

- **"Documento" em vez de "dashboard":** usar a linguagem do papel oficial (Diário Oficial, parecer, nota técnica), com serifa de leitura, notas de rodapé, citação de artigo de lei e número de versão. Ninguém no recorte ocupa esse lugar, e ele combina com base legal e memória de cálculo.
- **Calor sem infantilizar:** tons terrosos, papel e tinta. Só a Qive (laranja e creme) se aproxima.
- **Tipografia tabular e mono como identidade:** números alinhados, códigos NCM e cClassTrib em mono. LaraTax e TaxHub usam mono só como detalhe.
- **Prova em vez de promessa:** mostrar na home uma Classificação real, com o artigo da LC 214/2025 e a Versão das tabelas, no lugar de um mockup genérico.
- **Claro como "luz/clareza" literal:** fundo claro quente e muito branco útil. Os concorrentes tendem ao escuro (IT Works, Btax, Clara, Taxcel).

---

## 3. O usuário: rotina e necessidades de UX

### Fatos disponíveis

- **Carteira:** a média vai de cerca de 70 a 114 clientes (CNPJs) por escritório. Os 50% menores atendem em média 46; os 20% maiores, 313 ([PNEC 2017](https://www.contadores.cnt.br/noticias/artigos/2017/09/27/resultados-da-pesquisa-nacional-de-empresas-contabeis-pnec-parte-iii.html); [Panorama do Empreendedorismo Contábil 2023](https://www.robertodiasduarte.com.br/panorama-do-empreendedorismo-contabil-no-brasil-2023-comparativo-entre-maiores-e-menores-escritorios/)). 28% dos escritórios têm até 20 clientes ([Contábeis / HubCount](https://www.contabeis.com.br/noticias/60322/pesquisa-revela-perfil-do-mercado-contabil-e-escritorios-no-pais/)). Conclusão: a **troca rápida entre Empresas atendidas** é uma operação central.
- **Escritórios pequenos e profissionais experientes:** 67,3% dos escritórios têm de 1 a 5 colaboradores e 67,7% dos respondentes atuam há mais de 10 anos ([Cora, Mapa dos Contadores](https://www.cora.com.br/blog/mapa-dos-contadores/)).
- **IA já é rotina:** 78% usam IA ao menos uma vez por semana e 53% todo dia. Mas 62% dizem ter conhecimento básico e 68% não recebem treinamento (IOB + Fenacon + CFC, 393 respondentes, ago/2026, via [Contábeis](https://www.contabeis.com.br/noticias/79067/ia-na-contabilidade-78-dos-profissionais-ja-usam-tecnologia/) e [Ledware](https://www.ledware.com.br/2026/08/31/ia-na-contabilidade-78-profissionais/)). Isso pesa contra a IA como caixa-preta: a sugestão precisa vir com justificativa verificável.
- **Preparo para a reforma:** 57% dos profissionais de escritórios contábeis só "se mantêm informados", sem plano. 56% apontam o cálculo tributário como a área mais afetada. 76% vão aumentar o investimento em tecnologia. A conscientização dos clientes é o ponto mais fraco (23% moderadamente preparados) ([Thomson Reuters, 508 respondentes, 2025](https://www.thomsonreuters.com.br/content/dam/ewp-m/documents/brazil/pt/pdf/white-papers/reforma-tributaria-tax-2025.pdf)). Logo, exportar e explicar o resultado **para o cliente final** do contador é uma necessidade real.
- **Excel segue central:** relatórios costumam ser montados à mão no Excel, com PROCV, SOMASE, filtros e importação de TXT/SPED ([Makro](https://makrosystem.com.br/blog/da-planilha-do-excel-ao-sistema-contabil/), [CEFIS](https://cefis.com.br/curso/excel-para-contadores-2025/3142)). São fontes de fornecedores e cursos, não pesquisas.
- **WhatsApp é canal de trabalho:** ZapTax e Clara CNT vendem o produto pelo WhatsApp (fato, nos sites).
- **Não encontrei** pesquisa brasileira quantitativa sobre uso de vários monitores, atalhos de teclado ou uso em celular por contadores. A pesquisa CFC/FGV "Perfil do Profissional da Contabilidade 2025/2026" cobre o uso de tecnologia, mas os resultados ainda não estavam publicados ([CFC](https://cfc.org.br/noticias/cfc-lanca-pesquisa-para-atualizar-o-perfil-do-profissional-da-contabilidade/)).

### Necessidades de UX derivadas (inferência, a validar com entrevistas)

| Necessidade | Por quê | Implicação |
|---|---|---|
| **Densidade ajustável** | Muitas linhas de Itens por Empresa atendida; uso em desktop durante o expediente | Tabelas compactas por padrão (linha de 32–36 px), com opção confortável; números com `font-variant-numeric: tabular-nums` |
| **Troca de Empresa atendida em 1 gesto** | Carteiras de 46 a 300 CNPJs | Seletor global com busca por CNPJ ou razão social (atalho tipo ⌘K/Ctrl+K); Empresa ativa sempre visível |
| **Vários abas e janelas** | Rotina multitarefa (inferência; sem dado) | Estado na URL (filtros, Empresa, Versão) para abrir em nova aba e compartilhar link |
| **Teclado** | Usuário experiente e repetitivo (classificar lote) | Navegação j/k na tabela, Enter para confirmar Classificação, atalhos documentados (tecla `?`) |
| **Tabelas com filtro, ordenação e seleção em lote** | Classificação e Auditoria em massa | Filtros por estado (sugerida/confirmada), NCM, divergência; ação em lote |
| **Exportação** | Excel é o destino final; o cliente final precisa entender | XLSX/CSV com as mesmas colunas da tela; PDF da memória de cálculo para enviar ao cliente |
| **Rastreabilidade visível** | IA sem treinamento gera desconfiança; responsabilidade é do contador | Todo resultado mostra a **Versão das tabelas**, a base legal (artigo/anexo com link) e quem confirmou e quando |
| **Mobile = consulta, não operação** | Sem dado; inferência pelo uso do WhatsApp | Consulta rápida e Simulação simples responsivas; lote e Auditoria pensados para desktop |
| **Acessibilidade WCAG 2.2 AA** | Exigência do projeto; público com 10+ anos de profissão, possivelmente com perda visual | Contraste 4.5:1 (texto) e 3:1 (componentes), foco visível e não encoberto (2.4.11), alvos ≥ 24×24 px (2.5.8), não depender só de cor para sugerida, confirmada e divergente ([WCAG 2.2](https://www.w3.org/TR/WCAG22/)) |

---

## 4. O nome "ClaraTributo"

### Associações

- **Clara** = clareza, luz, transparência, "às claras", explicação. Também é um nome próprio feminino, o que pode virar persona ("a Clara explica") ou causar ambiguidade com assistentes de IA de nome feminino (Lana da ZapTax, Lara da LaraTax).
- **Tributo** = imposto, mas também homenagem. Soa mais formal e jurídico que "imposto" ou "tax".
- O conjunto promete **tributo explicado**, o que casa com o diferencial de base legal e memória de cálculo.

### Riscos (fatos sobre o uso de "Clara" no setor)

| Marca | O que é | Risco |
|---|---|---|
| [Clara](https://clara.com/pt-br/) (Clara Instituição de Pagamento Ltda, CNPJ 41.538.335/0001-45) | Fintech de cartões corporativos e gestão de despesas; mais de 45 mil empresas; tem um **programa de parceria para contabilidades** e um módulo contábil ([parcerias](https://www.clara.com/pt-br/parcerias/contabilidades), [Startups.com.br](https://startups.com.br/negocios/fintech/clara-se-torna-ip-muda-sede-para-sp-e-quer-brasil-como-maior-mercado/)) | **Alto.** O mesmo público (contador) já recebe o nome "Clara" de uma marca grande e bem financiada (Série C, US$ 100M, print). A identidade dela é marinho + verde-limão. |
| [Clara (Morph) – claracnt.com.br](https://claracnt.com.br/) | "A IA do escritório contábil", um assistente no WhatsApp | **Alto.** Mesmo público, mesma categoria (IA para contador). |
| [Clara-Tax](https://clara-tax.com.br/) | Plataforma com agentes de IA, incluindo um "Robô Fiscal" que analisa XML (NF-e, NFS-e, CT-e) e erros de CST/NCM (fato, via resultado de busca; o site não abriu no robô) | **Muito alto.** Nome quase idêntico ("Clara" + tributo/tax) e funcionalidade que coincide com a **Auditoria** do ClaraTributo. |
| [Contabilidade Clara / ClaraMEI](https://contabilidadeclara.com.br/) | Escritório contábil online com app para MEI | Médio. |
| [Contador AI – "Clara AI"](https://contadorai.ai/) | Assistente tributário com IA para contadores | Alto (mesma categoria). |

- A busca por "claratributo" não trouxe nenhum resultado na web (fato, busca de 19/11/2026). O domínio e o registro **não foram verificados**.
- **Ação recomendada antes de investir na marca:** busca no [INPI](https://busca.inpi.gov.br/) por "Clara" e "ClaraTributo" nas classes 9 (software), 35, 36 e 42 (SaaS), verificação de `claratributo.com.br` no Registro.br e parecer de advogado de PI. Com Clara-Tax e Clara CNT no mesmo nicho, há risco real de oposição ou de confusão de mercado (inferência, não é parecer jurídico).

### Conceitos de identidade derivados

1. **Luz / esclarecer:** de opaco para legível; tipografia como protagonista.
2. **Às claras / transparência:** mostrar o cálculo e a fonte; camadas que se revelam (resultado → memória → lei).
3. **Clara como voz:** uma persona explicadora. É arriscado pela coincidência com Clara CNT e Clara AI, e pela saturação de assistentes femininas.
4. **Tributo como documento:** o tributo vive em textos legais; o produto é o "tradutor" deles.

---

## 5. Três direções de identidade

Todas as fontes são OFL (Google Fonts) e cobrem o português inteiro (Latin/Latin Extended, com acentos e cedilha). Recomenda-se testar `ç ã õ ê º ª` e números tabulares antes de decidir.

### A) "Nota de rodapé": o documento oficial bem diagramado

- **Conceito:** o ClaraTributo como o parecer técnico mais legível do país. Cada resultado parece um documento citável, com título, resultado, memória e nota de rodapé com o artigo da LC 214/2025 e a Versão das tabelas. Ocupa o território "documento" que ninguém usa.
- **Paleta:** papel `#FAF7F0`, tinta `#1B1F24`, grafite `#5A616B`, destaque **vermelho-carimbo** `#B3261E` (só para divergência e chamada), azul-tinta `#1F4E79` para links e base legal. Escuro: `#15171A` / `#ECE7DC`.
- **Tipografia:** títulos em **Source Serif 4** ou **Newsreader**; interface em **IBM Plex Sans**; códigos e números em **IBM Plex Mono** (NCM, cClassTrib, alíquotas).
- **Tom de voz:** preciso, sem adjetivos, sempre com a fonte. Ex.: "cClassTrib 200034 · redução de 60% · LC 214/2025, Anexo VII · tabelas de 01/10/2026".
- **Risco:** pode parecer lento, acadêmico ou "governo". Serifa em tabelas densas cansa (manter serifa só nos títulos). Exige disciplina de conteúdo, porque sem base legal real a estética vira fachada.

### B) "Luz útil": clareza literal, claro e quente

- **Conceito:** o nome levado ao pé da letra. Interface clara, muito espaço útil e uma única cor quente de "luz" que marca **o que mudou ou exige atenção**. O contraste com o mercado escuro (marinho, neon) é imediato.
- **Paleta:** fundo `#FFFDF8`, superfícies `#F4F1EA`, texto `#1E1E1C`, primária **âmbar escuro** `#B45309` (contraste AA em texto sobre claro), apoio âmbar claro `#FCD34D` só em fundos e marcações. Estados semânticos azul `#1D4ED8`, verde `#15803D` e vermelho `#B91C1C`, sempre com ícone e rótulo. Escuro: `#141210` com âmbar `#F59E0B`.
- **Tipografia:** **Instrument Sans** ou **Schibsted Grotesk** (títulos e UI) + **JetBrains Mono** (códigos). Alternativa de máxima legibilidade: **Atkinson Hyperlegible Next**.
- **Tom de voz:** explicador e próximo, sem gírias: "Este item mudou de alíquota em 2027. Veja por quê."
- **Risco:** âmbar e amarelo lembram "alerta" e podem passar urgência constante. Amarelo tem contraste baixo (nunca usar em texto). Proximidade com o CTA amarelo de Conta Azul e Nibo. "Clareza" é uma promessa genérica, que precisa da execução (rastreabilidade) para não virar slogan.

### C) "Planilha que pensa": ferramenta profissional densa

- **Conceito:** respeito ao especialista. Parece uma ferramenta de trabalho (como um bom editor de código ou terminal financeiro), não um site de marketing: alta densidade, teclado primeiro, números tabulares e cor só para dados. Conversa com o contador que vive no Excel.
- **Paleta:** neutros frios `#F7F8FA` / `#0F1115`, texto `#1A1D23`, primária **verde-petróleo** `#0F766E` (afasta-se do verde-limão da Clara e da menta da Btax), dados semânticos com escala acessível e daltônico-segura. O modo escuro é cidadão de primeira classe (sessões longas).
- **Tipografia:** **Inter** com `tabular-nums` e `cv11` ou **Geist** + **Geist Mono**/**JetBrains Mono**. Alternativa mais característica: **IBM Plex Sans Condensed** nas tabelas.
- **Tom de voz:** seco e operacional. "312 Itens · 47 sugeridos · 3 divergentes". Atalhos à mostra.
- **Risco:** é o mais próximo do clichê "SaaS Tailwind" (Inter, neutros, uma cor), então a diferenciação vem só da execução. Pode intimidar o contador menos digital (62% com conhecimento básico de IA). Petróleo fica perto do ciano da Omie e do petróleo da Btax.

### Comparativo rápido (inferência)

| | A Nota de rodapé | B Luz útil | C Planilha que pensa |
|---|---|---|---|
| Diferenciação no mercado | alta | média-alta | baixa-média |
| Reforça base legal e rastreabilidade | muito | médio | médio |
| Densidade de tabela | média | média | alta |
| Risco de "cara de template" | baixo | médio | alto |
| Afasta da fintech Clara | sim | sim | parcial |

**Recomendação (inferência):** combinar **A** (marca, páginas públicas, memória de cálculo e PDFs exportados) com a densidade e o teclado de **C** dentro do painel, para que a identidade venha do documento e a usabilidade da ferramenta. Antes de qualquer investimento em logo, resolver o risco do nome (§4).

---

## Fontes

Sites (homes e CSS, 19/11/2026): [Tributei](https://tributei.net/), [LaraTax](https://laratax.com.br), [ZapTax](https://zaptax.com.br/), [TaxHub](https://taxhubfiscal.com.br/), [IT Works](https://itworks.com.br/), [Btax](https://www.btax.com.br/), [Reforma33](https://reforma33.com.br/), [Taxcel](https://taxcel.com.br/), [Receita – consumo.tributos.gov.br](https://consumo.tributos.gov.br/), [Conta Azul](https://contaazul.com/), [Omie](https://www.omie.com.br/), [Nibo](https://www.nibo.com.br/), [Qive](https://qive.com.br/), [Clara](https://clara.com/pt-br/), [Clara CNT](https://claracnt.com.br/).

Pesquisas e artigos: [Thomson Reuters – Reforma tributária 2025, equipes tributárias](https://www.thomsonreuters.com.br/content/dam/ewp-m/documents/brazil/pt/pdf/white-papers/reforma-tributaria-tax-2025.pdf) · [Contábeis – IA na contabilidade (IOB/Fenacon/CFC)](https://www.contabeis.com.br/noticias/79067/ia-na-contabilidade-78-dos-profissionais-ja-usam-tecnologia/) · [Cora – Mapa dos Contadores](https://www.cora.com.br/blog/mapa-dos-contadores/) · [PNEC 2017](https://www.contadores.cnt.br/noticias/artigos/2017/09/27/resultados-da-pesquisa-nacional-de-empresas-contabeis-pnec-parte-iii.html) · [Panorama do Empreendedorismo Contábil 2023](https://www.robertodiasduarte.com.br/panorama-do-empreendedorismo-contabil-no-brasil-2023-comparativo-entre-maiores-e-menores-escritorios/) · [Contábeis – perfil do mercado contábil](https://www.contabeis.com.br/noticias/60322/pesquisa-revela-perfil-do-mercado-contabil-e-escritorios-no-pais/) · [CFC – Perfil do Profissional 2025/2026](https://cfc.org.br/noticias/cfc-lanca-pesquisa-para-atualizar-o-perfil-do-profissional-da-contabilidade/) · [Startups.com.br – Clara se torna IP](https://startups.com.br/negocios/fintech/clara-se-torna-ip-muda-sede-para-sp-e-quer-brasil-como-maior-mercado/) · [W3C – WCAG 2.2](https://www.w3.org/TR/WCAG22/).
