import { arredondarInterno, decimal, type Valor } from "./decimal.ts";
import { ExpressaoInvalida } from "./erros.ts";

// Fórmulas ficam nas tabelas oficiais (colunas TRTR_EXPRESSAO_*) como aritmética JEXL.
// Aqui só o subconjunto que elas usam: números, variáveis, + - * / e parênteses.
const TOKEN = /\s*(?:(\d+(?:\.\d+)?)|([A-Za-z_][A-Za-z0-9_]*)|(.))/y;

/** Mesma regra de `AvaliadorExpressaoAritmetica.evaluate` do JAR. */
export function avaliar(expressao: string, variaveis: Readonly<Record<string, Valor>>): Valor {
  const texto = expressao.trim();
  // Expressão que é só o nome de uma variável devolve o valor sem arredondar.
  const direta = variaveis[texto];
  if (direta !== undefined) return direta;
  return arredondarInterno(new Analisador(texto, variaveis).resolver());
}

class Analisador {
  private pos = 0;
  private atual: string | undefined;
  constructor(
    private readonly texto: string,
    private readonly variaveis: Readonly<Record<string, Valor>>,
  ) {
    this.avancar();
  }

  resolver(): Valor {
    const v = this.soma();
    if (this.atual !== undefined)
      throw new ExpressaoInvalida(`"${this.atual}" inesperado em "${this.texto}"`);
    return v;
  }

  private avancar(): void {
    TOKEN.lastIndex = this.pos;
    const m = TOKEN.exec(this.texto);
    if (!m) {
      this.atual = undefined;
      return;
    }
    this.pos = TOKEN.lastIndex;
    this.atual = m[1] ?? m[2] ?? m[3];
  }

  private soma(): Valor {
    let v = this.produto();
    while (this.atual === "+" || this.atual === "-") {
      const op = this.atual;
      this.avancar();
      const d = this.produto();
      v = op === "+" ? v.plus(d) : v.minus(d);
    }
    return v;
  }

  private produto(): Valor {
    let v = this.unario();
    while (this.atual === "*" || this.atual === "/") {
      const op = this.atual;
      this.avancar();
      const d = this.unario();
      if (op === "/" && d.isZero())
        throw new ExpressaoInvalida(`divisão por zero em "${this.texto}"`);
      v = op === "*" ? v.times(d) : v.div(d);
    }
    return v;
  }

  private unario(): Valor {
    if (this.atual === "-") {
      this.avancar();
      return this.unario().neg();
    }
    return this.primario();
  }

  private primario(): Valor {
    const t = this.atual;
    if (t === undefined) throw new ExpressaoInvalida(`fim inesperado em "${this.texto}"`);
    this.avancar();
    if (t === "(") {
      const v = this.soma();
      if (this.atual !== ")") throw new ExpressaoInvalida(`falta ")" em "${this.texto}"`);
      this.avancar();
      return v;
    }
    if (/^\d/.test(t)) return decimal(t);
    if (/^[A-Za-z_]/.test(t)) {
      const v = this.variaveis[t];
      if (v === undefined)
        throw new ExpressaoInvalida(`variável "${t}" desconhecida em "${this.texto}"`);
      return v;
    }
    throw new ExpressaoInvalida(`"${t}" inesperado em "${this.texto}"`);
  }
}
