# Monorepo TypeScript com uma stack só, do motor ao app

Web (Next.js), API (Hono sobre Node), app (Expo, onda 4) e o motor de cálculo vivem num único monorepo pnpm + Turborepo, todos em TypeScript. O projeto é mantido por uma pessoa com agentes: uma linguagem, um conjunto de ferramentas e contratos compartilhados (Zod) reduzem o custo de cada mudança e permitem embarcar o motor no app. Rejeitamos NestJS (cerimônia demais para um dev solo) e manter o motor em Java (ver ADR 0001).
