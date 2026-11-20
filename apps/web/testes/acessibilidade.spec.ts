import AxeBuilder from "@axe-core/playwright";
import { expect, test } from "@playwright/test";
import { abrir, historias, temas } from "./historias";

// axe com as regras WCAG 2.0, 2.1 e 2.2 de nível A e AA em toda história, nos dois temas.
for (const tema of temas) {
  for (const id of historias) {
    test(`axe, ${tema}: ${id}`, async ({ page }) => {
      await abrir(page, id, tema);
      const axe = new AxeBuilder({ page }).withTags([
        "wcag2a",
        "wcag2aa",
        "wcag21a",
        "wcag21aa",
        "wcag22aa",
      ]);
      // Exceção conhecida: com o Select do Radix aberto, o Radix põe aria-hidden na raiz da página e
      // deixa o gatilho focável por baixo; o foco fica preso na lista, então o usuário não o alcança.
      if (id.endsWith("--select-aberto")) axe.disableRules(["aria-hidden-focus"]);
      const r = await axe.analyze();
      expect(
        r.violations.map((v) => ({ regra: v.id, nos: v.nodes.map((n) => n.target.join(" ")) })),
      ).toEqual([]);
    });
  }
}
