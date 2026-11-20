# Portar o motor de cálculo da Receita para TypeScript, com o JAR oficial como oráculo de testes

A Simulação usa as regras da `calculadora-rtc-regime-regular` da Receita Federal (Spring Boot, MIT, ~32 mil linhas). Decidimos portá-la para TypeScript (`packages/motor`) e rodar só TypeScript em produção, para manter uma única stack e poder reaproveitar o motor no app mobile. O JAR oficial roda apenas no CI: a cada mudança, milhares de casos gerados a partir das tabelas oficiais passam pelos dois motores e qualquer divergência falha o build.

## Considered Options

- **Rodar o JAR oficial como serviço interno**: menos trabalho e correções da Receita chegam trocando a versão. Rejeitado pela preferência por uma stack só, não por memória: medimos ~412 MB de pico com `-Xmx256m -XX:+UseSerialGC`, o que cabe com folga no VPS (ver `docs/research/hostinger-vps.md`).
- **Port validado só por casos escritos à mão**: rejeitado por não dar confiança suficiente num port desse tamanho feito com agentes.

## Consequences

- Cada nova versão do código da Receita exige reportar a mudança para TypeScript; a bateria comparativa no CI acusa o que mudou.
- O código do GitHub da Receita fica atrás da produção (banco V0059 contra V0073 em 19/11/2026); o oráculo só garante igualdade com a versão publicada, não com a calculadora online.
- Atualização (ADR 0007): o oráculo passou para a tag 1.7.2 (banco V0073, igual à produção em 19/11/2026, Java 25) e o motor adotou a política numérica dela.
