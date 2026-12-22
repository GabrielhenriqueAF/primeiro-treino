"""Junta a tabela TACO (NEPA/UNICAMP) com alimentos-comuns.txt e grava app/dados/alimentos.js.

Uso: python -I ferramentas/importar-alimentos.py <pasta com food.csv e nutrients.csv>
Os CSV vêm de https://github.com/raulfdm/taco-api (references/csv).
"""
import csv, json, re, sys
from pathlib import Path

RAIZ = Path(__file__).resolve().parent.parent
FORA = {'591'}  # coco verde sem valores
GORDURA_PURA = '4'  # categoria em que proteína e carboidrato vazios são zero


def ler(pasta, nome):
    with open(Path(pasta) / nome, encoding='utf8') as f:
        return list(csv.DictReader(f))


def medida(texto):
    nomes, gramas = texto.strip().rsplit('=', 1)
    um, varios = nomes.split('/')
    resto = varios.split(' ')[len(um.split(' ')):]
    return [' '.join([um, *resto]), varios, float(gramas) if '.' in gramas else int(gramas)]


def comuns():
    for linha in (RAIZ / 'ferramentas/alimentos-comuns.txt').read_text('utf8').splitlines():
        if linha.strip() and not linha.startswith('#'):
            codigo, nome, medidas = (p.strip() for p in linha.split(' ; '))
            yield codigo, nome, [medida(m) for m in medidas.split(' | ')]


def limpar(nome):
    nome = re.sub(r'\s+', ' ', nome).strip()
    nome = re.sub(r'/10minutos', '', nome)
    return re.sub(r' \d$', '', nome).replace('Lingüiça', 'Linguiça').replace('mingnon', 'mignon').replace(',cozido', ', cozido')


def main(pasta):
    nutrientes = {n['foodId']: n for n in ler(pasta, 'nutrients.csv')}
    taco = {}
    for a in ler(pasta, 'food.csv'):
        n = nutrientes.get(a['id'], {})
        valores = [n.get(k) or '' for k in ('kcal', 'protein', 'carbohydrates', 'lipids')]
        if a['categoryId'] == GORDURA_PURA:
            valores = [v or '0' for v in valores]
        if a['id'] in FORA or '' in valores:
            continue
        kcal, p, c, g = map(float, valores)
        taco[a['id']] = {'nome': limpar(a['name']), 'kcal': kcal, 'p': p, 'c': c, 'g': g}
    saida = []
    for codigo, nome, medidas in comuns():
        if codigo.startswith('usda:'):
            numero, kcal, p, c, g = codigo[5:].split(',')
            item = {'id': f'u{numero}', 'nome': nome, 'kcal': float(kcal), 'p': float(p), 'c': float(c), 'g': float(g), 'fonte': 'USDA'}
        else:
            t = taco.pop(codigo)
            item = {'id': f't{codigo}', **t, 'nome': nome, 'tambem': t['nome']}
        saida.append({**item, 'medidas': medidas})
    total_comuns = len(saida)
    saida += [{'id': f't{k}', **v} for k, v in taco.items()]
    enxuto = lambda x: int(x) if isinstance(x, float) and x == int(x) else x
    linhas = [json.dumps({k: enxuto(v) for k, v in i.items()}, ensure_ascii=False, separators=(',', ':')) for i in saida]
    texto = ('// Gerado por ferramentas/importar-alimentos.py. Não edite aqui: mude ferramentas/alimentos-comuns.txt e gere de novo.\n'
             '// Valores por 100 g. Fonte: TACO, 4a edição (NEPA/UNICAMP); os marcados com USDA vêm do FoodData Central.\n'
             'export const ALIMENTOS = [\n' + ',\n'.join(linhas) + ',\n];\n')
    (RAIZ / 'app/dados/alimentos.js').write_text(texto, 'utf8', newline='\n')
    print(len(saida), 'alimentos,', total_comuns, 'comuns com medida caseira')


main(sys.argv[1])
