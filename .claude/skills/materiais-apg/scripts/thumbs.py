"""Folha de contato com o nome de cada imagem, para escolher figuras extraídas.
Uso: python thumbs.py '<glob>' <saida.png> <colunas> [lado_px=260]
Ignora imagens com lado menor que 100 px (ícones, marcadores)."""
import glob, os, sys
from PIL import Image, ImageDraw

files = [f for f in sorted(glob.glob(sys.argv[1])) if min(Image.open(f).size) > 100]
cols = int(sys.argv[3]); T = int(sys.argv[4]) if len(sys.argv) > 4 else 260
rows = (len(files) + cols - 1) // cols
c = Image.new('RGB', (cols * (T + 10), max(1, rows) * (T + 30)), 'white'); d = ImageDraw.Draw(c)
for k, f in enumerate(files):
    im = Image.open(f).convert('RGB'); im.thumbnail((T, T))
    x = (k % cols) * (T + 10); y = (k // cols) * (T + 30)
    c.paste(im, (x, y)); d.text((x + 2, y + T + 5), os.path.basename(f), fill='red')
c.save(sys.argv[2])
