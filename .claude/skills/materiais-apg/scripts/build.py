"""Gera PDF (identidade visual BoraMed) e DOCX a partir de um texto.md.

Uso: python build.py <dir_do_material> <nome_saida>

O material fica em <dir_do_material>/texto.md e as figuras em <dir_do_material>/imagens/.
Saída: $MATERIAIS_ROOT/saida/<nome_saida>.pdf e .docx (padrão ~/Documentos/BoraMed-materiais).

Formato do texto.md (blocos separados por linha em branco):
  # Título
  > subtítulo (uma linha)
  @short Nome curto para o cabeçalho
  ## H2
  parágrafo com **termo** em negrito
  [[FIG arquivo.png | legenda | fonte | altura_mm]]   ("a.png+b.png" empilha; altura opcional)
  [[ESPACO descrição]]                               (só em último caso)
"""
import base64, html, os, re, subprocess, sys, tempfile
from pypdf import PdfReader, PdfWriter

SKILL = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
ASSETS = os.path.join(SKILL, 'assets')
ROOT = os.environ.get('MATERIAIS_ROOT', os.path.expanduser('~/Documentos/BoraMed-materiais'))
IMGDIR = os.path.join(ROOT, 'imagens')
FONTS = ('<link href="https://fonts.googleapis.com/css2?family=Outfit:wght@600;700'
         '&family=Work+Sans:ital,wght@0,400;0,600;0,700;1,400&display=swap" rel="stylesheet">')


def parse(path):
    doc = {'title': '', 'subtitle': '', 'short': '', 'blocks': []}
    for raw in open(path, encoding='utf-8').read().split('\n\n'):
        b = raw.strip()
        if not b:
            continue
        if b.startswith('# '):
            lines = b.split('\n')
            doc['title'] = lines[0][2:].strip()
            for l in lines[1:]:
                if l.startswith('> '): doc['subtitle'] = l[2:].strip()
                elif l.startswith('@short '): doc['short'] = l[7:].strip()
        elif b.startswith('## '):
            doc['blocks'].append(('h2', b[3:].strip()))
        elif b.startswith('[[FIG '):
            parts = [p.strip() for p in b[6:-2].split('|')]
            parts += [''] * (4 - len(parts))
            doc['blocks'].append(('fig', parts[0], parts[1], parts[2], parts[3]))
        elif b.startswith('[[ESPACO '):
            doc['blocks'].append(('esp', b[9:-2].strip()))
        else:
            doc['blocks'].append(('p', ' '.join(b.split('\n'))))
    return doc


def resolve(doc):
    """Figura cujo arquivo não existe vira caixa de espaço (e avisa no terminal)."""
    bl = []
    for b in doc['blocks']:
        if b[0] == 'fig' and not all(os.path.exists(os.path.join(IMGDIR, f)) for f in b[1].split('+')):
            print('FALTA imagem:', b[1])
            bl.append(('esp', b[2] + (f'. Sugestão: {b[3]}' if b[3] else '')))
        else:
            bl.append(b)
    doc['blocks'] = bl


def inline(t):
    t = html.escape(t, quote=False)
    return re.sub(r'\*\*(.+?)\*\*', r'<strong>\1</strong>', t)


def data_uri(p):
    ext = os.path.splitext(p)[1].lower().lstrip('.')
    mime = 'image/jpeg' if ext in ('jpg', 'jpeg') else 'image/png'
    return f'data:{mime};base64,' + base64.b64encode(open(p, 'rb').read()).decode()


CSS_CONTENT = """
@page{size:A4;margin:29mm 20mm 25mm 22mm}
@page:first{margin-top:93mm}
html,body{margin:0;background:transparent}
body{font-family:'Work Sans',sans-serif;font-size:10.4pt;line-height:1.62;color:#2a2838}
p{margin:0 0 3.2mm;text-align:justify;hyphens:auto;orphans:3;widows:3}
strong{color:#5b21d6;font-weight:700}
h2{font-family:'Outfit',sans-serif;font-weight:700;font-size:15.5pt;color:#16123a;line-height:1.25;
   margin:7mm 0 3.6mm;padding-left:4.2mm;position:relative;break-after:avoid;page-break-after:avoid}
h2:first-child{margin-top:0}
h2::before{content:"";position:absolute;left:0;top:.5mm;bottom:.5mm;width:1.1mm;border-radius:.6mm;
   background:linear-gradient(#7c3aed,#ec4899)}
figure{margin:4.5mm 0 5mm;text-align:center;break-inside:avoid;page-break-inside:avoid}
figure img{display:block;margin:0 auto;max-width:136mm;object-fit:contain}
figure img+img{margin-top:2mm}
figcaption{font-size:8.6pt;line-height:1.45;color:#6b6880;margin-top:2.4mm;padding:0 6mm}
figcaption b{color:#5b21d6;font-style:normal}
figcaption i{font-style:italic}
.esp{margin:4.5mm auto 5mm;width:140mm;box-sizing:border-box;border:1.4px dashed #b8b6c4;background:#f6f5f9;
   border-radius:2mm;padding:9mm 8mm;text-align:center;color:#7a7890;font-style:italic;font-size:9.4pt;break-inside:avoid}
"""


