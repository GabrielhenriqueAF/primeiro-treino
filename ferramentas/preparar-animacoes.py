"""Monta as animações finais: baixa do acervo, corta o que veio com defeito e tira o fundo branco.

Uso: python -I ferramentas/preparar-animacoes.py <pasta-originais> <pasta-desenhos> [id ...]
Sem ids, prepara todos os de ferramentas/exercicios-usados.txt.
O acervo é o Open Exercises Dataset (Laurent Wu, CC BY 4.0), numa versão fixa. Os desenhos são as poses
refeitas por IA a partir dele: <pasta-desenhos>/<id>/g1.png, g2.png... Eles não ficam guardados no projeto:
sem a pasta, não dá para montar de novo os que têm "desenhos" em montagem-animacoes.json. O que vale é a pasta midia.
O fundo transparente deixa a mesma imagem servir no tema claro e no escuro.
"""
import json
import site
import sys
import urllib.request
from concurrent.futures import ProcessPoolExecutor
from pathlib import Path

sys.path.append(site.getusersitepackages())
import cv2
import numpy as np
from PIL import Image, ImageSequence

VERSAO = "02e4fd1a676455a4a7624d8d2d96cb8e2fd59e70"
BASE = f"https://raw.githubusercontent.com/laurentwu/open-exercises-dataset/{VERSAO}/media/"
RAIZ = Path(__file__).resolve().parent.parent
TAMANHO = (512, 384)
MONTAGEM = json.loads((RAIZ / "ferramentas" / "montagem-animacoes.json").read_text(encoding="utf8"))


