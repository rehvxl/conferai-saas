"""Extrai os contornos de glifos de uma fonte OFL como caminhos SVG (eixo y já invertido).

Uso: python3 extrair-contornos.py <fonte.ttf> <texto> [eixo=valor ...]
Ex.:  python3 extrair-contornos.py "Newsreader[opsz,wght].ttf" conferai opsz=72 wght=600
Saída: JSON {upm, ascender, xHeight, glifos:[{c, adv, d}]} em unidades da fonte.
Só a Opção 1 (Remissão) usa contornos de fonte; as Opções 2 e 3 são geometria escrita à mão.
"""
import json, sys
from fontTools.ttLib import TTFont
from fontTools.varLib.instancer import instantiateVariableFont
from fontTools.pens.svgPathPen import SVGPathPen
from fontTools.pens.transformPen import TransformPen

fonte, texto, *eixos = sys.argv[1:]
f = TTFont(fonte)
if "fvar" in f:
    f = instantiateVariableFont(f, {k: float(v) for k, v in (e.split("=") for e in eixos)})
gs, cmap = f.getGlyphSet(), f.getBestCmap()
out = []
for ch in texto:
    n = cmap[ord(ch)]
    pen = SVGPathPen(gs, ntos=lambda v: ("%.1f" % v).rstrip("0").rstrip("."))
    gs[n].draw(TransformPen(pen, (1, 0, 0, -1, 0, 0)))
    out.append({"c": ch, "adv": gs[n].width, "d": pen.getCommands()})
os2 = f["OS/2"]
print(json.dumps({"upm": f["head"].unitsPerEm, "xHeight": getattr(os2, "sxHeight", None),
                  "ascender": f["hhea"].ascent, "glifos": out}, ensure_ascii=False))
