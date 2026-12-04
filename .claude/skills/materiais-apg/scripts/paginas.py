"""Folha de contato das páginas do PDF final, para revisão visual.
Uso: python paginas.py <arquivo.pdf> <saida.png> [colunas=7] [dpi=30]"""
import glob, os, subprocess, sys, tempfile
from PIL import Image

pdf, out = sys.argv[1], sys.argv[2]
cols = int(sys.argv[3]) if len(sys.argv) > 3 else 7
dpi = sys.argv[4] if len(sys.argv) > 4 else '30'
with tempfile.TemporaryDirectory() as tmp:
    subprocess.run(['pdftoppm', '-r', dpi, '-png', pdf, os.path.join(tmp, 'p')], check=True)
    ims = [Image.open(f) for f in sorted(glob.glob(os.path.join(tmp, 'p-*.png')))]
    w, h = ims[0].size; rows = (len(ims) + cols - 1) // cols
    c = Image.new('RGB', (cols * (w + 8), rows * (h + 8)), '#777')
    for k, i in enumerate(ims):
        c.paste(i, ((k % cols) * (w + 8), (k // cols) * (h + 8)))
    c.save(out)
print(out)