def alfa(rgb, vaos=(), proteger=(), corpo=(), vistos=None):
    """Devolve o quadro com transparência e a máscara dos vãos fechados que foram abertos.
    vaos: áreas [x0,y0,x1,y1] (torre de pesos, colunas) onde qualquer pedaço branco cercado é fundo.
    Fora delas, um pedaço cercado só é fundo se tiver o branco idêntico ao de fora e for liso até a linha:
    a pele clareia aos poucos, o fundo não.
    proteger: áreas em que a regra acima erra e nada deve ser aberto.
    corpo: áreas de mão, braço ou perna muito brancos, em que a linha escura em volta não quer dizer vão.
    vistos: vãos já reconhecidos em outros quadros, para o mesmo vão não piscar entre branco e transparente."""
    H, W = rgb.shape[:2]
    def dentro_de(areas, x, y, larg, alt): return any(x >= a * W and y >= b * H and x + larg <= c * W and y + alt <= d * H for a, b, c, d in areas)
    m = rgb.min(axis=2); croma = rgb.max(axis=2).astype(np.int16) - m
    bordas = np.concatenate([m[0], m[-1], m[:, 0], m[:, -1]]); fundo = float(np.percentile(bordas, 50))
    liso = cv2.medianBlur(m, 3)
    # As linhas escuras engordam 2 pixels: assim o preenchimento nao escapa por falhas do contorno.
    gordo = cv2.erode(liso, np.ones((5, 5), np.uint8))
    gordo[croma > 10] = 0
    # Fundo de fora: cresce a partir da moldura enquanto o tom muda devagar. Passa pela sombra, para no contorno.
    base = np.where(gordo >= 205, cv2.GaussianBlur(liso, (5, 5), 0), 0).astype(np.uint8); mascara = np.zeros((H + 2, W + 2), np.uint8)
    moldura = [(x, y) for x in range(0, W, 4) for y in (0, H - 1)] + [(x, y) for y in range(0, H, 4) for x in (0, W - 1)]
    for x, y in moldura:
        if base[y, x] >= fundo - 8 and not mascara[y + 1, x + 1]: cv2.floodFill(base, mascara, (x, y), 0, 3, 3, 4 | (255 << 8) | cv2.FLOODFILL_MASK_ONLY)
    fora = (mascara[1:-1, 1:-1] > 0).astype(np.uint8)
    # Vaos fechados (entre as colunas do aparelho): so quando tem exatamente o tom do fundo.
    nivel = float(np.median(m[fora > 0])) if fora.any() else fundo
    passa = (liso >= nivel - 22) & (croma < 16)
    def crescer(vezes):
        nonlocal fora
        for _ in range(vezes): fora = ((fora == 1) | ((cv2.dilate(fora, np.ones((3, 3), np.uint8)) == 1) & passa)).astype(np.uint8)
    crescer(3)  # chega na linha de fora, para a sobra em volta do desenho nao se juntar aos vaos
    abertos = np.zeros_like(fora)
    perto_do_escuro = cv2.erode(m, np.ones((7, 7), np.uint8))
    livre = (croma < 9) & (fora == 0)
    n, rot, st, _ = cv2.connectedComponentsWithStats((livre & (liso >= nivel - 11)).astype(np.uint8), connectivity=4)
    for k in range(1, n):
        x, y, larg, alt, area = st[k]
        if area >= 12 and dentro_de(vaos, x, y, larg, alt): abertos[rot == k] = 1
    n, rot, st, _ = cv2.connectedComponentsWithStats((livre & (abertos == 0) & (liso >= nivel - 4)).astype(np.uint8), connectivity=4)
    _, pele, st_pele, _ = cv2.connectedComponentsWithStats((livre & (liso >= nivel - 26)).astype(np.uint8), connectivity=4)
    for k in range(1, n):
        x, y, larg, alt, area = st[k]
        if area < 45 or dentro_de(proteger, x, y, larg, alt): continue
        aqui = rot == k; dentro = m[aqui]
        inteiro = area / st_pele[np.bincount(pele[aqui]).argmax()][4]
        repetido = vistos is not None and vistos[aqui].mean() > 0.6
        # Vao tem linha escura em volta; brilho na pele, nao.
        anel = (cv2.dilate(aqui.astype(np.uint8), np.ones((3, 3), np.uint8)) == 1) & ~aqui
        cercado = area >= 140 and not dentro_de(corpo, x, y, larg, alt) and (perto_do_escuro[anel] < 130).mean() >= 0.45
        if cercado or (inteiro > 0.62 and (repetido or (np.median(dentro) >= nivel - 1.5 and dentro.mean() >= nivel - 2.5))): abertos[aqui] = 1
    fora |= abertos
    crescer(5)  # o mesmo para os vaos
    n, rot, st, _ = cv2.connectedComponentsWithStats(1 - fora, connectivity=8)
    for k in range(1, n):
        if st[k][4] < 30 and m[rot == k].min() > 150: fora[rot == k] = 1
    perto = cv2.dilate(fora, np.ones((3, 3), np.uint8)) - fora
    # Fora do desenho sobra so a sombra: preto com pouca opacidade. Na borda, o branco misturado sai da cor.
    escuro = np.clip((nivel - m.astype(np.float32)) / nivel, 0, 1)
    escuro_liso = cv2.GaussianBlur(escuro, (9, 9), 0)
    A = np.full((H, W), 255, np.float32); cor = rgb.astype(np.float32)
    A[fora == 1] = np.where(escuro_liso[fora == 1] < 0.03, 0, np.round(escuro_liso[fora == 1] * 32) * 8); cor[fora == 1] = 0
    b = (perto == 1) & (croma < 25); a = np.clip(escuro[b] * 1.6, 0.05, 1)
    cor[b] = np.clip((cor[b] - nivel * (1 - a[:, None])) / a[:, None], 0, 255); A[b] = a * 255
    return np.dstack([cor, A]).round().astype(np.uint8), abertos