def content_html(doc):
    out, n = [], 0
    for b in doc['blocks']:
        if b[0] == 'h2':
            out.append(f'<h2>{inline(b[1])}</h2>')
        elif b[0] == 'p':
            out.append(f'<p>{inline(b[1])}</p>')
        elif b[0] == 'fig':
            n += 1
            fl = b[1].split('+')
            h = b[4] or ('62' if len(fl) > 1 else '96')
            imgs = ''.join(f'<img style="max-height:{h}mm" src="{data_uri(os.path.join(IMGDIR, f))}">' for f in fl)
            cap = inline(b[2]).rstrip('.')
            out.append(f'<figure>{imgs}<figcaption><b>Figura {n}.</b> <i>{cap}</i></figcaption></figure>')
        elif b[0] == 'esp':
            n += 1
            out.append(f'<div class="esp">[ Espaço para imagem {n}: {inline(b[1])} ]</div>')
    return (f'<!doctype html><html lang="pt-BR"><head><meta charset="utf-8">{FONTS}'
            f'<style>{CSS_CONTENT}</style></head><body>{"".join(out)}</body></html>')


CSS_DECOR = """
@page{size:A4;margin:0}
html,body{margin:0}
body{font-family:'Work Sans',sans-serif}
.pg{width:210mm;height:297mm;position:relative;overflow:hidden;page-break-after:always;background:#fff}
.pg:last-child{page-break-after:auto}
.strip{position:absolute;left:0;top:0;bottom:0;width:4.6mm;background:linear-gradient(#8a5af5,#7529b8 45%,#fa5a7c)}
.wm{position:absolute;right:-30mm;top:120mm;width:120mm;opacity:.05}
.hdr{position:absolute;left:22mm;right:20mm;top:9.5mm;height:10mm;border-bottom:.35mm solid #e7e1f8;display:flex;align-items:center;justify-content:space-between}
.hdr img{height:6mm}
.hdr span{font-size:7.6pt;color:#8b889c;letter-spacing:.1mm}
.ftr{position:absolute;left:22mm;right:20mm;bottom:9mm;border-top:.35mm solid #e7e1f8;padding-top:3mm;display:flex;justify-content:space-between;font-size:7.6pt}
.ftr b{color:#5b1fc4;font-weight:700}.ftr span{color:#8b889c}
.cover{position:absolute;left:0;top:0;width:210mm;height:79mm;background:linear-gradient(110deg,#0b0a20 0%,#15104a 45%,#3a1aa8 100%);overflow:hidden}
.cover .wmc{position:absolute;right:-22mm;top:-14mm;width:115mm;opacity:.17}
.cover .logo{position:absolute;left:25mm;top:12mm;height:7.5mm}
.cover h1{position:absolute;left:25mm;right:22mm;top:27mm;margin:0;font-family:'Outfit',sans-serif;font-weight:700;
   font-size:24pt;line-height:1.14;color:#fff;letter-spacing:-.2mm}
.cover p{position:absolute;left:25mm;right:28mm;margin:0;font-style:italic;font-size:10.2pt;line-height:1.5;color:#a5b4fc}
.band{position:absolute;left:0;top:79mm;width:210mm;height:2mm;background:linear-gradient(90deg,#8f5cf2,#c55cb8,#fe5c7b)}
.pg.first .strip{top:81mm}
"""


