import type { DocumentoLegal } from "./tipos";

export const politicaDePrivacidade: DocumentoLegal = {
  titulo: "Política de privacidade",
  resumo:
    "Quais dados o Conferai trata, por quê, com quem os compartilha, por quanto tempo os guarda e como você os exporta ou apaga.",
  secoes: [
    {
      id: "controlador",
      titulo: "1. Quem é o controlador",
      blocos: [
        "O controlador dos dados pessoais da sua Conta é [razão social], inscrita no [CNPJ/CPF], responsável pelo Conferai. O canal para o titular dos dados e para o encarregado pelo tratamento é [contato].",
        "Esta Política segue a Lei Geral de Proteção de Dados (Lei nº 13.709/2018, a LGPD) e faz parte dos [Termos de uso](/termos).",
      ],
    },
    {
      id: "dados",
      titulo: "2. Quais dados tratamos",
      blocos: [
        "Tratamos só os dados de que o serviço precisa. A tabela mostra cada grupo, para que o usamos e em que base legal.",
        {
          tabela: {
            colunas: ["Dados", "Para quê", "Base legal (LGPD, art. 7º)"],
            linhas: [
              [
                "Conta: nome, e-mail, senha (guardada só em forma de hash, nunca em texto), forma de entrada (senha ou Google), identificador da conta Google, confirmação do e-mail, data e versão do aceite dos termos.",
                "Criar a Conta, confirmar o e-mail, autenticar e registrar o aceite.",
                "Execução de contrato (V) e cumprimento de obrigação legal ou regulatória (II), no registro do aceite.",
              ],
              [
                "Sessão e uso: cookie de sessão, endereço IP, navegador, datas e horas de acesso, consumo mensal do Plano (Classificações e Simulações), registros técnicos de erro e de segurança.",
                "Manter você conectado, aplicar os limites do Plano, limitar tentativas de login e proteger a Conta e o serviço contra fraude e abuso.",
                "Execução de contrato (V) e legítimo interesse em segurança (IX).",
              ],
              [
                "Empresas atendidas: CNPJ, razão social, nome fantasia, CNAE, município, UF, regime tributário.",
                "Associar Itens, Classificações e Simulações a cada Empresa atendida.",
                "Execução de contrato (V).",
              ],
              [
                "Itens e Importações: descrição, tipo, código NCM ou NBS, unidade e o resultado linha a linha de cada planilha importada.",
                "Montar o catálogo e classificar.",
                "Execução de contrato (V).",
              ],
              [
                "Classificações e Simulações: sugestões, base legal, confirmações (quem e quando), histórico, valores informados e Memória de cálculo.",
                "Prestar o serviço, dar rastreabilidade ao resultado e permitir refazer e comparar.",
                "Execução de contrato (V).",
              ],
              [
                "Assinatura: identificadores do cliente e da assinatura no Stripe, estado, datas do período e da cobrança. O número do cartão fica só com o Stripe.",
                "Cobrar o Plano Pro, aplicar o Prazo de tolerância e cancelar a Assinatura.",
                "Execução de contrato (V) e obrigação legal (II).",
              ],
              [
                "E-mails do serviço: confirmação da Conta, redefinição de senha e confirmação de exclusão.",
                "Comunicar o que é necessário ao uso da Conta.",
                "Execução de contrato (V).",
              ],
            ],
          },
        },
        "Não vendemos dados pessoais, não os usamos para publicidade e não os cedemos para esse fim. Se você entra com o Google, recebemos dele só o nome, o e-mail e o identificador da conta; não lemos seus e-mails, contatos nem arquivos.",
      ],
    },
    {
      id: "dados-de-clientes",
      titulo: "3. Dados dos seus clientes",
      blocos: [
        "As Empresas atendidas e seus Itens são dados dos seus clientes, que você decide cadastrar. Em geral são dados de pessoas jurídicas e de produtos e serviços, mas o CNPJ de um empresário individual pode identificar uma pessoa.",
        "Para esses dados, você é quem decide a finalidade e os meios, e o Conferai os trata em seu nome, só para prestar o serviço, seguindo suas instruções (os atos que você faz na tela). Você é responsável por ter base legal para colocá-los no Conferai. Não usamos esses dados para treinar modelos de inteligência artificial.",
        "Ao consultar um CNPJ para cadastrar uma Empresa atendida, o número digitado vai a uma fonte pública de consulta de CNPJ, que devolve os dados cadastrais públicos.",
      ],
    },
    {
      id: "bases-legais",
      titulo: "4. Bases legais",
      blocos: [
        "O tratamento principal se apoia na execução do contrato que você faz ao criar a Conta (inciso V do art. 7º da LGPD), no cumprimento de obrigações legais (inciso II) e, para segurança, prevenção a fraude e proteção do serviço, no legítimo interesse (inciso IX), sempre limitado ao que você razoavelmente espera.",
        "O aceite dos termos registra que você conheceu estes documentos; ele não é o fundamento do tratamento principal. Se um dia usarmos o consentimento (inciso I) para algo, ele será específico, destacado e revogável a qualquer momento.",
      ],
    },
    {
      id: "operadores",
      titulo: "5. Com quem compartilhamos",
      blocos: [
        "Usamos prestadores (operadores) que tratam dados por nossa conta e só para o serviço, sob contrato. Os grupos de hoje são estes:",
        {
          lista: [
            "Hospedagem e banco de dados: onde o Conferai e os seus dados ficam guardados. Recebe todos os dados do serviço, em formato protegido.",
            "E-mail do serviço: entrega os e-mails de confirmação, redefinição de senha e exclusão. Recebe o seu e-mail e o texto da mensagem.",
            "Stripe: processa o pagamento da Assinatura do Pro. Recebe o seu e-mail e os dados do cartão, que você informa diretamente nele; nós não vemos nem guardamos o número do cartão.",
            "Google: só se você escolher entrar com o Google, para autenticar.",
            "Anthropic (Claude): quando a sugestão de Classificação por inteligência artificial estiver ligada, recebe a descrição do Item, o NCM ou NBS informado, a unidade e os trechos das tabelas e da legislação necessários. Não envia o CNPJ, o nome da Empresa atendida nem dados da sua Conta.",
          ],
        },
        "Também compartilhamos dados quando a lei, uma ordem judicial ou uma autoridade competente exigir, e no que for necessário para defender nossos direitos em processo. A lista nominal e atualizada dos operadores pode ser pedida em [contato].",
        "Alguns desses prestadores podem tratar dados fora do Brasil. Nesse caso adotamos as salvaguardas que a LGPD prevê para a transferência internacional (art. 33), como cláusulas contratuais ou a garantia de nível adequado de proteção.",
      ],
    },
    {
      id: "retencao",
      titulo: "6. Por quanto tempo guardamos",
      blocos: [
        {
          lista: [
            "Enquanto a Conta existir, guardamos os dados dela para você continuar usando o serviço. Isso inclui o histórico de cada Classificação, que nunca é sobrescrito.",
            "Ao [excluir a Conta](/conta/dados/excluir), apagamos de forma definitiva a Conta, as Empresas atendidas, os Itens, as Importações, as Classificações com o histórico, as Simulações e o consumo do Plano, e encerramos todas as sessões. Não há como recuperar.",
            "O arquivo de uma exportação fica disponível por 24 horas, e depois o link deixa de funcionar.",
            "Registros de pagamento podem permanecer com o Stripe pelo prazo que a lei fiscal e a de meios de pagamento exigirem. Cancelamos a Assinatura antes de apagar a Conta.",
            "Os registros técnicos (logs) não guardam o conteúdo dos seus Itens, Classificações nem Simulações. Cópias de segurança do provedor de infraestrutura deixam de conter os dados quando o ciclo de rotação delas se completa.",
          ],
        },
      ],
    },
    {
      id: "seguranca",
      titulo: "7. Como protegemos os dados",
      blocos: [
        "Usamos conexão criptografada (HTTPS) em produção, senhas guardadas só em forma de hash, sessão em cookie protegido, limite de tentativas de login por endereço e por e-mail, separação dos dados por Conta (uma Conta nunca lê os dados de outra) e acesso restrito ao banco de dados.",
        "Nenhum sistema é totalmente seguro. Se houver um incidente que possa trazer risco relevante a você, comunicaremos você e a Autoridade Nacional de Proteção de Dados (ANPD), como a lei determina.",
      ],
    },
    {
      id: "cookies",
      titulo: "8. Cookies e armazenamento no navegador",
      blocos: [
        "Usamos um cookie de sessão, essencial, que mantém a sua Conta conectada depois do login. Sem ele o painel não funciona, e ele some quando você sai ou a sessão expira. Em HTTPS, o nome dele leva o prefixo __Secure-.",
        "As suas preferências de tela (como a densidade e o tema) ficam guardadas no próprio navegador e não são enviadas a nós.",
        "Não usamos cookies de publicidade, de análise de comportamento nem de rastreamento de terceiros.",
      ],
    },
    {
      id: "direitos",
      titulo: "9. Seus direitos e como exercê-los",
      blocos: [
        "A LGPD (art. 18) garante a você, a qualquer momento: a confirmação de que tratamos seus dados; o acesso a eles; a correção de dados incompletos, inexatos ou desatualizados; a anonimização, o bloqueio ou a eliminação de dados desnecessários ou tratados em desacordo com a lei; a portabilidade; a eliminação dos dados tratados com consentimento; a informação sobre com quem os compartilhamos; a informação sobre a possibilidade de não consentir e suas consequências; a revogação do consentimento; e a oposição a um tratamento feito sem o seu consentimento, quando houver descumprimento da lei.",
        "Dois deles você exerce sozinho, pela tela, sem pedir a ninguém:",
        {
          lista: [
            "**Acesso e portabilidade:** em [Dados e privacidade](/conta/dados), “Exportar meus dados” gera um arquivo ZIP com os dados da Conta, das Empresas atendidas, dos Itens, das Classificações com o histórico e das Simulações, em JSON. O arquivo fica pronto em instantes e o link vale 24 horas.",
            "**Eliminação:** em [Excluir Conta](/conta/dados/excluir) você apaga a Conta e todos os dados dela. Para confirmar, digita a frase pedida e informa a sua senha; quem entra só com o Google entra de novo com o Google, se a última entrada passou de 15 minutos. Antes de apagar, cancelamos a Assinatura no Stripe. Depois, apagamos tudo, encerramos as sessões e enviamos um e-mail de confirmação.",
            "**Correção:** edite as Empresas atendidas e os Itens direto no painel. Para o que a tela não alcança, como o nome ou o e-mail da Conta, escreva para [contato].",
          ],
        },
        "Para os demais pedidos, escreva para [contato]. Respondemos nos prazos da lei (art. 19). Você também pode reclamar à Autoridade Nacional de Proteção de Dados (ANPD).",
      ],
    },
    {
      id: "ia",
      titulo: "10. Inteligência artificial e decisões automatizadas",
      blocos: [
        "A sugestão de Classificação por inteligência artificial é só uma sugestão, apresentada com base legal e grau de confiança. Nenhuma Classificação se torna confirmada sem um ato seu, e você pode corrigi-la e reabri-la. Você pode pedir a revisão de um tratamento automatizado que afete seus interesses (art. 20 da LGPD) pelo [contato].",
      ],
    },
    {
      id: "criancas",
      titulo: "11. Crianças e adolescentes",
      blocos: [
        "O Conferai é um serviço profissional, para maiores de 18 anos. Não coletamos dados de crianças e adolescentes de propósito; se tivermos coletado, apagamos ao saber.",
      ],
    },
    {
      id: "mudancas",
      titulo: "12. Mudanças nesta Política",
      blocos: [
        "Podemos atualizar esta Política. Cada versão tem número e data de vigência, no alto da página. Mudanças relevantes são comunicadas por e-mail ou no painel, e a continuidade do uso depende do seu novo aceite.",
      ],
    },
    {
      id: "contato",
      titulo: "13. Contato",
      blocos: ["Dúvidas e pedidos sobre dados pessoais: [contato]."],
    },
  ],
};
