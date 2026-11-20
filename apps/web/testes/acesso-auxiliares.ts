import type { Page } from "@playwright/test";

export const novoEmail = () =>
  `e2e-${Date.now()}-${Math.random().toString(36).slice(2, 8)}@exemplo.teste`;

export const abrir = async (page: Page, url: string) => {
  await page.goto(url);
  // Antes da hidratação o clique ainda não tem manipulador.
  await page.waitForFunction(() =>
    Object.keys(document.querySelector("main") ?? {}).some((k) => k.startsWith("__reactFiber")),
  );
};
