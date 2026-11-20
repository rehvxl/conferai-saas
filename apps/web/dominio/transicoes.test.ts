import { describe, expect, it } from "vitest";
import { gerarItens } from "./fixtures";
import { estadoDoItem } from "./tipos";
import { confirmar, manterConfirmada, reabrir, sugerir } from "./transicoes";

const [aRevisar, confirmada, semClassificacao] = [
  gerarItens("e_teste", [1, 2, 1, 2, 1])[2],
  gerarItens("e_teste", [1, 2, 1, 2, 1])[0],
  gerarItens("e_teste", [1, 2, 1, 2, 1]).at(-1),
];

describe("transições da Classificação", () => {
  it("confirmar tira a marca a revisar, registra quem e quando e acrescenta ao histórico", () => {
    expect(aRevisar && estadoDoItem(aRevisar)).toBe("a-revisar");
    const c = confirmar(aRevisar as NonNullable<typeof aRevisar>);
    expect(estadoDoItem(c)).toBe("confirmada");
    expect(c.classificacao?.confirmadaPor).toBeTruthy();
    expect(c.historico.length).toBe((aRevisar?.historico.length ?? 0) + 1);
  });

  it("reabrir volta a sugerida e nada é sobrescrito", () => {
    const r = reabrir(confirmada as NonNullable<typeof confirmada>);
    expect(estadoDoItem(r)).toBe("sugerida");
    expect(r.classificacao?.confirmadaPor).toBeUndefined();
    expect(r.historico.length).toBe((confirmada?.historico.length ?? 0) + 1);
  });

  it("manter confirmada registra a revisão, continua confirmada e sai da lista de afetados", () => {
    const m = manterConfirmada(confirmada as NonNullable<typeof confirmada>);
    expect(confirmada?.afetadoPorVersaoId).toBeTruthy();
    expect(estadoDoItem(m)).toBe("confirmada");
    expect(m.afetadoPorVersaoId).toBeUndefined();
    expect(m.historico.at(-1)?.acao).toContain("revisão registrada");
  });

  it("pedir Classificação a um Item sem Classificação gera uma sugerida com a origem dita", () => {
    const s = sugerir(semClassificacao as NonNullable<typeof semClassificacao>, "regra");
    expect(estadoDoItem(s)).toBe("sugerida");
    expect(s.classificacao?.origem).toBe("regra");
    expect(s.classificacao?.justificativa).toBeUndefined();
  });
});