def decor_html(doc, npages, sub_top_mm):
    logo_d = data_uri(os.path.join(ASSETS, 'logo_dark.png'))
    logo_l = data_uri(os.path.join(ASSETS, 'logo_light.png'))
    wm = data_uri(os.path.join(ASSETS, 'watermark.png'))
    short = html.escape(doc['short'] or doc['title'])
    pages = []
    for i in range(1, npages + 1):
        parts = ['<div class="strip"></div>', f'<img class="wm" src="{wm}">']
        if i == 1:
            parts += [f'<div class="cover"><img class="wmc" src="{wm}"><img class="logo" src="{logo_l}">'
                      f'<h1>{html.escape(doc["title"])}</h1>'
                      f'<p style="top:{sub_top_mm}mm">{html.escape(doc["subtitle"])}</p></div><div class="band"></div>']
        else:
            parts.append(f'<div class="hdr"><img src="{logo_d}"><span>BoraMed · {short}</span></div>')
        parts.append(f'<div class="ftr"><b>BoraMed</b><span>Página {i}</span></div>')
        pages.append(f'<div class="pg{" first" if i == 1 else ""}">{"".join(parts)}</div>')
    return (f'<!doctype html><html lang="pt-BR"><head><meta charset="utf-8">{FONTS}'
            f'<style>{CSS_DECOR}</style></head><body>{"".join(pages)}</body></html>')


def chrome_pdf(html_text, out_pdf, tmp):
    src = os.path.join(tmp, os.path.basename(out_pdf) + '.html')
    open(src, 'w', encoding='utf-8').write(html_text)
    subprocess.run(['google-chrome', '--headless=new', '--disable-gpu', '--no-pdf-header-footer',
                    '--virtual-time-budget=15000', '--run-all-compositor-stages-before-draw',
                    f'--print-to-pdf={out_pdf}', 'file://' + src], check=True,
                   stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)


def build_pdf(doc, out_pdf):
    """Conteúdo (fundo transparente) por cima de uma camada de decoração com o mesmo nº de páginas."""
    with tempfile.TemporaryDirectory() as tmp:
        cpdf = os.path.join(tmp, 'content.pdf'); dpdf = os.path.join(tmp, 'decor.pdf')
        chrome_pdf(content_html(doc), cpdf, tmp)
        content = PdfReader(cpdf); n = len(content.pages)
        two_lines = len(doc['title']) > 38
        chrome_pdf(decor_html(doc, n, 52 if two_lines else 42), dpdf, tmp)
        w = PdfWriter(clone_from=dpdf)
        for i in range(n):
            w.pages[i].merge_page(content.pages[i])
        w.add_metadata({'/Title': doc['title'], '/Author': 'BoraMed'})
        with open(out_pdf, 'wb') as f:
            w.write(f)
    return n


