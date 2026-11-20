// Dados das três opções de marca do Conferai (issue #11). Os SVGs ficam em <slug>/*.svg; aqui ficam paleta, texto e testes.
export const opcoes = [
  {
    slug: "remissao",
    status: "Arquivada em 2026-11-19: alternativa descartada, mantida como registro.",
    nome: "Remissão",
    numero: 1,
    conceito:
      "A marca é a nota de rodapé: uma palavra em serifa de leitura com o filete que separa o texto da sua base legal.",
    familias: { titulo: "Newsreader", ui: "IBM Plex Sans", mono: "IBM Plex Mono" },
    fontesUrl:
      "https://fonts.googleapis.com/css2?family=Newsreader:opsz,wght@6..72,400..700&family=IBM+Plex+Sans:wght@400;500;600&family=IBM+Plex+Mono:wght@400;500&display=swap",
    paleta: {
      claro: {
        papel: "#FAF7F0",
        superficie: "#F1EDE2",
        tinta: "#1B1F24",
        grafite: "#565D66",
        borda: "#7F848A",
        destaque: "#1F4E79",
        nota: "#1F4E79",
        carimbo: "#B3261E",
      },
      escuro: {
        papel: "#15171A",
        superficie: "#1E2125",
        tinta: "#ECE7DC",
        grafite: "#A9AFB7",
        borda: "#6D737B",
        destaque: "#8DB4DD",
        nota: "#8DB4DD",
        carimbo: "#F2877E",
      },
    },
    icone: {
      claro: { fundo: "#1F4E79", sobre: "#FAF7F0", destaque: "#FAF7F0" },
      escuro: { fundo: "#15171A", sobre: "#ECE7DC", destaque: "#8DB4DD" },
    },
    guias: {
      horiz: [
        ["linha de base", 1560],
        ["altura-x", 510],
        ["ascendente", 72],
      ],
      vert: [],
      pad: 1160,
      fonte: 240,
    },
    ai: 'Não há destaque no "ai": quem marca é o filete, que fica alinhado à margem esquerda como nos documentos, com um terço da largura da palavra.',
    racional: [
      "Serifa de leitura (Newsreader) em minúsculas: a palavra lê como título de documento, território que a pesquisa de identidade aponta como livre; só a Nibo usa serifa, e só nos títulos.",
      "O filete de nota de rodapé liga a marca ao princípio 1 do PRODUCT.md (base legal sempre visível). Ele usa o azul-tinta, a mesma cor reservada à base legal no produto.",
      'O símbolo é o "c" com o filete. Na exportação em PDF o mesmo filete separa o resultado da nota, então a marca e o documento falam a mesma língua.',
    ],
    grade: [
      "Unidade: 1/2000 de em da Newsreader (opsz 72, peso 600). Linha de base em y=1560, altura-x 1050, ascendente 1488.",
      "Espaçamento: avanços da fonte com ajuste por par (co −10, nf −20, fe −30, ra −10, ai −10).",
      "Filete: 300 abaixo da linha de base, 56 de espessura (cerca de um quarto do traço do n), largura de um terço da palavra, começando 40 dentro da margem esquerda.",
      "Os contornos vêm da fonte (OFL) pelo script ferramentas/extrair-contornos.py; filete, símbolo e ícone são geometria escrita à mão.",
    ],
    riscos: [
      "Pode parecer jornal ou governo. A serifa só vai na marca e nos títulos; a interface do painel segue a sans.",
      'O "c" com o filete embaixo pode ser lido como cursor de terminal (c_) em tamanho pequeno.',
      "O logotipo usa letras de uma fonte pública: o que torna a marca própria é o filete e o símbolo, não o desenho das letras.",
      'A serifa fina perde definição em 16 px; por isso o favicon engrossa o "c" por contorno e usa filete de 170 unidades.',
    ],
  },
  {
    slug: "carimbo",
    status:
      "Aprovada pelo Douglas em 2026-11-19. Vira a seção de marca do DESIGN.md (issue #12); a nota de passagem está em passagem-issue-12.md.",
    usoCarimbo: "igual à marca; divergência fica para a #12",
    usoDestaque: "marca (ponto do i e moldura)",
    nome: "Carimbo",
    numero: 2,
    conceito:
      "Um carimbo de conferido: letras de traço único e ponta reta, com o ponto do i em tinta de carimbo e uma moldura de cartório como símbolo.",
    familias: { titulo: "Literata", ui: "Atkinson Hyperlegible Next", mono: "JetBrains Mono" },
    fontesUrl:
      "https://fonts.googleapis.com/css2?family=Literata:opsz,wght@7..72,400..700&family=Atkinson+Hyperlegible+Next:wght@400..700&family=JetBrains+Mono:wght@400;500&display=swap",
    paleta: {
      claro: {
        papel: "#F6F2E9",
        superficie: "#ECE6D9",
        tinta: "#231E1A",
        grafite: "#5B524A",
        borda: "#857B71",
        destaque: "#B1361A",
        nota: "#2F4B62",
        carimbo: "#B1361A",
      },
      escuro: {
        papel: "#1B1714",
        superficie: "#26211D",
        tinta: "#F0E9DC",
        grafite: "#B2A89B",
        borda: "#7A7065",
        destaque: "#F08A6C",
        nota: "#8FB3CF",
        carimbo: "#F08A6C",
      },
    },
    icone: {
      claro: { fundo: "#231E1A", sobre: "#F6F2E9", destaque: "#E0542F" },
      escuro: { fundo: "#0F0C0A", sobre: "#F0E9DC", destaque: "#F08A6C" },
    },
    guias: {
      horiz: [
        ["linha de base", 160],
        ["altura-x", 60],
        ["ascendente", 10],
      ],
      vert: [],
      pad: 108,
      fonte: 22,
    },
    ai: 'O "ai" é marcado pelo ponto do i em vermelho-tijolo, o único toque de cor do logotipo. A palavra continua inteira e em uma só tinta.',
    racional: [
      "Traço único de 16 com ponta reta (butt), sem serifa: lê como carimbo e como letreiro de repartição, e contrasta com a serifa dos documentos exportados.",
      'A moldura de filete duplo é a do carimbo de cartório ("recebido", "conferido"). Com o "c" dentro, o símbolo funciona como selo no PDF e como ícone no painel.',
      'Vermelho-tijolo (#B1361A) é cor de tinta de carimbo e fica fora do azul-marinho e do verde-menta de "finanças" que a pesquisa registrou como saturados.',
    ],
    grade: [
      "Altura-x 100 (y 60 a 160), ascendente até y 10, traço 16, pontas retas, cantos em esquadro.",
      "Círculos têm raio de eixo 42 (raio externo 50); c e e abrem a ±42°; a e o são círculos; n, r e f usam raios de 34, 36 e 32.",
      "Espaçamento: vão de 14 entre redondas, 16 entre redonda e haste; cada letra nasce na origem de um grupo e é deslocada por translate.",
      "Símbolo: moldura de 180 com filete de 8 e filete interno de 4 (vão de 8); o c é o do logotipo a 0,95x, deslocado 4 para a direita pela abertura.",
      "Favicon: grade própria de 16 px (filete de 2 em cheio, c de eixo 4 e traço 2) para a borda cair no pixel; é o mesmo desenho, sem o filete interno.",
    ],
    riscos: [
      "O vermelho-tijolo da marca é quase a cor de divergência do produto. Divergente nunca pode depender só de cor: ícone e rótulo sempre (PRODUCT.md, princípio 2). Se a opção for escolhida, a cor de divergência precisa de decisão à parte.",
      "Uma versão anterior desta opção usava um anel aberto com um ponto: foi descartada porque o símbolo do Confer é um anel e a Contabilizei termina o nome com um ponto colorido.",
      '"c" dentro de moldura é um monograma comum; a distinção está na moldura dupla e no ponto do i.',
      "Geometria sem serifa lembra muitas marcas de fonte geométrica; o ponto do i e a moldura carregam a diferença.",
    ],
  },
  {
    slug: "razao",
    status: "Arquivada em 2026-11-19: alternativa descartada, mantida como registro.",
    nome: "Razão",
    numero: 3,
    conceito:
      'O livro-razão: letras em células monoespaçadas e o duplo traço de total contábil sob o "ai", o sinal de que a conta fechou.',
    familias: { titulo: "Source Serif 4", ui: "Source Sans 3", mono: "Source Code Pro" },
    fontesUrl:
      "https://fonts.googleapis.com/css2?family=Source+Serif+4:opsz,wght@8..60,400..700&family=Source+Sans+3:wght@400;500;600&family=Source+Code+Pro:wght@400;500&display=swap",
    paleta: {
      claro: {
        papel: "#F2F3EC",
        superficie: "#E7E9DF",
        tinta: "#14202A",
        grafite: "#4F5B65",
        borda: "#76827F",
        destaque: "#2D5E4C",
        nota: "#29557A",
        carimbo: "#A4262C",
      },
      escuro: {
        papel: "#111A1D",
        superficie: "#1A2427",
        tinta: "#E4E9E2",
        grafite: "#A3B0B3",
        borda: "#5F7073",
        destaque: "#86C2A9",
        nota: "#8DB8DA",
        carimbo: "#F28C90",
      },
    },
    icone: {
      claro: { fundo: "#2D5E4C", sobre: "#F2F3EC", destaque: "#F2F3EC" },
      escuro: { fundo: "#111A1D", sobre: "#E4E9E2", destaque: "#86C2A9" },
    },
    guias: {
      horiz: [
        ["linha de base", 160],
        ["altura-x", 60],
        ["ascendente", 17],
      ],
      vert: [76, 152, 228, 304, 380, 456, 532],
      pad: 88,
      fonte: 18,
    },
    ai: 'O "ai" ganha o duplo traço de total contábil sob as duas últimas células. A palavra não se parte nem muda de cor: só o traço a assina.',
    racional: [
      "Monoespaçada com serifas retas: números, NCM e cClassTrib são a identidade (a pesquisa aponta a tipografia tabular como território livre) e as oito letras caem em oito células, o ritmo de coluna do painel.",
      'O duplo traço é o sinal de total no livro-razão: valor apurado e conferido. Ele marca o "ai" sem destacar uma sílaba por cor.',
      "Verde-razão escuro (#2D5E4C), papel de livro e vermelho só para divergência; longe do verde-limão da Clara e da menta da Btax.",
    ],
    grade: [
      "Oito células de 76 de largura; altura-x 100 (y 60 a 160); traço 14; serifas retas de espessura do traço.",
      "Redondas são elipses de raio 28 por 43; n e r usam arcos de 18×33 e 32×37; a é desenhado em curvas cúbicas com a barriga em arco 21×20.",
      "Duplo traço: duas barras de 5 com vão de 5, sob as células 7 e 8 (x 466 a 602), em y 182 e 192.",
      "Símbolo: bloco de 200 com raio 22, c a 1,1x e duas barras de 8 com vão de 8 sob ele.",
    ],
    riscos: [
      "Pode parecer ferramenta de desenvolvedor ou terminal, e afastar o contador menos digital (62% com conhecimento básico de IA, PRODUCT.md).",
      "Monoespaçada em tamanho pequeno é larga: no cabeçalho de 28 px as letras ficam menores que as das outras opções.",
      'O duplo traço sob "ai" pode ser lido como link sublinhado.',
      'O verde fica perto do verde de "finanças" e da Tributei (verde-bandeira); a escuridão e o tom de papel ajudam, mas não eliminam.',
    ],
  },
];

