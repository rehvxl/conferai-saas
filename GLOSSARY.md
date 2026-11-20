# Conferai

SaaS que ajuda escritórios contábeis a lidar com tributos (em especial a Reforma Tributária), a partir das soluções públicas da Receita Federal.

## Contas e acesso

**Aceite dos termos**:
O consentimento explícito da Conta aos termos de uso e à política de privacidade, registrado com a data e a versão de cada documento aceito. Quando a versão vigente muda, a Conta precisa aceitar de novo. Na Conta criada pelo Google o aceite vem na tela logo depois do primeiro login.
_Avoid_: Concordância, opt-in

**Assinatura**:
O vínculo recorrente e pago entre uma Conta e um Plano.
_Avoid_: Licença, contrato, mensalidade

**Conta**:
Um login único (e-mail e senha, Google ou, a partir da onda 4, Apple) ao qual o Plano e todos os dados ficam vinculados. Por ora, uma Conta equivale a uma pessoa.
_Avoid_: Usuário, Escritório, cliente, tenant

**Conta de teste**:
Uma Conta cujo Plano foi concedido manualmente, sem Assinatura paga.
_Avoid_: Conta demo, cortesia

**Dono do produto**:
Quem opera o Conferai e é o único a usar a administração (Contas e Planos, uso e custo de IA). É definido por uma lista de e-mails na configuração (`ADMIN_EMAILS`), não por dado da Conta; no código, o papel é `administrador`.
_Avoid_: Admin, superusuário

**Plano**:
O nível de acesso de uma Conta (ex.: Gratuito, Pro), que define quais funcionalidades e limites ela tem.
_Avoid_: Licença, pacote, tier

**Prazo de tolerância**:
Os 7 dias que o Pro continua depois da primeira falha de pagamento da Assinatura, para o contador atualizar o cartão; passado o prazo a Conta volta ao Plano Gratuito.
_Avoid_: Carência, período de graça

## Clientes do contador

**Empresa atendida**:
Um CNPJ que a Conta atende e ao qual suas consultas e resultados ficam associados.
_Avoid_: Cliente, empresa, contribuinte

**Importação**:
Uma leitura de planilha CSV ou XLSX que cria Itens no catálogo de uma Empresa atendida e guarda o resultado linha a linha (aceita ou rejeitada, e o motivo).
_Avoid_: Upload, carga

**Item**:
Um produto ou serviço do catálogo de uma Empresa atendida, que recebe uma Classificação.
_Avoid_: Produto, mercadoria, SKU

## Tributação

**Alíquota efetiva do Simples Nacional**:
O percentual de CBS e de IBS que o contribuinte do Simples Nacional paga sobre a receita, calculado pelo PGDAS-D (RBT12, faixa e dedução). O motor não a calcula: a Simulação do Simples usa a que o usuário informa e avisa, em todo resultado, que a apuração continua no PGDAS-D.
_Avoid_: Alíquota nominal, alíquota do Simples (sem "efetiva")

**Atividade do Simples Nacional**:
O código oficial (cAtivSN, "01" a "14" e "90") que decide o anexo (I a V), se o fator r se aplica e qual par de alíquotas vale para o Item. É um dado do documento fiscal, distinto do CNAE.
_Avoid_: CNAE, anexo (o anexo é consequência da atividade)

**Auditoria**:
A conferência de documentos fiscais eletrônicos (NF-e, NFS-e) contra a Classificação e a Simulação esperadas, apontando divergências.
_Avoid_: Validação, conferência, FiscalCheck

**Carga atual**:
Os percentuais do valor que o contador informa para os tributos que serão extintos (PIS, Cofins e IPI; ICMS e ISS), base do "antes" na comparação com a transição. O produto nunca a presume: ela depende do regime, da UF e do Item.
_Avoid_: Carga anterior, carga antiga

**Cenário**:
Um conjunto nomeado de Itens do catálogo de uma Empresa atendida, com valor unitário, volume mensal e UF de destino, que o Simulador da Reforma projeta ano a ano de 2026 a 2033. Salvar um Cenário conta como uma Simulação do mês; compará-lo com outros não conta.
_Avoid_: Hipótese, simulação (a Simulação é o cálculo de uma operação)

**Classificação**:
O enquadramento tributário de um Item: o NCM ou NBS e o CST/cClassTrib correspondentes, com a base legal que o sustenta. Está **sugerida** (proposta por IA ou regra) ou **confirmada** (aceita por uma Conta, que fica registrada com data). Uma Classificação confirmada pode ser reaberta (volta a sugerida) ou ter a **revisão registrada** diante de uma nova Versão das tabelas (Conta, data e Versão no histórico): continua confirmada, sem novo estado.
_Avoid_: Enquadramento, código fiscal, tributação do item

**Compra governamental**:
Operação em que o comprador é um ente público (União, Estado, Distrito Federal, Município, consórcio público ou Comitê Gestor do IBS). A partir de 2027 o IBS e a CBS são redistribuídos entre os entes (art. 473 da LC 214/2025) e o resultado mostra, ao lado do valor devido, o que seria devido sem a redistribuição.
_Avoid_: Venda ao governo, operação pública

**Diferimento**:
Regime em que parte do IBS e da CBS calculados é adiada: o resultado mostra o percentual e o valor diferidos, e o devido é o calculado menos o diferido (510001, 515001).
_Avoid_: Postergação

**Imposto Seletivo**:
Tributo sobre bens específicos, calculado por alíquota ad valorem (percentual sobre a base), ad rem (valor por unidade de medida) ou as duas combinadas. O valor calculado entra na base de CBS e IBS.
_Avoid_: Seletivo, imposto do pecado

**Memória de cálculo**:
O passo a passo de cada tributo na Simulação: base, alíquotas publicadas, reduções, expressões aplicadas e valores intermediários. A base legal e a Versão das tabelas ficam no bloco de rastreabilidade; o motor só devolve o identificador da versão que recebeu.
_Avoid_: Demonstrativo, extrato

**Projeção da Empresa**:
A soma, ano a ano de 2026 a 2033, dos Itens do catálogo de uma Empresa atendida que têm Classificação e volume informado. Item sem Classificação ou sem volume fica de fora e a tela diz quantos; Item apenas sugerido entra, com aviso. Não é sinônimo de Simulação.
_Avoid_: Previsão, forecast

**Simulação**:
O cálculo de CBS, IBS e Imposto Seletivo para uma operação, com memória de cálculo, incluindo os anos de transição até 2033.
_Avoid_: Cálculo, estimativa, projeção

**Simulador da Reforma**:
O conjunto da transição de 2026 a 2033: a aba Transição de uma Simulação, os Cenários e a Projeção da Empresa, na Conta; e o Simulador público, limitado, sem Conta.
_Avoid_: Calculadora

**Suspensão**:
Regime (550xxx, 200022, 200024) em que o IBS e a CBS do item não são devidos agora; o resultado traz o que seria devido pela classificação da tributação regular informada.
_Avoid_: Isenção, desoneração

**Tributação regular**:
Situação e classificação tributárias que o usuário informa numa Suspensão e pelas quais o motor calcula o que seria devido sem ela.
_Avoid_: Tributação normal

**Versão das tabelas**:
Um retrato datado das tabelas tributárias oficiais da Receita Federal; todo resultado registra a versão que o gerou.
_Avoid_: Base, release, versão do banco