def build_docx(doc, out_docx):
    from docx import Document
    from docx.shared import Pt, Mm, RGBColor
    from docx.enum.text import WD_ALIGN_PARAGRAPH
    from docx.oxml.ns import qn
    from docx.oxml import OxmlElement
    from PIL import Image
    NAVY, PURPLE = RGBColor(0x16, 0x12, 0x3a), RGBColor(0x5b, 0x21, 0xd6)
    BODY, GRAY = RGBColor(0x2a, 0x28, 0x38), RGBColor(0x6b, 0x68, 0x80)
    d = Document()
    sec = d.sections[0]
    sec.page_width, sec.page_height = Mm(210), Mm(297)
    sec.top_margin, sec.bottom_margin, sec.left_margin, sec.right_margin = Mm(25), Mm(22), Mm(22), Mm(20)
    st = d.styles['Normal']; st.font.name = 'Work Sans'; st.font.size = Pt(10.5); st.font.color.rgb = BODY
    st.element.rPr.rFonts.set(qn('w:eastAsia'), 'Work Sans')
    st.paragraph_format.space_after = Pt(6); st.paragraph_format.line_spacing = 1.35

    def runs(p, text, size=None, italic=False, color=None):
        for i, part in enumerate(re.split(r'\*\*(.+?)\*\*', text)):
            if not part: continue
            r = p.add_run(part)
            if i % 2: r.bold = True; r.font.color.rgb = PURPLE
            elif color: r.font.color.rgb = color
            if italic: r.italic = True
            if size: r.font.size = Pt(size)

    hp = sec.header.paragraphs[0]
    r = hp.add_run('BoraMed'); r.bold = True; r.font.color.rgb = PURPLE; r.font.size = Pt(8)
    r = hp.add_run('\t\t' + (doc['short'] or doc['title'])); r.font.size = Pt(8); r.font.color.rgb = GRAY
    fp = sec.footer.paragraphs[0]; fp.alignment = WD_ALIGN_PARAGRAPH.CENTER
    r = fp.add_run('Página '); r.font.size = Pt(8); r.font.color.rgb = GRAY
    for kind, txt in (('begin', None), (None, 'PAGE'), ('end', None)):
        r = fp.add_run(); r.font.size = Pt(8); r.font.color.rgb = GRAY
        if kind:
            e = OxmlElement('w:fldChar'); e.set(qn('w:fldCharType'), kind); r._r.append(e)
        else:
            e = OxmlElement('w:instrText'); e.set(qn('xml:space'), 'preserve'); e.text = txt; r._r.append(e)

    p = d.add_paragraph(); p.alignment = WD_ALIGN_PARAGRAPH.CENTER
    r = p.add_run(doc['title']); r.bold = True; r.font.size = Pt(22); r.font.color.rgb = NAVY; r.font.name = 'Outfit'
    p = d.add_paragraph(); p.alignment = WD_ALIGN_PARAGRAPH.CENTER
    runs(p, doc['subtitle'], size=10.5, italic=True, color=GRAY)
    pPr = p._p.get_or_add_pPr(); b = OxmlElement('w:pBdr'); bt = OxmlElement('w:bottom')
    for k, v in (('val', 'single'), ('sz', '8'), ('space', '6'), ('color', '5B21D6')): bt.set(qn('w:' + k), v)
    b.append(bt); pPr.append(b)

    n = 0
    for blk in doc['blocks']:
        if blk[0] == 'h2':
            p = d.add_paragraph(); p.paragraph_format.space_before = Pt(14); p.paragraph_format.keep_with_next = True
            r = p.add_run(blk[1]); r.bold = True; r.font.size = Pt(14.5); r.font.color.rgb = NAVY; r.font.name = 'Outfit'
        elif blk[0] == 'p':
            p = d.add_paragraph(); p.alignment = WD_ALIGN_PARAGRAPH.JUSTIFY; runs(p, blk[1])
        elif blk[0] == 'fig':
            n += 1
            for f in blk[1].split('+'):
                path = os.path.join(IMGDIR, f); w, h = Image.open(path).size
                width = min(140, 115 * w / h)
                p = d.add_paragraph(); p.alignment = WD_ALIGN_PARAGRAPH.CENTER; p.paragraph_format.keep_with_next = True
                p.add_run().add_picture(path, width=Mm(width))
            p = d.add_paragraph(); p.alignment = WD_ALIGN_PARAGRAPH.CENTER
            r = p.add_run(f'Figura {n}. '); r.bold = True; r.font.size = Pt(8.8); r.font.color.rgb = PURPLE
            r = p.add_run(blk[2].rstrip('.') + '.'); r.italic = True; r.font.size = Pt(8.8); r.font.color.rgb = GRAY
        elif blk[0] == 'esp':
            n += 1
            p = d.add_paragraph(); p.alignment = WD_ALIGN_PARAGRAPH.CENTER
            pPr = p._p.get_or_add_pPr(); bd = OxmlElement('w:pBdr')
            for side in ('top', 'left', 'bottom', 'right'):
                e = OxmlElement('w:' + side)
                for k, v in (('val', 'dashed'), ('sz', '8'), ('space', '8'), ('color', 'B8B6C4')): e.set(qn('w:' + k), v)
                bd.append(e)
            pPr.append(bd); shd = OxmlElement('w:shd')
            for k, v in (('val', 'clear'), ('color', 'auto'), ('fill', 'F6F5F9')): shd.set(qn('w:' + k), v)
            pPr.append(shd)
            r = p.add_run(f'[ Espaço para imagem {n}: {blk[1]} ]'); r.italic = True; r.font.color.rgb = GRAY; r.font.size = Pt(9.5)
    d.core_properties.title = doc['title']; d.core_properties.author = 'BoraMed'
    d.save(out_docx)


if __name__ == '__main__':
    mdir, name = os.path.abspath(sys.argv[1]), sys.argv[2]
    if os.path.isdir(os.path.join(mdir, 'imagens')):
        IMGDIR = os.path.join(mdir, 'imagens')
    doc = parse(os.path.join(mdir, 'texto.md')); resolve(doc)
    outdir = os.path.join(ROOT, 'saida'); os.makedirs(outdir, exist_ok=True)
    n = build_pdf(doc, os.path.join(outdir, name + '.pdf'))
    build_docx(doc, os.path.join(outdir, name + '.docx'))
    words = sum(len(b[1].split()) for b in doc['blocks'] if b[0] == 'p')
    figs = sum(1 for b in doc['blocks'] if b[0] == 'fig'); esp = sum(1 for b in doc['blocks'] if b[0] == 'esp')
    print(f'ok: {n} páginas, {words} palavras, {figs} figuras, {esp} espaços vazios')
