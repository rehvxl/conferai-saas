const entidades: Record<string, string> = {
  "&nbsp;": " ",
  "&amp;": "&",
  "&lt;": "<",
  "&gt;": ">",
  "&quot;": '"',
  "&#39;": "'",
  "&ordm;": "º",
  "&ordf;": "ª",
  "&sect;": "§",
};

const substituirEntidades = (s: string): string =>
  s.replace(
    /&(?:nbsp|amp|lt|gt|quot|#39|ordm|ordf|sect);/gi,
    (m) => entidades[m.toLowerCase()] ?? m,
  );

const htmlParaTexto = (html: string): string => {
  let t = html;
  t = t.replace(/<script\b[^<]*(?:(?!<\/script>)<[^<]*)*<\/script>/gi, " ");
  t = t.replace(/<style\b[^<]*(?:(?!<\/style>)<[^<]*)*<\/style>/gi, " ");
  t = t.replace(/<br\s*\/?>/gi, "\n");
  t = t.replace(/<\/p>/gi, "\n\n");
  t = t.replace(/<\/div>/gi, "\n");
  t = t.replace(/<\/h[1-6]>/gi, "\n\n");
  t = t.replace(/<li\b[^>]*>/gi, "\n• ");
  t = t.replace(/<[^>]+>/g, " ");
  t = substituirEntidades(t);
  return t;
};

export const normalizarConteudoHtml = (html: string): string =>
  htmlParaTexto(html)
    .replace(/\r\n/g, "\n")
    .replace(/\u00a0/g, " ")
    .replace(/[ \t]+\n/g, "\n")
    .replace(/\n{3,}/g, "\n\n")
    .replace(/[ \t]{2,}/g, " ")
    .trim();

export const normalizarConteudoTexto = (texto: string): string =>
  texto
    .replace(/\r\n/g, "\n")
    .replace(/\u00a0/g, " ")
    .replace(/[ \t]+\n/g, "\n")
    .replace(/\n{3,}/g, "\n\n")
    .replace(/[ \t]{2,}/g, " ")
    .trim();