def no_tamanho(im):
    im = Image.alpha_composite(Image.new("RGBA", im.size, "white"), im.convert("RGBA")).convert("RGB")
    if im.size == TAMANHO:
        return np.array(im)
    canto = im.getpixel((2, 2))
    im.thumbnail(TAMANHO, Image.LANCZOS) if im.width > TAMANHO[0] else None
    escala = min(TAMANHO[0] / im.width, TAMANHO[1] / im.height)
    im = im.resize((round(im.width * escala), round(im.height * escala)), Image.LANCZOS)
    tela = Image.new("RGB", TAMANHO, canto)
    tela.paste(im, ((TAMANHO[0] - im.width) // 2, (TAMANHO[1] - im.height) // 2))
    return np.array(tela)


def original(id_, pasta):
    p = Path(pasta) / f"{id_}.webp"
    if not p.exists():
        with urllib.request.urlopen(BASE + id_ + ".webp", timeout=60) as r:
            p.write_bytes(r.read())
    im = Image.open(p)
    quadros = [(no_tamanho(s), s.info.get("duration") or 180) for s in ImageSequence.Iterator(im)]
    return [q for q, _ in quadros], [d for _, d in quadros]


def vai_e_volta(n, passo, ponta, meio):
    """Tempos de uma ida e volta em n quadros: para um pouco no começo e no meio do movimento."""
    ordem = list(range(n)) + list(range(n - 2, 0, -1))
    return ordem, [ponta if k == 0 else meio if k == n - 1 else passo for k in ordem]


def montar(id_, originais, desenhos):
    m = MONTAGEM.get(id_, {})
    if "desenhos" in m:
        q = [no_tamanho(Image.open(Path(desenhos) / id_ / f"g{n}.png")) for n in m["desenhos"]]
        ordem, tempos = vai_e_volta(len(q), 320, 800, m.get("segura", 800))
        return q, ordem, tempos
    q, tempos = original(m.get("origem", id_), originais)
    if "remendo" in m:
        x0, y0, x1, y1, n = m["remendo"]
        larg, alt = TAMANHO
        r = np.s_[int(y0 * alt):int(y1 * alt), int(x0 * larg):int(x1 * larg)]
        fixo = q[n - 1][r].copy()
        for f in q:
            f[r] = fixo
    escolhidos = m.get("quadros")
    if "ida" in m:
        a, b = m["ida"]
        escolhidos = list(range(a, b + 1)) if a < b else list(range(a, b - 1, -1))
    if not escolhidos:
        return q, list(range(len(q))), tempos
    q = [q[n - 1] for n in escolhidos]
    ordem, tempos = vai_e_volta(len(q), max(130, 1500 // len(q)), 420, m.get("segura", 420))
    return q, ordem, tempos


def fazer(args):
    id_, originais, desenhos = args
    q, ordem, tempos = montar(id_, originais, desenhos)
    m = MONTAGEM.get(id_, {})
    areas = {"vaos": m.get("vaos", ()), "proteger": m.get("proteger", ()), "corpo": m.get("corpo", ())}
    vistos = np.maximum.reduce([alfa(f, **areas)[1] for f in q])
    prontos = [alfa(f, **areas, vistos=vistos) for f in q]
    im = [Image.fromarray(p, "RGBA") for p, _ in prontos]
    saida = RAIZ / "midia" / f"{id_}.webp"
    im[ordem[0]].save(saida, save_all=True, append_images=[im[k] for k in ordem[1:]], duration=tempos, loop=0, quality=58, method=4, alpha_quality=55, kmin=9, kmax=17)
    im[0].save(RAIZ / "midia" / "parado" / f"{id_}.webp", quality=74, method=6, alpha_quality=70)
    return id_, saida.stat().st_size


if __name__ == "__main__":
    originais, desenhos, *ids = sys.argv[1:]
    Path(originais).mkdir(parents=True, exist_ok=True)
    (RAIZ / "midia" / "parado").mkdir(parents=True, exist_ok=True)
    ids = ids or (RAIZ / "ferramentas" / "exercicios-usados.txt").read_text(encoding="utf8").split()
    with ProcessPoolExecutor(6) as ex:
        feitos = list(ex.map(fazer, [(i, originais, desenhos) for i in ids]))
    print(f"{len(feitos)} prontas, {sum(f[1] for f in feitos) / 1e6:.1f} MB")
