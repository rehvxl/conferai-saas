# Pesquisa: marca, concorrência, parcerias e provas de confiança

Coleta feita em 20/11/2026, com WebSearch e leitura de páginas públicas. Complementa `docs/research/mercado-e-hostinger.md` (mercado e preços) e `docs/design/pesquisa-identidade.md` (cores, tipografia e três direções). Não repete o que já está lá; onde os fatos mudaram ou se contradizem, o texto diz.

Legenda: **fato** = lido na fonte citada; **relato** = vem de notícia ou de busca, não da fonte primária; **não verificado** = não consegui confirmar; **inferência** = conclusão minha. Preços e datas de evento mudam; confira antes de decidir.

---

## Resumo para decisão

1. **Promessa.** A categoria promete "o software da Reforma" (Btax), "a única plataforma" (Reforma33), "resultado garantido" (Systax) e "o maior ecossistema" (Alterdata). Nenhum mostra, na home, a base legal e a Versão das tabelas de um resultado. O território "o porquê de cada resultado" continua sem concorrente direto (fato da home, inferência de posicionamento).
2. **Clichês a evitar.** Superlativo, "referência técnica", "tecnologia global e expertise local", "inteligência fiscal", assistente com nome e foto (Systax, ZapTax, LaraTax), contagem regressiva, "resultado garantido", "revolucionar".
3. **Marca séria sem cara de banco ou gov.br.** O caminho que aparece nas referências é: tipografia própria para leitura de dados (Nubank), símbolo abstrato em vez de bandeira ou emblema (Jusbrasil abandonou uma marca de bandeira porque parecia órgão público; Asaas trocou as asas literais) e forma com significado (Projuris). Caixa (nov/2026) mostra o risco de uma troca de logo gerar memes e leitura de "governo".
4. **Canais grátis existem, mas são de integração.** Omie, Nibo e Domínio aceitam entrar como parceiros sem custo declarado, e o preço real é o compromisso técnico. A Conta Azul encerrou as comissões para novas indicações em 2026 (fato, Central de Ajuda). Ou seja, comissão por indicação de ferramenta fiscal está encolhendo.
5. **Eventos de 2026 quase todos já passaram** (Expo Contábil em março, Ibracon em junho, Congresso Fenacon em 6/8, Synergy em 30/9 a 1/10, CONBCON em 21 a 25/9). A exceção é a turnê "Reforma Tributária pelo Brasil" (Fenacon com CFC, de junho a dezembro de 2026, relato). Decisão de patrocínio é para 2027: confirmar datas e preços com cada organizador.
6. **Selo LGPD não existe.** A ANPD não credencia entidade para emitir selo (nota de 2023, relato) e a certificação prevista na LGPD segue sem regulamentação (contribuição do CNPD à agenda regulatória de 2026, relato). Qualquer "certificado LGPD" à venda é produto comercial. Não usar.
7. **ISO 27001 é o selo que custa.** A Omie obteve ISO/IEC 27001:2022 e 27017 em 2025, auditadas pela QMS Certification (fato, blog e central de segurança da Omie; relato da imprensa). Para o Conferai é decisão de caixa, não de marca; custo não verificado.
8. **Transparência é o selo que custa pouco.** Publicar a fonte oficial de cada tabela, o oráculo de testes e o histórico de Versões das tabelas é o que nenhum concorrente faz e não depende de auditoria paga (inferência, a partir de `pesquisa-identidade.md` §1).
9. **Correção ao que já está no repositório.** O README do repositório da calculadora oficial pede **Java 25** (fato, README em 20/11/2026), não Java 21 como diz `mercado-e-hostinger.md`. A licença MIT está confirmada (fato, aba "Resources" do GitHub). O repositório tem 10 commits na branch `main` (fato).

---

## Concorrência e clichês

### Promessa, prova social e preço na home (fatos das páginas, 20/11/2026)

