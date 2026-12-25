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


def alfa(rgb, vaos=(), proteger=(), corpo=(), furos=(), membro=(), vistos=None):
    """Devolve o quadro com transparência e a máscara dos vãos fechados que foram abertos.
    vaos: áreas [x0,y0,x1,y1] (torre de pesos, colunas) onde qualquer pedaço branco cercado é fundo.
    Fora delas, um pedaço cercado só é fundo se tiver o branco idêntico ao de fora e for liso até a linha:
    a pele clareia aos poucos, o fundo não.
    proteger: áreas em que a regra acima erra e nada deve ser aberto.
    corpo: áreas de mão, braço ou perna muito brancos, em que a linha escura em volta não quer dizer vão.
    furos: áreas em que sobrou fundo entre o corpo e o aparelho; abre o branco liso, cercado de traço, que tem o meio nelas.
    membro: pontos dentro de um braço ou perna em que o contorno deste quadro tem falha e o fundo entrou; devolve o membro.
        Com mais de um par de números, é o próprio contorno do membro.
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
    if furos:
        n, rot, st, meio = cv2.connectedComponentsWithStats(((m >= nivel - 7) & (croma < 8) & (fora == 0) & (abertos == 0)).astype(np.uint8), connectivity=4)
        for k in range(1, n):
            aqui = rot == k; cx, cy = meio[k][0] / W, meio[k][1] / H
            if st[k][4] < 60 or not any(a <= cx <= c and b <= cy <= d for a, b, c, d in furos): continue
            anel = (cv2.dilate(aqui.astype(np.uint8), np.ones((7, 7), np.uint8)) == 1) & ~aqui
            if ((m[anel] < 140) | (fora[anel] == 1)).mean() > 0.26: abertos[aqui] = 1
    fora |= abertos
    crescer(5)  # o mesmo para os vaos
    n, rot, st, _ = cv2.connectedComponentsWithStats(1 - fora, connectivity=8)
    for k in range(1, n):
        if st[k][4] < 30 and m[rot == k].min() > 150: fora[rot == k] = 1
    if membro:
        # O contorno engorda 3 pixels e tapa a falha; o miolo que sobra cresce de volta até a linha.
        redondo = cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (7, 7))
        tinta = ((liso < 205) | (croma > 14)).astype(np.uint8)
        _, rot = cv2.connectedComponents(1 - cv2.dilate(tinta, redondo), connectivity=4)
        for x, y, *resto in membro:
            if resto:  # contorno falho demais: o membro vem desenhado, ponto a ponto, por cima da linha
                pontos = np.array([x, y, *resto]).reshape(-1, 2) * (W, H)
                corpo_todo = cv2.fillPoly(np.zeros((H, W), np.uint8), [pontos.round().astype(np.int32)], 1)
                fora[corpo_todo == 1] = 0; abertos[corpo_todo == 1] = 0
                continue
            k = rot[int(y * H), int(x * W)]
            if k == 0 or (rot == k).sum() > 0.05 * W * H: raise ValueError(f"ponto {x}, {y} não caiu dentro de um membro fechado")
            corpo_todo = cv2.dilate((rot == k).astype(np.uint8), cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (9, 9)))
            fora[corpo_todo == 1] = 0; abertos[corpo_todo == 1] = 0
        n, rot, st, _ = cv2.connectedComponentsWithStats(fora, connectivity=4)
        for k in range(1, n):
            if st[k][4] < 60: fora[rot == k] = 0; abertos[rot == k] = 0  # furinhos na emenda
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


def recorte(im, area):
    """Aproxima um desenho que ficou pequeno no quadro."""
    return im.crop([round(v * n) for v, n in zip(area, (im.width, im.height) * 2)]) if area else im


def original(id_, pasta):
    p = Path(pasta) / f"{id_}.webp"
    if not p.exists():
        with urllib.request.urlopen(BASE + id_ + ".webp", timeout=60) as r:
            p.write_bytes(r.read())
    im = Image.open(p)
    quadros = [(no_tamanho(s), s.info.get("duration") or 180) for s in ImageSequence.Iterator(im)]
    return [q for q, _ in quadros], [d for _, d in quadros]


def escurecer_parede(rgb, area):
    """A parede vem quase da cor do fundo. Pinta de cinza só o pedaço ligado à beirada dela, sem entrar no corpo."""
    H, W = rgb.shape[:2]
    x0, y0, x1, y1 = (int(v * n) for v, n in zip(area, (W, H, W, H)))
    m = rgb.min(axis=2)
    traco = cv2.dilate((cv2.medianBlur(m, 3) < 200).astype(np.uint8), np.ones((3, 3), np.uint8))
    livre = np.zeros((H, W), np.uint8)
    livre[y0:y1, x0:x1] = ((m >= 170) & (m <= 243) & (traco == 0))[y0:y1, x0:x1]
    _, rot = cv2.connectedComponents(livre, connectivity=4)
    beirada = np.unique(rot[y0:y1, x0 + 4:x0 + 9])
    parede = cv2.dilate(np.isin(rot, beirada[beirada > 0]).astype(np.uint8), np.ones((5, 5), np.uint8)) == 1
    parede[:, :x0] = parede[:, x1:] = False
    pronto = rgb.astype(np.float32)
    pronto[parede] *= 0.74
    return pronto.round().astype(np.uint8)


def separar_da_pele(rgb, tom):
    """Escurece um pouco o desenho e limpa a sujeira clara solta em volta dele, para a pele não ser confundida com o fundo."""
    m = rgb.min(axis=2)
    corpo = cv2.morphologyEx((cv2.medianBlur(m, 5) < tom).astype(np.uint8), cv2.MORPH_OPEN, np.ones((5, 5), np.uint8))
    n, rot, st, _ = cv2.connectedComponentsWithStats(corpo, connectivity=8)
    dentro = cv2.dilate(np.isin(rot, [k for k in range(1, n) if st[k][4] > 400]).astype(np.uint8), np.ones((3, 3), np.uint8)) == 1
    limpo = np.where((~dentro & (m > 200))[:, :, None], np.median(rgb[:8].reshape(-1, 3), axis=0), rgb * 0.93)
    return limpo.round().astype(np.uint8)


def dentro(area, forma):
    """Máscara da área: caixa [x0,y0,x1,y1] ou lista de pontos [[x,y], ...], sempre de 0 a 1."""
    H, W = forma
    pontos = [[area[0], area[1]], [area[2], area[1]], [area[2], area[3]], [area[0], area[3]]] if not isinstance(area[0], list) else area
    mascara = np.zeros((H, W), np.uint8)
    cv2.fillPoly(mascara, [np.array([[round(x * W), round(y * H)] for x, y in pontos], np.int32)], 1)
    return mascara == 1


def recolorir(rgb, regras, quadro):
    """Troca a cor do músculo pintado errado no desenho original, sem mexer no traço nem na sombra.
    Vermelho é o músculo principal, laranja é o que ajuda e pele é sem cor."""
    alvo = {"vermelho": np.array([0.90, 0.27, 0.22]), "laranja": np.array([1.0, 0.66, 0.38]), "pele": np.array([0.93, 0.93, 0.93])}
    for r in regras:
        a, b = r.get("quadros", [1, 999])
        if not a <= quadro <= b: continue
        cor = rgb.astype(np.float32); alto = cor.max(axis=2); baixo = cor.min(axis=2); croma = alto - baixo
        matiz = 60 * (cor[:, :, 1] - cor[:, :, 2]) / np.maximum(croma, 1)
        quente = (croma >= 7) & (cor[:, :, 0] >= alto - 1) & (matiz > -25) & (matiz < 55)
        tom = {"tudo": quente, "vermelho": quente & (matiz < 17), "laranja": quente & (matiz >= 17)}[r["de"]]
        onde = tom & dentro(r["area"], rgb.shape[:2])
        # A cor clareia até virar pele: a força dela diz quanto do tom novo entra.
        cheia = np.interp(matiz, [4, 26], [0.74, 0.60]); forca = np.clip(croma / np.maximum(alto, 1) / cheia, 0, 1)[:, :, None]
        claro = (alto * np.interp(matiz, [4, 26], [1.03, 0.98]))[:, :, None]
        pronto = np.clip(claro, 0, 246) * (alvo["pele"] * (1 - forca) + alvo[r["para"]] * forca)
        rgb = np.where(onde[:, :, None], pronto, cor).round().clip(0, 255).astype(np.uint8)
    return rgb


def apagar_solto(rgb, area):
    """Apaga risco escuro solto dentro da área (um olho desenhado só em alguns quadros). O que encosta na borda da área fica."""
    H, W = rgb.shape[:2]
    x0, y0, x1, y1 = (int(v * n) for v, n in zip(area, (W, H, W, H)))
    pedaco = rgb[y0:y1, x0:x1].copy()
    n, rot, st, _ = cv2.connectedComponentsWithStats((pedaco.min(axis=2) < 205).astype(np.uint8), connectivity=8)
    soltos = [k for k in range(1, n) if st[k][0] > 0 and st[k][1] > 0 and st[k][0] + st[k][2] < x1 - x0 and st[k][1] + st[k][3] < y1 - y0]
    mascara = cv2.dilate(np.isin(rot, soltos).astype(np.uint8), np.ones((5, 5), np.uint8))
    rgb = rgb.copy(); rgb[y0:y1, x0:x1] = cv2.inpaint(pedaco, mascara, 5, cv2.INPAINT_TELEA)
    return rgb


def vai_e_volta(n, passo, ponta, meio):
    """Tempos de uma ida e volta em n quadros: para um pouco no começo e no meio do movimento."""
    ordem = list(range(n)) + list(range(n - 2, 0, -1))
    return ordem, [ponta if k == 0 else meio if k == n - 1 else passo for k in ordem]


def montar(id_, originais, desenhos):
    m = MONTAGEM.get(id_, {})
    if "desenhos" in m:
        q = [no_tamanho(recorte(Image.open(Path(desenhos) / id_ / f"g{n}.png"), m.get("recorte"))) for n in m["desenhos"]]
        ordem, tempos = vai_e_volta(len(q), 320, 800, m.get("segura", 800))
        return q, ordem, tempos
    q, tempos = original(m.get("origem", id_), originais)
    if "cores" in m:
        q = [recolorir(f, m["cores"], n) for n, f in enumerate(q, 1)]
    if "apagar" in m:
        q = [apagar_solto(f, m["apagar"]) for f in q]
    if m.get("riscoNoAlto"):
        for f in q: f[:4] = f[4]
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
    if not m.get("volta", True):
        return q, list(range(len(q))), [700] + [260] * (len(q) - 2) + [900]
    ordem, tempos = vai_e_volta(len(q), max(130, 1500 // len(q)), 420, m.get("segura", 420))
    return q, ordem, tempos


def fazer(args):
    id_, originais, desenhos = args
    q, ordem, tempos = montar(id_, originais, desenhos)
    m = MONTAGEM.get(id_, {})
    areas = {"vaos": m.get("vaos", ()), "proteger": m.get("proteger", ()), "corpo": m.get("corpo", ()), "furos": m.get("furos", ())}
    if "separar" in m:
        q = [separar_da_pele(f, m["separar"]) for f in q]
    if "parede" in m:
        q = [escurecer_parede(f, m["parede"]) for f in q]
    membros = [[ponto for n, *ponto in m.get("membro", ()) if n == k] for k in range(1, len(q) + 1)]
    vistos = np.maximum.reduce([alfa(f, **areas, membro=x)[1] for f, x in zip(q, membros)])
    prontos = [alfa(f, **areas, membro=x, vistos=vistos) for f, x in zip(q, membros)]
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
