"""Desenha o ícone do app (um halter branco no vermelho dos músculos) em icones/."""
from pathlib import Path
from PIL import Image, ImageDraw

PASTA = Path(__file__).resolve().parent.parent / 'icones'
PASTA.mkdir(exist_ok=True)
FUNDO, BRANCO = (210, 58, 30), (255, 255, 255)
G = 2048


def halter(escala):
    img = Image.new('RGB', (G, G), FUNDO)
    camada = Image.new('L', (G, G), 0)
    d = ImageDraw.Draw(camada)
    def peca(x, largura, altura, raio):
        l, a = largura * escala * G, altura * escala * G
        cx = G / 2 + x * escala * G
        d.rounded_rectangle([cx - l / 2, G / 2 - a / 2, cx + l / 2, G / 2 + a / 2], raio * escala * G, fill=255)
    peca(0, .56, .085, .02)
    for lado in (-1, 1):
        peca(lado * .235, .105, .50, .045)
        peca(lado * .355, .085, .33, .04)
        peca(lado * .43, .06, .085, .03)
    img.paste(BRANCO, mask=camada.rotate(35, resample=Image.BICUBIC))
    return img


normal, recorte = halter(.86), halter(.68)
for nome, img, lado in [('192', normal, 192), ('512', normal, 512), ('180', normal, 180), ('32', normal, 32), ('512-recorte', recorte, 512)]:
    img.resize((lado, lado), Image.LANCZOS).save(PASTA / f'{nome}.png', optimize=True)
