"""Gera o material e empurra para baixo (um parágrafo por vez) as figuras que deixaram
buraco no fim da página anterior. Reescreve o texto.md com a nova ordem.

Uso: python otimiza.py <dir_do_material>/texto.md <nome_saida>
Ao final, imprime o % de espaço vazio no fim de cada página e a 1ª linha da página.
"""
import os, re, subprocess, sys
from PIL import Image

HERE = os.path.dirname(os.path.abspath(__file__))
MD = os.path.abspath(sys.argv[1]); NAME = sys.argv[2]
ROOT = os.environ.get('MATERIAIS_ROOT', os.path.expanduser('~/Documentos/BoraMed-materiais'))
PDF = os.path.join(ROOT, 'saida', NAME + '.pdf')
LIMIAR = 0.13  # buraco tolerado no fim da página


def build():
    r = subprocess.run([sys.executable, os.path.join(HERE, 'build.py'), os.path.dirname(MD), NAME],
                       capture_output=True, text=True)
    if r.returncode:
        sys.exit(r.stderr)
    return r.stdout.strip().splitlines()[-1]


def gaps():
    info = subprocess.run(['pdfinfo', PDF], capture_output=True, text=True).stdout
    n = int(re.search(r'Pages:\s+(\d+)', info).group(1))
    out = []
    for p in range(1, n + 1):
        subprocess.run(['pdftoppm', '-r', '20', '-png', '-f', str(p), '-l', str(p), '-singlefile', PDF, f'/tmp/_bm_pg_{os.getpid()}'], check=True)
        im = Image.open(f'/tmp/_bm_pg_{os.getpid()}.png').convert('L'); w, h = im.size
        x0, x1, y0, y1 = int(w * .12), int(w * .9), int(h * .1), int(h * .915); last = y0
        for y in range(y0, y1):
            if any(im.getpixel((x, y)) < 200 for x in range(x0, x1, 2)): last = y
        txt = subprocess.run(['pdftotext', '-f', str(p), '-l', str(p), '-layout', PDF, '-'], capture_output=True, text=True).stdout
        lines = [l.strip() for l in txt.split('\n')
                 if l.strip() and 'BoraMed' not in l and not re.match(r'^Página \d+$', l.strip())]
        out.append((p, (y1 - last) / (y1 - y0), lines[0] if lines else ''))
    return out


for it in range(30):
    resumo = build(); g = gaps(); moved = False
    for i in range(len(g) - 1):
        p, gap, _ = g[i]
        m = re.match(r'Figura (\d+)\.', g[i + 1][2])
        if gap > LIMIAR and m:
            k = int(m.group(1))
            blocks = open(MD, encoding='utf-8').read().split('\n\n')
            j = [x for x, b in enumerate(blocks) if b.startswith(('[[FIG', '[[ESPACO'))][k - 1]
            if j + 1 < len(blocks) and not blocks[j + 1].startswith(('[[', '## ')):
                blocks[j], blocks[j + 1] = blocks[j + 1], blocks[j]
                open(MD, 'w', encoding='utf-8').write('\n\n'.join(blocks))
                print(f'figura {k} desceu um parágrafo (buraco de {gap:.0%} na pág. {p})'); moved = True
                break
    if not moved:
        break
print(resumo)
for p, gap, first in g:
    flag = '  <-- buraco' if gap > LIMIAR and p != len(g) else ''
    print(f'pág {p:2d}  vazio {gap:4.0%}  {first[:60]}{flag}')
