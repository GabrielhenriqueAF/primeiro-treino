"""Baixa as animações do Open Exercises Dataset (Laurent Wu, CC BY 4.0) numa versão fixa.

Uso: python -I ferramentas/importar-animacoes.py <pasta-das-folhas-de-conferencia> [id ...]
Sem ids, importa todos os do arquivo ferramentas/exercicios-usados.txt.
Gera midia/<id>.webp (animação), midia/parado/<id>.webp (imagem parada)
e folhas com 6 quadros por exercício para a conferência visual.
"""
import io
import sys
import urllib.request
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path

from PIL import Image, ImageDraw, ImageFont, ImageSequence

VERSAO = "02e4fd1a676455a4a7624d8d2d96cb8e2fd59e70"
BASE = f"https://raw.githubusercontent.com/laurentwu/open-exercises-dataset/{VERSAO}/media/"
RAIZ = Path(__file__).resolve().parent.parent
TAMANHO = (512, 384)
QUADROS = 6
POR_FOLHA = 6


def baixar(id_):
    destino = RAIZ / "midia" / f"{id_}.webp"
    if not destino.exists():
        with urllib.request.urlopen(BASE + id_ + ".webp", timeout=60) as r:
            dados = r.read()
        img = Image.open(io.BytesIO(dados))
        if img.format != "WEBP" or getattr(img, "n_frames", 1) < 2:
            raise ValueError(f"{id_}: formato inesperado {img.format} {img.size}")
        destino.write_bytes(dados)
    img = Image.open(destino)
    quadros = [q.convert("RGB") for q in ImageSequence.Iterator(img)]
    quadros[0].save(RAIZ / "midia" / "parado" / f"{id_}.webp", quality=80)
    n = len(quadros)
    if img.size != TAMANHO:
        print("fora do padrão:", id_, img.size)
    return id_, n, [quadros[round(i * (n - 1) / (QUADROS - 1))].copy() for i in range(QUADROS)]


def main():
    folhas = Path(sys.argv[1])
    folhas.mkdir(parents=True, exist_ok=True)
    ids = sys.argv[2:] or (RAIZ / "ferramentas" / "exercicios-usados.txt").read_text("utf8").split()
    with ThreadPoolExecutor(8) as ex:
        resultados = list(ex.map(baixar, ids))
    w, h = 256, 192
    fonte = ImageFont.load_default(16)
    for f in range(0, len(resultados), POR_FOLHA):
        grupo = resultados[f:f + POR_FOLHA]
        folha = Image.new("RGB", (w * QUADROS, (h + 22) * len(grupo)), "white")
        d = ImageDraw.Draw(folha)
        for l, (id_, n, qs) in enumerate(grupo):
            y = l * (h + 22)
            d.rectangle((0, y, w * QUADROS, y + 21), fill="#222")
            d.text((6, y + 1), f"{id_}  ({n} quadros)", fill="white", font=fonte)
            for c, q in enumerate(qs):
                q.thumbnail((w, h))
                folha.paste(q, (c * w + (w - q.width) // 2, y + 22))
        folha.save(folhas / f"folha-{f // POR_FOLHA + 1:02d}.png")
    total = sum(p.stat().st_size for p in (RAIZ / "midia").glob("*.webp"))
    print(len(resultados), "animações,", round(total / 1e6, 1), "MB")


main()
