# Classificação só com Claude Haiku, direto na Anthropic, sem gateway de LLM

A IA da Classificação usa apenas Claude Haiku 5.5, chamado direto na API da Anthropic com prompt caching e Batch API. Quando a regra da tabela já dá resposta única, a IA nem é chamada; quando a sugestão falha na validação ou vem com baixa confiança, ela fica "a revisar" para o contador, em vez de escalar para um modelo mais caro. Escolhemos o melhor custo-benefício (~US$ 0,32 por 1.000 Classificações) porque o contador confirma toda Classificação de qualquer forma.

## Considered Options

- **Gateway ou roteador de LLM** (OpenRouter, LiteLLM, Portkey, Cloudflare/Vercel AI Gateway): não economizam tokens além do que a Anthropic já oferece, cobram até 5,5% ou consomem metade da RAM do VPS (LiteLLM). Reavaliar quando houver um segundo provedor em produção.
- **Cascata Haiku → Sonnet**: 3 a 5 vezes mais cara; pode voltar como recurso do Pro se a avaliação com Itens reais mostrar ganho.
- **Cache semântico**: rejeitado, porque descrições parecidas podem ter NCM diferente.

Detalhes em `docs/research/llm-gateway.md`.
