// Escreve tokens.css e tailwind.css na raiz do pacote. O teste confere que estão em dia.
import { writeFileSync } from "node:fs";
import { gerarTailwindCss, gerarTokensCss } from "../src/css";

writeFileSync(new URL("../tokens.css", import.meta.url), gerarTokensCss());
writeFileSync(new URL("../tailwind.css", import.meta.url), gerarTailwindCss());