| Produto | Promessa principal (H1 ou lead) | Prova social usada | Preço público | Observação |
|---|---|---|---|---|
| [Btax](https://www.btax.com.br/) | "O software da Reforma Tributária para contadores, advogados tributaristas e consultores" | Contadores de números próprios: "+600 empresas analisadas", "+R$ 4 bi em impostos lidos", "+4.558 NCMs classificadas automaticamente" | Não ("Agendar demonstração gratuita") | Contagem regressiva com datas de 31/07/2026 e 03/08/2026, já passadas em 20/11/2026. O fetch mostrou "--", então pode ser falha de renderização; confirmar antes de usar como exemplo. Afirma usar telas reais no hero, em vez de mockup (afirmação dela). |
| [Reforma33](https://reforma33.com.br/) | "Reforma Tributária 2033" com subtítulo sobre CST-IBS/CBS e cClassTrib pela LC 214/2025 | Nenhuma visível na home | Página `/pricing` existe; valores não extraídos | Usa "A única plataforma desenvolvida 100% para a nova legislação" e "Precisão Jurídica". Ferramentas separadas: classificador, lote e calculadora. |
| [Systax](https://www.systax.com.br/) | "Tecnologia global e expertise local para transformar complexidade fiscal em inteligência estratégica" | Vertex: "45+ anos", "195 países", "60% da Fortune 500" | Não | Selo "Resultado Garantido" no cabeçalho. Chat com assistente de nome próprio ("Livia") e foto. Whitepaper "Navegando pela Reforma Tributária" como isca. |
| [Sovos](https://sovos.com/pt-br/) | "Do compliance fiscal à identidade validada, confiança comprovada em toda a jornada" | "Confiável pelas melhores empresas do mundo, incluindo metade da Fortune 500"; logos de grandes marcas | Não ("Entre em contato") | "Quase 100 especialistas em regulamentação" e "19 mil jurisdições". Isca: "Interactive Tax Reform Assessment". |
| [Alterdata Contábil](https://www.alterdata.com.br/contabil) | "O maior e mais completo ecossistema contábil do Brasil!" | "65 mil clientes ativos", "1 milhão de usuários", "R$ 9 bilhões em NF emitidas por mês" | Sim, por pacote: Contábil Grátis, First, Fit, Master 37 | Campanha de Black Friday e "FUJA DA GAMBIARRA". Pacote gratuito existe (fato). Não é a home da Reforma. |
| [Questor](https://blog.questor.com.br/reforma-tributaria-questor/) (blog) | "O sistema Questor está preparado para a Reforma Tributária?" | Pesquisa com 1.500 clientes, "repercutida pela revista VEJA" | Não publicado no blog | Usa pesquisa própria como conteúdo. Recursos anunciados: Área de Trabalho da Reforma, simulador com motor do SERPRO. Não verifiquei o produto em si (fonte de divulgação do fabricante). |
| [Contabilizei](https://www.contabilizei.com.br/reforma-tributaria/artigo/contabilizei-lanca-calculadora-da-reforma-tributaria/) | "Descubra em segundos quanto você pode pagar de imposto!" (calculadora gratuita) | "Maior escritório de contabilidade do Brasil, com mais de 100 mil clientes" (texto do portal de apoio, auto-declarado) | Calculadora gratuita | Compara regime atual com 2027 e 2028 para prestadores de serviço PJ e micro e pequenas empresas; oferece "contador especializado" grátis. A exclamação do título é proibida pelo tom do Conferai (`PRODUCT.md`). |
| [Omie (parceria contador)](https://www.omie.com.br/parceria-contador/) | "Impulsione a produtividade de sua operação e transforme seu jeito de fazer contabilidade" | "+200K clientes", "+25K contadores", "+R$ 40 bi em notas por mês", "4% do PIB brasileiro" (auto-declarado), depoimentos nomeados de contadores em vídeo | Programa de parceria; ERP "subsidiado" ou gratuito, conforme a fonte | Usa "revolucionar" na página. Tem ISO 27001 (2025). É a referência de prova social nominal, que o Conferai não tem ainda. |

Não extraí cores e tipografia de Systax, Sovos, Alterdata, Domínio, Questor e Contabilizei nesta rodada. As de Tributei, LaraTax, ZapTax, TaxHub, IT Works, Btax, Reforma33, Taxcel, Receita, Conta Azul, Omie, Nibo, Qive e Clara estão em `pesquisa-identidade.md` §1.

### Clichês verbais (com onde aparecem)

| Clichê | Onde aparece | Por que evitar no Conferai |
|---|---|---|
| "O maior / o mais completo" | Alterdata, Contabilizei ("maior escritório") | Número sem fonte; o Conferai não tem clientes ainda. |
| "A única plataforma" | Reforma33 | Afirmação de exclusividade impossível de checar. |
| "Referência técnica" | Btax | Autoafirmação. Substituir por fonte: "Base: Calculadora da Receita, código MIT". |
| "Tecnologia global, expertise local" | Systax | Vago; é o mesmo texto de qualquer fornecedor de ERP. |
| "Inteligência fiscal / estratégica" | Systax, Sovos | Vocabulário genérico de software. "Inteligente" já está na lista de banidos do `PRODUCT.md`; "inteligência" deveria entrar. |
| "Resultado garantido" / "sem erro" | Systax | Contradiz o princípio 3 de `PRODUCT.md`. |
| "Automatize. Simplifique. Tenha conformidade." | Systax | Tríade sem conteúdo. |
| "Revolucionar", "descubra em segundos", "Simples assim" | Omie, Contabilizei | Superlativo, exclamação e promessa de velocidade sem medição. |
| "Fuja da gambiarra" | Alterdata | Agressivo com o concorrente; a categoria é conservadora. |
| "Confiável pelas melhores empresas do mundo" | Sovos | Logos de Fortune 500 não são do público do Conferai. |
| "Enquanto outros correm, você já está pronto" | Systax | Medo e comparação; o público de 10+ anos de profissão reage mal a isso (inferência). |
| Contagem regressiva para prazo | Btax | Urgência é legítima se for um fato com data e fonte (ex.: Programa de Conformidade da Receita, que começa em 2027); contagem decorativa não é. |

### Clichês visuais (com onde aparecem)

- **Dashboard inclinado com percentuais e donuts** (Btax, Conta Azul, LaraTax; já em `pesquisa-identidade.md`). O Btax mostra telas reais, o que é melhor que mockup, mas o hero continua no padrão "número grande + gráfico".
- **Logos de grandes empresas em cinza** (Sovos, Systax com Vertex). Sinaliza escala de corporação, não de escritório pequeno.
- **Assistente de chat com foto e nome** (Systax "Livia", ZapTax "Lana", Clara). Já descartado pelo `PRODUCT.md`.
- **Azul com CTA contrastante e tipografia Inter/Poppins**, ou shadcn sem customização (Reforma33, ZapTax).
- **Circuitos, hologramas e "IA brilhante"** (Reforma33; já em `pesquisa-identidade.md`).
- **Foto de banco de imagem** (Omie, Alterdata, Sovos com ilustração de nuvem).

### Territórios que ninguém ocupa na home (inferência)

1. **Mostrar a fonte antes do número.** Nenhuma home mostra "Classificação → artigo da LC 214 → Versão da tabela". Btax e LaraTax mostram o número final.
2. **Texto sem superlativo e com prazo verificável.** A fala "conforme a tabela de 01/10/2026" vale mais que "o maior".
3. **Preço público e limites declarados.** ZapTax publica preço, Btax não, Systax e Sovos não. Um Plano Gratuito com limites escritos é raro na categoria; Alterdata tem o "Contábil Grátis", mas é um ERP, não um classificador.

---

## Referências de marca

Foco no que as marcas fizeram e no porquê, com fonte. Não copiar; usar como régua.

| Marca (setor) | O que fez | O que aprender | Fonte |
|---|---|---|---|
| **Nubank** (fintech, 2026) | Brand refresh: manteve o símbolo (refinado, sem substituir) e criou a primeira fonte própria, Nu Sans (32 variações; Display e Text). A Text é para extratos e saldos, com métricas próximas à anterior, para trocar sem quebrar layout. Desenvolvida em 14 meses com a Blackletra. | Tipografia de leitura de dados como investimento de marca. O símbolo não precisou mudar para parecer mais sério. | [Blog Nubank, Brand Refresh](https://blog.nubank.com.br/brand-refresh-como-renovamos-a-identidade-visual-do-nubank/); [Alta Renda, Nu Sans](https://altarendablog.com.br/2026/03/13/nubank-lanca-nu-sans-nova-tipografia-proprietaria-promete-mais-seguranca-e-melhor-leitura-no-app/). **Divergência de data:** março ou junho de 2026; não confirmei qual é o anúncio oficial. |
| **Neon** (banco digital, 2025) | Nova identidade com a agência anacouto: azul como "bem-estar financeiro", legibilidade e luminosidade; saiu do tom de startup para algo mais mainstream. | Clareza como atributo de marca. É consumidor, então o tom é outro. | [Designers Brasileiros](https://designersbrasileiros.com.br/nova-identidade-banco-neon/) (relato, cerca de 13 meses) |
| **Asaas** (pagamentos para PMEs, março 2026) | Trocou as asas literais por um elemento gráfico abstrato, com azul institucional refinado e nova tipografia; tagline "Da gestão à evolução". Campanha nacional com celebridades. | Abstrair um símbolo que prometia algo literal. A campanha de TV é cara e não é para o Conferai agora. | [Blog Asaas](https://blog.asaas.com/release/rebranding-asaas/); [Ana Couto, case](https://anacouto.com.br/en/cases/asaas/); [Mundo do Marketing](https://mundodomarketing.com.br/asaas-apresenta-nova-fase-de-marca-com-campanha-e-meta-bilionaria) (campanha: relato) |
| **Stone** (pagamentos, 2023 ou mais recente) | Rebranding com a FutureBrand, saiu da imagem de "maquininha" para "banco de quem empreende"; logotipo de formas encaixadas em círculo e paleta ampla. | Mudança de posicionamento sem trocar de setor. Serve de aviso: a imprensa cobriu como "abandono" da imagem antiga. | [Mundo do Marketing](https://mundodomarketing.com.br/stone-apresenta-nova-identidade-visual-e-reforca-posicionamento-como-ecossistema-financeiro). Fonte "Sharon Sans" aparece só em site de design system e **não verificada**. |
| **Projuris** (jurídico, 2021) | Trocou o martelo por uma letra P; uma seta a 45° destaca "inconformismo" (um dos valores), círculos representam "completude e fluidez". | Forma com significado explicado. Serve para o Conferai com a "nota de rodapé" ou o "ponto de auditoria". | [Acontecendo Aqui](https://acontecendoaqui.com.br/propaganda/projuris-reposiciona-marca-e-lanca-nova-identidade-visual/) |
| **Jusbrasil** (jurídico) | Descartou a segunda marca, de bandeira, porque "deixava as pessoas achando que a empresa era uma instituição do governo" (fato, texto da própria empresa). Símbolo atual em cores do Brasil, em forma ascendente, com elementos para usuários, advogados e informação. Identidade de 2015 segundo o próprio site; design system Farol. | **O erro a não repetir:** cores e forma de bandeira fazem parecer órgão público. Um símbolo com cores nacionais é arriscado para o Conferai. | [Jusbrasil, história da marca](https://www.jusbrasil.com.br/artigos/a-historia-do-jusbrasil-e-de-sua-nova-marca/268539228) |
| **Caixa** (banco público, novembro 2026) | Novo logotipo com a Tátil Design; troca em toda a rede até 2030. Repercussão: "memes e opiniões mistas". | Contraexemplo. Marca de Estado que muda para parecer moderna vira alvo de piada. Não copiar nada dela. | [Agência Brasil](https://agenciabrasil.ebc.com.br/economia/noticia/2026-11/caixa-apresenta-nova-identidade-visual-apos-quase-30-anos); [Estado de Minas](https://www.em.com.br/economia/2026/11/amp/7535793-web-reage-a-rebranding-da-caixa-nova-logo-gera-memes-e-opinioes-mistas.html) |

**Lacunas.** Não pesquisei nesta rodada marcas de dados e bureaus (Serasa, Quod e similares) nem software de escritório contábil com identidade própria recente. Se o Douglas quiser essa referência, é uma busca nova.

**Regra prática para "sério sem parecer banco ou gov.br"** (inferência, a partir das referências acima):
- Tipografia de leitura própria ou uma família de peso para números e códigos. Não usar a fonte padrão do gov.br (Rawline), nem Inter com azul de shadcn.
- Símbolo abstrato, sem bandeira, sem brasão, sem verde-amarelo como cor principal (Jusbrasil).
- Cor de atenção só para o que muda ou diverge, não de marca (já decidido no `DESIGN.md`).

---

## Parcerias e canais

Legenda de custo: **Gratuito** = condição pública de entrada sem pagamento; **Contratação** = envolve preço, comissão ou compromisso técnico (decisão do Douglas); **Não publicado** = não encontrei preço.

### Conselhos e entidades

| Entidade | O que oferece (fato) | Como entrar | Custo | Link |
|---|---|---|---|---|
| **CFC** (Conselho Federal de Contabilidade) | Parceria com Receita e Fenacon para capacitar contadores na reforma (40 h, aulas a partir de abril de 2026, relato). Em 10/11/2026 entregou nove propostas à Receita. | Não há canal de fornecedor identificado; é órgão de classe. Caminho: contato institucional e participação em consultas públicas. | Não publicado | [CFC, nove propostas](https://cfc.org.br/noticias/cfc-e-fenacon-entregam-a-receita-nove-propostas-para-a-reforma-tributaria/); [Parceria de capacitação](https://crcms.org.br/cfc-fenacon-e-receita-federal-firmam-parceria-para-capacitar-contadores-na-implementacao-da-reforma-tributaria/) |
| **Receita Federal, Programa de Conformidade 2027** | Apresentado em 11/11/2026, com CFC e Fenacon. Prevê correção preventiva sem multa durante a transição e um canal de dúvidas rápidas a ser desenvolvido com CFC e Fenacon (relato em parte; a nota oficial está no gov.br). | Não é canal comercial; é a referência de regra que o produto precisa explicar. | Gratuito (é do governo) | [Ministério da Fazenda, nota de 11/11/2026](https://www.gov.br/fazenda/pt-br/assuntos/noticias/2026/novembro/receita-federal-e-orgaos-parceiros-detalham-proximos-passos-da-reforma-tributaria) |
| **Fenacon** (federação) e **Sescon** (41 sindicatos) | Turnê "Reforma Tributária pelo Brasil" com CFC, de junho a dezembro de 2026, com presenciais em várias cidades (relato; números de treinados divergem entre as fontes). Sescon-RN fez etapa em Natal em 13/11. | Patrocínio ou stand via sindicato local. Contato com a Fenacon. | Não publicado | [Fenacon, compromisso com segurança jurídica](https://fenacon.org.br/noticias/fenacon-reforca-compromisso-com-a-seguranca-juridica-e-a-preparacao-das-empresas-para-a-reforma-tributaria/) |
| **Sescon-SP** | Pesquisa setorial "Sondagem do Setor Contábil" com a Omie: 314 escritórios, 34% veem a reforma como oportunidade de cobrar mais por consultoria (relato). | Propor parceria de pesquisa. | Contratação (custo de amostra e de pesquisa, a orçar) | [Casa do Contabilista](https://casadocontabilista.org.br/2026/10/16/reforma-tributaria-deve-aumentar-precos-dos-servicos-contabeis-aponta-estudo-do-sescon-sp/) |
| **CRCs** (ex.: CRCMA) | Apoio a palestras de fornecedores: o CRCMA apoiou a "Descomplicando a Reforma Tributária", promovida pela Alterdata (fato, notícia do CRCMA). | Pedir apoio institucional para evento, ou palestra em evento já apoiado. | Não publicado | [CRCMA](https://crcma.org.br/noticias/crcma-apoia-palestra-descomplicando-a-reforma-tributaria-promovida-pela-alterdata) |
| **Ibracon** | 16ª Conferência, 2 e 3/6/2026, em São Paulo (fato, página oficial). **Já passou.** | Próxima edição: confirmar. | Não verificado | [Ibracon](https://www.ibracon.com.br/portal-do-conhecimento/conteudos/16a-conferencia-do-ibracon-02-e-03-de-junho-de-2026-reserve-essas-datas-na-agenda/) |

### Eventos

| Evento | Datas e formato (fato ou relato) | Situação em 20/11/2026 | Como entrar | Custo | Link |
|---|---|---|---|---|---|
| **Expo Contábil** | Março de 2026, com mais de 2 mil profissionais (relato de blog de fornecedor) | Passou | Stand ou palestra via organizador | Contratação (não verificado) | [Questor, na Expo Contábil 2026](https://blog.questor.com.br/questor-na-expo-contabil-2026/) |
| **CONBCON 2026** | Online e gratuito, 21 a 25/9/2026 (fato, site oficial) | Passou | Palestrante por convite ou chamada | Gratuito para o público | [CONBCON](https://conbcon.com.br/) |
| **Congresso Fenacon 2026** | 6/8/2026, Auditório do Sescon-SP (relato); só para dirigentes do sistema | Passou | Sem acesso para fornecedor | — | [Fenacon, "o maior encontro do Sistema Fenacon"](https://fenacon.org.br/noticias/esta-chegando-o-maior-encontro-do-sistema-fenacon/) (título da busca; a data veio de outras fontes, não confirmei esta página) |
| **Synergy 2026 (Thomson Reuters Domínio)** | 30/9 e 1/10/2026, em São Paulo, com foco em reforma e IA; previa mostrar o "Reforma 360" (relato) | Passou | Concorrente direto na venda; acompanhar a edição de 2027 | Não publicado | [BRA 1](https://www.bra1.com.br/economia/id-700316/reforma_tributaria__thomson_reuters_reune_contadores_no_evento_synergy_2026) |
| **ENECON** (Nordeste, CRCRN) | 2 a 4/8, Natal, mas o ano não aparece na fonte; não confirmei que seja 2026. Não há ENECON nacional confirmado. | Incerto | Verificar com o CRCRN | Não verificado | [UNIFACEX](https://unifacex.com.br/noticias/13o-encontro-nordestino-de-contabilidade-enecon/) |
| **Convenção Brasileira de Contabilidade** | Não encontrei uma edição de 2026 com esse nome. | Não confirmado | — | — | — |

Em resumo: 2026 quase acabou sem janela de evento aberta para o Conferai. Para 2027, a agenda precisa ser confirmada com cada organizador; eu não tenho datas de 2027.

### ERPs e softwares contábeis: API, integração e programas de parceria

| Empresa | O que oferece (fato, com ressalva) | Como entrar | Custo | Link |
|---|---|---|---|---|
| **Thomson Reuters Domínio** | Central do Desenvolvedor com Postman e exemplos em C#; API Onvio BR Accounting para integração com o Domínio Contábil; integração oficial com Sieg (acordo de 2020). Homologação de parceiros: a Fiscal.io diz ter sido aprovada em avaliação técnica de arquitetura e segurança (relato do próprio fornecedor). | Página "Integração com ERP": quem tem ERP pede integração pelo contato. Sem regras públicas do programa. | Não publicado | [Integração com ERP](https://www.dominiosistemas.com.br/solucoes/integracao-com-erp/); [Central do Desenvolvedor](https://www.dominiosistemas.com.br/lp-centraldodesenvolvedor-api/); [Onvio BR Accounting API](https://developerportal.thomsonreuters.com/onvio-br-accounting-api); [Fiscal.io](https://conteudo.fiscal.io/integracao-dominio-thomson-reuters/) |
| **Omie** | Programa de parceria para contadores; "contador parceiro não paga pelo ERP" em uma fonte e "ERP subsidiado" na outra (conflito). Remuneração recorrente por indicação ativa, conforme condições. API aberta documentada. Programa de afiliados para indicar a Omie. Ganhou ISO 27001 em 2025. | "Quero ser parceiro" na página de parceria; formulário. | Gratuito declarado; condições a confirmar | [Parceria contador](https://www.omie.com.br/parceria-contador/); [Afiliados](https://www.omie.com.br/afiliados/); [API](https://developer.omie.com.br/service-list/) |
| **Conta Azul** | Programa de Parceria gratuito, com pontos e descontos por nível (Bronze a Diamante, até 50%). **Comissão de 30% e R$ 0,50 por compensação encerrada para novas indicações desde 01/05/2026** (fato, Central de Ajuda; um artigo de terceiros dá 21/04). Termos de uso antigos ainda mostram percentuais de 10% a 36 meses. Integração com Domínio, com chave gerada no Onvio. | Programa de parceria na Central de Ajuda. | Gratuito | [FAQ do Programa de Parceria](https://ajuda.contaazul.com/hc/pt-br/articles/360060709951-Perguntas-frequentes-Programa-de-Parceria-da-Conta-Azul); [Metodologia e pontos](https://ajuda.contaazul.com/hc/pt-br/articles/44909488292237-Programa-de-Parceria-como-funciona-a-metodologia-e-pontos-no-novo-Programa-de-Parceria-da-Conta-Azul) |
| **Nibo** | Programa de parceria gratuito: integração contábil, licença premium gratuita para o escritório, acesso antecipado. "API do contador" documentada. **Conflito:** uma fonte diz OAuth 2.0; a documentação de Obrigações diz chave de API no header. Conferir no portal do desenvolvedor antes de construir. | Formulário na área do contador e aceite dos termos. | Gratuito | [Programa de parceria](https://www.nibo.com.br/programa-de-parceria); [API (ReadMe)](https://nibo.readme.io/reference/como-utilizar-a-api-1) |
| **Alterdata** | Programa "Conexão Contábil", de indicação de **clientes** (desconto na assinatura por 12 meses, selo de parceiro). É para clientes da Alterdata, não para fornecedor externo, pelo que li (inferência). | Não aplicável como fornecedor. | — | [Conexão Contábil](https://conexaocontabil.alterdata.com.br/) |
| **Contabilizei** | Sem programa de parceria encontrado. Tem calculadora da reforma e é apoiadora do Portal da Reforma Tributária (fato). É mais concorrente em conteúdo do que parceiro. | — | — | [Calculadora](https://www.contabilizei.com.br/reforma-tributaria/artigo/contabilizei-lanca-calculadora-da-reforma-tributaria/) |
| **Questor** | Revenda por parceiros (a Central Soft se apresenta como revendedora, relato). Programa formal não encontrado. | Não verificado | Não publicado | [Questor](https://blog.questor.com.br/reforma-tributaria-questor/) |
| **Sieg** | Captura de XML de NF-e para o "Cofre"; chave de API gerada por administrador; **pago**, contratado direto com a Sieg. Não encontrei página oficial de parceiro nem tabela de preço de API. | Contato comercial da Sieg | Contratação | [Domínio e Sieg](https://www.dominiosistemas.com.br/blog/parceria-entre-thomson-reuters-e-sieg-facilita-o-dia-a-dia-dos-contadores/) |

### Dados oficiais e integração técnica

| Fonte | O que oferece | Como usar | Custo | Link |
|---|---|---|---|---|
| **Calculadora de Tributos da Receita** (regime regular) | Código público sob **licença MIT** (fato). Consulta as tabelas oficiais (CST, cClassTrib, NCM, NBS, alíquotas de referência) e expõe API REST local. Requer **Java 25** (fato, README). Sem suporte nem compromisso de manutenção (existente em `mercado-e-hostinger.md`). | Base para o oráculo de testes, que é o que a ADR 0001 já prevê. Citar como fonte, sem sugerir endosso. | Gratuito | [Repositório](https://github.com/ReceitaFederal/calculadora-rtc-regime-regular) |
| **Calculadora Simples Nacional** (Receita) | Repositório separado, v0.0.6 (existente). | Mesmo uso, para o Simples. | Gratuito | [Repositório](https://github.com/ReceitaFederal/calculadora-rtc-simples-nacional) |
| **Serpro, Integra Contador** | APIs para escritórios e empresas de software, com acesso pela loja do Serpro com e-CNPJ. Exige procuração eletrônica no e-CAC. Desde dezembro de 2025, o contador precisa confirmar cada autorização, senão a API não funciona (relato de guias de terceiros, a confirmar na documentação). Cobrança por consumo, sem taxa fixa (relato). | Para importar dados do cliente com autorização. É o caminho de integração de dados, não de marca. | **Contratação por uso** (preço não verificado) | [Documentação do Serpro](https://apicenter.estaleiro.serpro.gov.br/documentacao/api-integra-contador/) |

### Comunidades, criadores e mídia contábil

| Canal | O que é (fato) | Como entrar | Custo | Link |
|---|---|---|---|---|
| **Portal da Reforma Tributária** | Portal de notícias sobre a reforma, criado em 2024 por iniciativa da ROIT; editor-chefe Douglas Rodrigues. Apoiadores (pagos ou institucionais, não verificado) incluem EY, KPMG, Omie, Contabilizei, AWS, Bravo e escritórios de advocacia. | Página "Razões para ser um apoiador". | **Contratação** (preço não publicado) | [Razões para ser apoiador](https://www.reformatributaria.com/institucional/razoes-para-ser-um-apoiador-do-portal-da-reforma-tributaria/); [2 anos do portal](https://www.reformatributaria.com/institucional-portal-reforma-tributaria/portal-da-reforma-tributaria-completa-2-anos-com-apoio-de-empresas-e-instituicoes) |
| **Contabeis.com.br** | Portal de notícias contábeis; publica matérias sobre Receita e reforma, inclusive sobre o Programa de Conformidade (fato). | Pauta ou artigo convidado. | Não verificado (pode ser pago) | [Matéria sobre o Programa de Conformidade](https://www.contabeis.com.br/noticias/80808/reforma-tributaria-receita-preve-correcao-preventiva-em-2027/) |
| **Contadores CNT** | Portal de notícias técnicas para contadores (fato). | Pauta ou artigo. | Não verificado | [Contadores CNT](https://www.contadores.cnt.br/noticias/tecnicas/2026/11/13/cfc-e-fenacon-apresentam-nove-propostas-a-receita-para-evitar-penalidades-e-dificuldades-na-transicao-tributaria-de-2027.html) |
| **Criadores de conteúdo contábil** (ex.: blog de Anderson Hernandes, que lista ferramentas da reforma) | Blogs e listas de ferramentas. Pelo que li, a lista é de conteúdo e não tem patrocínio declarado. | Contato para ser citado ou para fazer análise. | Não verificado. **Não pagar por "review" sem transparência de patrocínio.** | [Lista de ferramentas](https://andersonhernandes.com.br/ferramentas-reforma-tributaria/) |

### Universidades e cursos

| Instituição | O que oferece | Situação | Custo | Link |
|---|---|---|---|---|
| **APET** (Associação Pró-Ensino Tecnologia) | Curso de especialização de 57 h sobre IBS e CBS, de 11/8 a 13/10/2026; imersão executiva de 40 h, de 23/10 a 28/11/2026; curso de extensão para advogados começando em 28/9/2026 (fato, páginas da APET). Há erro de digitação em uma página. | Passou em grande parte. Próximas turmas: verificar. | Pago (valores não verificados) | [Reforma IBS e CBS](https://apet.org.br/reforma-ibs-cbs/); [Especialização](https://apet.org.br/courses/curso-de-especializacao-reforma-tributaria-ibs-e-cbs-na-constituicao-e-na-lei-complementar-11-08-2026/) |

**Lacuna.** Não pesquisei FGV, USP, Fipecafi e outras universidades nesta rodada. Se a decisão for uma parceria acadêmica (cadernos, estudo de caso), é uma busca nova.

---

## Provas de confiança

O que pode ser usado, o que não pode, e o que custa. Nada aqui é número inventado: onde o Conferai não tem dado, o texto diz que não tem.

| Prova | Situação verificada | O que o Conferai pode fazer | Custo |
|---|---|---|---|
| **Selo LGPD** | Não existe selo oficial. A ANPD não credencia entidade para emitir selo de adequação (nota de 2023, relato). A certificação da LGPD segue sem regulamentação na agenda da ANPD de 2026 (relato). Um "certificado LGPD" à venda é produto comercial. | Página de privacidade clara, nome do encarregado (DPO), mapa de dados pessoais e aviso de tratamento. Nada de "certificado LGPD". | Baixo (texto e processo) |
| **ISO/IEC 27001 e 27017** | A Omie obteve em 2025, auditada pela QMS Certification (fato, Omie; relato de imprensa). Certifica o sistema de gestão, não garante ausência de incidente. Escopo exato não verificado. | Só depois de receita. Antes, documentar o sistema de gestão de segurança e usar a frase "em processo" apenas se for verdade. | Contratação: auditoria inicial e manutenção anual (valores não verificados). Decisão do Douglas. |
| **Código aberto da Receita (MIT)** | Motor oficial público e licenciado (fato). A Receita diz que não dá suporte nem compromisso de manutenção (existente). | Citar a fonte e a licença. Dizer que os resultados são comparados com o oráculo (ADR 0001). **Não** dizer "aprovado pela Receita" nem "homologado". | Gratuito |
| **Versão das tabelas e histórico público** | Nenhum concorrente comunica isso com destaque (existente em `pesquisa-identidade.md`). | Página pública com histórico de Versões das tabelas, data de cada uma e fonte oficial. | Baixo |
| **Teste com oráculo publicado** | O plano prevê avaliação da Classificação contra o JAR oficial (`PRODUCT.md`, "Tarefas" e ADR 0001). Ainda não rodou (`PRODUCT.md`, "Evidência"). | Publicar o resultado **quando rodar**, com números reais e a versão testada. Sem isso, não usar. | Baixo (tempo de engenharia) |
| **Depoimentos e logos de clientes** | Não existem (`PRODUCT.md`, "Ausências"). | Beta fechado com contadores que aceitarem por escrito; depoimento só depois do uso real e com permissão de publicação. | Baixo; o custo é o tempo de acompanhar o beta |
| **Pesquisa própria** (estilo Questor e Sescon-SP) | Questor usou 1.500 clientes; a Sescon-SP fez com a Omie 314 escritórios. Não há base própria no Conferai. | Quando houver uso real, uma pesquisa anônima com Empresas atendidas agregadas. Nunca antes. | Contratação se for com instituto ou entidade; baixo se for própria |
| **Parceria técnica declarada** (Domínio, Sieg, Serpro, Omie) | Cada uma é um acordo comercial. Integração não é endosso. | Declarar o que existe: "conecta com X". Não sugerir homologação. | Varia (ver tabela de canais) |
| **Apoiador do Portal da Reforma** | É patrocínio pago, não selo de confiança. | Só se o Douglas decidir pela visibilidade, não pela credibilidade. | Contratação |
| **Preço público e limites declarados** | ZapTax publica preço; Btax, Systax e Sovos não. | Preço público, limites escritos do Plano Gratuito e do Pro (já decidido). | Zero |
| **Declaração de acessibilidade WCAG 2.2 AA** | Exigência do projeto (`CODING_STANDARDS.md`). Não verifiquei se algum concorrente publica declaração. | Página com o que foi testado, o que falta e como reportar problema. | Baixo se for autotest; contratação se for auditoria externa |

---

## Recomendações

### A) Sem custo de dinheiro (o Douglas pode mandar fazer já)

1. **Promessa da home** (proposta, para a marca e o `DESIGN.md`): algo como "Classificação com a base legal e a Versão das tabelas na mesma tela". É factual, sem superlativo, e cobre o diferencial. Testar com duas ou três pessoas do público antes de travar.
2. **Lista de banidos verbais** da categoria (tabela de clichês acima) entra no `GLOSSARY.md` ou no guia de tom. Assim a revisão fica objetiva.
3. **Página "Fontes e Versões"** pública: Versões das tabelas, data, fonte oficial, licença do motor. Custo: texto e uma página.
4. **Não usar** contagem regressiva decorativa, número de clientes, depoimento, logo de cliente, nem "certificado LGPD". Usar prazo com fonte (ex.: início do Programa de Conformidade em 2027), se precisar de urgência.
5. **Entrar em canais gratuitos de integração para testar** (Omie, Nibo, Domínio) só depois de decidir o que o produto integra. Entrar agora gera compromisso técnico, não receita. Decisão do Douglas.
6. **Pauta gratuita** em portais de notícia contábeis (Contabeis.com.br, Contadores CNT) com um conteúdo útil: "o que a Receita publicou sobre a conformidade de 2027, com fonte". Custo: tempo.
7. **Mapear datas de 2027** nos organizadores (Fenacon, CRCs, APET, Expo Contábil). Custo: tempo; a lista de datas está incompleta.
8. **Aplicar o teste de clichê** à home atual antes de publicar qualquer página nova.

### B) Com custo ou contratação (decisão do Douglas)

| Item | Custo | Quando faz sentido | Observação |
|---|---|---|---|
| Stand ou patrocínio na Expo Contábil, em evento do Sescon ou na turnê Fenacon | Não publicado (orçamento) | Quando houver produto para demonstrar, provavelmente 2027 | Os eventos de 2026 passaram. |
| Apoiador do Portal da Reforma Tributária | Não publicado | Se a prioridade for visibilidade, não credibilidade | Concorrentes e grandes consultorias estão lá. |
| Integração pelo Serpro (Integra Contador) | Por uso, sem taxa fixa (relato) | Quando o produto precisar buscar dados do cliente com autorização | Exige e-CNPJ e procuração no e-CAC. |
| Integração com Sieg (captura de XML) | Pago, contratado direto | Quando o produto precisar de captura de NF-e de terceiros | Pode ser evitado se a entrada for por arquivo enviado pelo usuário (decisão de produto). |
| ISO/IEC 27001 | Auditoria inicial e manutenção anual (não verificado) | Depois de receita e de clientes que exijam | A Omie já tem; não é diferencial para o Conferai agora. |
| Registro e parecer de marca (INPI e advogado de PI) | Não verificado | Antes de investir em logo, como já indica `pesquisa-identidade.md` §4 | Pendência do nome, não desta pesquisa. |
| Campanha de marca (TV, celebridade) | Alto | Não recomendo para o estágio atual | O Asaas faz isso com receita. |
| Agência externa para marca | Não verificado | Só se a direção do agente `designer` não bastar | O `designer` é o agente interno para a marca. |
| Pesquisa com instituto ou em parceria com entidade (Sescon-SP, por exemplo) | Não verificado | Quando houver base de usuários | Dá prova de mercado, não de produto. |
| Anúncio pago ou afiliado próprio | Comissão | Não recomendo agora | As comissões de Conta Azul foram encerradas para novas indicações em 2026, sinal de que o modelo está em queda. |

### C) Decisões que o Douglas precisa tomar

1. Aprovar ou ajustar a promessa da home (item A1), antes de o designer trabalhar a marca.
2. Escolher se entra em canais de integração (Omie, Nibo, Domínio) agora ou só depois do produto (item A5).
3. Definir se há orçamento para evento em 2027 e qual, e se o alvo é Sescon, CRC ou Expo Contábil.
4. Decidir sobre ISO 27001: não agora, em minha leitura, por custo e por não ser diferencial no estágio atual.
5. Decidir sobre Sieg e Serpro: são custos de integração, e a decisão depende de o produto precisar captura de XML e de dados do e-CAC.

### O que não consegui confirmar

- Preço de Reforma33, Btax, Systax, Sovos, Domínio, Sieg e Serpro (por uso).
- Se a contagem regressiva da Btax está quebrada ou desatualizada.
- Data oficial do anúncio da Nu Sans (março ou junho de 2026).
- Escopo da ISO 27001 da Omie e se é certificado público.
- Se o Programa de Conformidade da Receita tem a data de 31/12/2026 que um portal citou (não encontrei na nota oficial).
- Quem opera o Portal da Reforma Tributária juridicamente e quanto custa ser apoiador.
- Datas de eventos de 2027.
- Cores e tipografia de Systax, Sovos, Alterdata, Domínio, Questor e Contabilizei.
- Universidades além da APET.
- Marcas de dados e bureaus.

---

*Fontes e datas: todas as páginas citadas foram consultadas entre 20/11/2026 por WebSearch e leitura de páginas públicas, exceto quando marcado como relato. Preços e programas mudam com frequência; antes de qualquer contratação, reconfirme na página oficial.*