export const colisoes = [
  [
    "Confer (confer.to), assistente de IA do criador do Signal",
    "Visto em 19/11/2026: símbolo é um anel (círculo vazado) e o nome em sans. A Opção 2 foi redesenhada para sair do anel; nenhuma das três usa círculo vazado como símbolo. A colisão do nome continua como risco jurídico, não visual.",
  ],
  [
    "Contabilizei (contabilizei.com.br)",
    'Visto na home: wordmark azul-marinho em sans arredondada, ponto ciano ao fim ("Contabilizei."). A Opção 2 usa um ponto colorido, mas dentro do i, em tijolo e em letras de traço fino: distinto, com risco baixo a médio por ser o mesmo recurso. Opções 1 e 3 não têm ponto.',
  ],
  [
    "Contabilizaí (contabilizai.com, portal de notícias)",
    'Visto na home: wordmark em caixa-alta condensada com "AÍ" aparentemente em azul. Destacar o "ai" por cor teria colidido; por isso as três opções marcam o "ai" por traço (filete, ponto, duplo traço), não por cor. Captura em baixa resolução: conferir a cor do "AÍ" no logo oficial.',
  ],
  [
    "Concorrentes da pesquisa (14 prints em docs/design/pesquisa)",
    'Símbolos vistos: Btax (monograma angular), Clara (círculo com estrela), IT Works (losango), Nibo (três pontos), Reforma33 (livro aberto), Taxcel (barras coloridas), TaxHub (hexágono), Tributei (nuvem), ZapTax (check com listras), Receita (etiqueta com check). Conta Azul, LaraTax e Qive: só texto. Nenhum se parece com "c" com filete, moldura com "c" ou bloco com "c" e duplo traço.',
  ],
];

export const naoVerificado = [
  'Busca figurativa no INPI (marca mista) e busca fonética por "conferai": só a busca do nome por radical foi feita na pesquisa de nome; não há parecer jurídico.',
  "Lojas de apps (App Store, Google Play) e busca por imagem: nenhum ícone foi comparado; só os prints da pesquisa e as homes do Confer, da Contabilizei e da Contabilizaí.",
  "Clara-Tax não abriu para o robô na pesquisa de identidade e ficou sem print; o logotipo oficial da Contabilizaí foi visto só numa captura pequena.",
  "Legibilidade real em dispositivos: os ícones foram vistos em captura de navegador, não em iOS, Android ou numa aba de navegador real.",
  "Nada foi testado com contadores.",
];
