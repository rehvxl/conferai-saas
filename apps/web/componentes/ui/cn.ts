import { clsx } from "clsx";

// shadcn usa clsx + tailwind-merge. Aqui só clsx: as classes dos tokens (`texto-*`, `bg-acao-fundo`)
// não colidem entre si e o `className` de quem usa é sempre um acréscimo, nunca uma troca.
export const cn = clsx;
