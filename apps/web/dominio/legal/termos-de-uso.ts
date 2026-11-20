import type { DocumentoLegal } from "./tipos";

export const termosDeUso: DocumentoLegal = {
  titulo: "Termos de uso",
  resumo:
    "As regras para usar o Conferai: o que o serviço faz, o que ele não faz, o que cabe a você, ao contador, e o que cabe a nós.",
  secoes: [
    {
      id: "quem-somos",
      titulo: "1. Quem somos e o que é o Conferai",
      blocos: [
        "O Conferai é um serviço online, de assinatura, que ajuda contadores e escritórios contábeis a se prepararem para a Reforma Tributária do consumo (CBS, IBS e Imposto Seletivo). Com ele você organiza as Empresas atendidas e os Itens de cada uma, recebe uma Classificação sugerida (NCM ou NBS, CST e cClassTrib) com a base legal e a Versão das tabelas que a gerou, faz Simulações com Memória de cálculo e consulta as tabelas oficiais.",
        "O Conferai é operado por [razão social], inscrita no [CNPJ/CPF], a quem estes Termos chamam de “nós”. O contato para qualquer assunto destes Termos é [contato].",
        "O Conferai se baseia em soluções públicas da Receita Federal do Brasil, mas não é um serviço da Receita Federal, do Comitê Gestor do IBS nem de qualquer órgão público, e não fala em nome deles.",
      ],
    },
    {
      id: "aceite",
      titulo: "2. Aceite destes Termos",
      blocos: [
        "Ao criar uma Conta, ou ao entrar pela primeira vez com o Google e aceitar na tela seguinte, você declara que leu e aceita estes Termos de uso e a [Política de privacidade](/privacidade). Registramos a data e a versão de cada documento que você aceitou, e a data aparece em [Dados e privacidade](/conta/dados).",
        "Quando publicamos uma nova versão, pedimos que você aceite de novo antes de continuar usando o painel. Sem o aceite da versão vigente, o acesso ao painel fica suspenso, e você ainda pode exportar ou excluir seus dados.",
        "As tabelas oficiais e o Simulador público podem ser usados sem Conta. Nesses casos, o uso já indica que você conhece estes Termos no que se aplica a eles.",
      ],
    },
    {
      id: "conta",
      titulo: "3. A sua Conta",
      blocos: [
        "A Conta é pessoal: equivale a uma pessoa e não deve ser compartilhada. Você precisa ter 18 anos ou mais e usar o Conferai em sua atividade profissional ou de estudo.",
        {
          lista: [
            "Informe dados verdadeiros e mantenha o seu e-mail atualizado; ele recebe a confirmação da Conta, a redefinição de senha e os avisos de exclusão.",
            "Guarde a sua senha. Quem entra com ela age em seu nome. Se suspeitar de uso indevido, use “Sair de todos os dispositivos” em Conta e troque a senha.",
            "Você pode entrar com e-mail e senha ou com o Google. O Google nos informa só o seu nome, o seu e-mail e um identificador da sua conta Google.",
          ],
        },
      ],
    },
    {
      id: "o-que-faz",
      titulo: "4. O que o Conferai faz",
      blocos: [
        "A Classificação de um Item nasce sugerida, por regra das tabelas oficiais ou por inteligência artificial, e traz a base legal, a justificativa e o grau de confiança. Ela só passa a ser confirmada quando você a confirma, e o Conferai registra quem confirmou e quando. Sugestões sem fundamento verificável ou com baixa confiança aparecem como “a revisar”.",
        "A Simulação calcula CBS, IBS e Imposto Seletivo a partir do que você informa e da Versão das tabelas indicada, e mostra a Memória de cálculo. Nenhuma Simulação gravada é alterada depois: refazer uma gera outra, para você comparar.",
        "Os resultados valem para a Versão das tabelas e para o motor de cálculo indicados no próprio resultado. A legislação da Reforma está em transição (de 2026 a 2033) e a Receita pode publicar novas versões; um resultado de ontem pode não valer amanhã.",
      ],
    },
    {
      id: "responsabilidade-profissional",
      titulo: "5. A decisão é do profissional",
      blocos: [
        "**O Conferai sugere e calcula; quem decide é o contador.** A Classificação confirmada, a Simulação e qualquer documento exportado (PDF, planilha) são ato e responsabilidade do profissional que os confirma e os usa, perante o seu cliente, o fisco e o seu conselho de classe.",
        {
          lista: [
            "Você deve conferir a base legal e a Versão das tabelas de cada resultado antes de confirmá-lo ou entregá-lo a um cliente.",
            "A sugestão por inteligência artificial pode estar errada. Marcamos como “a revisar” o que tem baixa confiança ou fundamento não verificado, mas essa marca não garante que o restante esteja certo.",
            "O Conferai não substitui o seu julgamento profissional, uma consulta à Receita Federal ou a um órgão competente, nem um parecer jurídico ou tributário.",
            "Você responde pelos dados que cadastra e pela forma como usa o resultado. Ao cadastrar Empresas atendidas e Itens, você declara ter o direito de tratar esses dados e de enviá-los ao Conferai.",
          ],
        },
        "Não respondemos por multas, juros, autuações, perdas de clientes ou outros prejuízos que decorram de uma Classificação ou de uma Simulação que você confirmou, usou ou entregou a terceiros, nos limites que a lei permite.",
      ],
    },
    {
      id: "planos",
      titulo: "6. Planos, Assinatura e pagamento",
      blocos: [
        "O Conferai tem o Plano Gratuito, sem cartão, e o Plano Pro, por Assinatura. Os limites de cada Plano (Empresas atendidas, Classificações e Simulações por mês) e o preço do Pro ficam na [página de preços](/precos) e em Plano e uso, e valem no momento em que você os consulta.",
        {
          lista: [
            "A Assinatura do Pro é mensal e recorrente, cobrada pelo Stripe no cartão que você informa no checkout, até você cancelar. Não há teste do Pro nem plano anual.",
            "Você cancela quando quiser no portal do assinante (Plano e uso, “Gerenciar Assinatura”). O Pro continua até o fim do período já pago, e não devolvemos o valor do período corrente, salvo quando a lei assegurar esse direito, como o de arrependimento.",
            "Se um pagamento falhar, o Pro continua por 7 dias (Prazo de tolerância) para você atualizar o cartão. Passado o prazo, a Conta volta ao Plano Gratuito; seus dados ficam guardados.",
            "No Plano Gratuito, ao atingir um limite, o Conferai bloqueia só o ato que o consumiria (cadastrar Empresa atendida, pedir Classificação, simular). Ler, editar e exportar o que já existe continua.",
            "Podemos mudar preços e limites dos Planos com aviso prévio por e-mail. A mudança vale a partir da cobrança seguinte ao aviso, e você pode cancelar antes dela.",
          ],
        },
      ],
    },
    {
      id: "uso-aceitavel",
      titulo: "7. Uso aceitável",
      blocos: [
        "Você se compromete a não:",
        {
          lista: [
            "usar o Conferai para fins ilícitos ou para ajudar a fraudar tributos;",
            "tentar acessar dados de outras Contas, testar a segurança do serviço sem a nossa autorização por escrito ou burlar limites, autenticação ou proteções;",
            "sobrecarregar o serviço, nem extrair em massa, por meios automatizados, o conteúdo das tabelas e dos resultados;",
            "enviar arquivos com código malicioso ou que você não tenha o direito de tratar;",
            "revender o acesso ou compartilhar a Conta com outras pessoas.",
          ],
        },
      ],
    },
    {
      id: "dados-e-propriedade",
      titulo: "8. Seus dados e a propriedade do serviço",
      blocos: [
        "Os dados que você cadastra continuam sendo seus. Você nos autoriza a tratá-los só para prestar o serviço, nos termos da [Política de privacidade](/privacidade).",
        "A qualquer momento você pode [exportar todos os dados da Conta](/conta/dados) e [excluir a Conta e tudo o que há nela](/conta/dados/excluir). A exclusão é definitiva e não pode ser desfeita.",
        "O software, a marca e o desenho do Conferai são nossos ou de quem nos licencia. Estes Termos não transferem a você nenhum direito sobre eles além do de usar o serviço. As tabelas oficiais vêm de fontes públicas da Receita Federal; o que elas têm de público continua público.",
      ],
    },
    {
      id: "disponibilidade",
      titulo: "9. Disponibilidade e mudanças no serviço",
      blocos: [
        "Trabalhamos para manter o Conferai no ar, mas não prometemos disponibilidade ininterrupta: pode haver manutenção, falhas e indisponibilidade de fontes externas (Receita Federal, serviços de consulta de CNPJ, Stripe, e-mail, inteligência artificial). Quando uma fonte externa falha, dizemos isso na tela em vez de mostrar um dado inventado.",
        "Podemos mudar ou encerrar funcionalidades. Se uma mudança retirar algo essencial do seu Plano, avisamos com antecedência e você pode exportar seus dados e cancelar.",
      ],
    },
    {
      id: "limitacao",
      titulo: "10. Limitação de responsabilidade",
      blocos: [
        "O serviço é oferecido no estado em que se encontra, com o cuidado técnico razoável que o desenvolvimento de um produto desse tipo exige. Na extensão máxima que a lei permite, não respondemos por danos indiretos, lucros cessantes, perda de oportunidade, nem por prejuízos decorrentes de decisão profissional tomada com base em um resultado do Conferai, conforme a cláusula 5.",
        "Nossa responsabilidade total perante você, por qualquer fato, fica limitada ao valor que você pagou ao Conferai nos 12 meses anteriores ao fato. Esta cláusula não afasta a responsabilidade por dolo, nem por hipóteses em que a lei, inclusive o Código de Defesa do Consumidor quando aplicável, não admita a limitação.",
      ],
    },
    {
      id: "encerramento",
      titulo: "11. Suspensão e encerramento",
      blocos: [
        "Você pode encerrar a Conta quando quiser, em [Excluir Conta](/conta/dados/excluir). Ao excluir, cancelamos a Assinatura no Stripe antes de apagar os dados, para que você não seja cobrado depois; se o Stripe não responder, nada é apagado e você pode tentar de novo.",
        "Podemos suspender ou encerrar uma Conta que viole estes Termos, represente risco de segurança ou seja usada para fraude, avisando você quando for possível e seguro. Nesse caso você ainda poderá exportar os seus dados, salvo se a lei ou uma ordem judicial impedir.",
      ],
    },
    {
      id: "privacidade",
      titulo: "12. Privacidade e proteção de dados",
      blocos: [
        "O tratamento de dados pessoais segue a Lei Geral de Proteção de Dados (Lei nº 13.709/2018) e está descrito na [Política de privacidade](/privacidade), que faz parte destes Termos.",
      ],
    },
    {
      id: "mudancas",
      titulo: "13. Mudanças nestes Termos",
      blocos: [
        "Podemos atualizar estes Termos. Cada versão tem número e data de vigência, no alto desta página. Mudanças relevantes são comunicadas por e-mail ou no painel, e a continuidade do uso depende do seu novo aceite.",
      ],
    },
    {
      id: "lei-e-foro",
      titulo: "14. Lei aplicável e foro",
      blocos: [
        "Estes Termos seguem as leis do Brasil. As controvérsias serão levadas ao foro de [foro], ressalvado o foro que a lei garanta a você, quando aplicável.",
      ],
    },
    {
      id: "contato",
      titulo: "15. Contato",
      blocos: [
        "Dúvidas, pedidos e reclamações sobre estes Termos: [contato]. Os pedidos sobre dados pessoais estão na seção de direitos da [Política de privacidade](/privacidade#direitos).",
      ],
    },
  ],
};
