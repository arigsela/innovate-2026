# Makes arcade/cheatsheet.pdf from arcade/cheatsheet.md, to print:
#
#   python3 arcade/scripts/cheatsheet-pdf.py
#
# It writes a page to print and lets Google Chrome save it as a PDF. It needs no packages. It knows only what that file uses:
# headings, tables, code blocks, lists (with check boxes), paragraphs, `code` and **bold**.
import html, os, re, subprocess, tempfile
HERE = os.path.dirname(os.path.abspath(__file__))
src = os.path.join(HERE, '..', 'cheatsheet.md')
pdf = os.path.abspath(os.path.join(HERE, '..', 'cheatsheet.pdf'))
out = os.path.join(tempfile.mkdtemp(), 'cheatsheet.html')
CHROME = '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome'
lines = open(src).read().split('\n')
# Sections that stay in the .md but are left out of the printed sheet: a "## " heading that
# starts with one of these, and everything under it up to the next "## " heading.
LEAVE_OUT = ('Before the room fills', 'If something breaks')
kept, skipping = [], False
for l in lines:
    if l.startswith('## '): skipping = l[3:].startswith(LEAVE_OUT)
    if not skipping: kept.append(l)
lines = kept
def inline(t):
    t = html.escape(t, quote=False)
    t = re.sub(r'`([^`]+)`', r'<code>\1</code>', t)
    t = re.sub(r'\*\*([^*]+)\*\*', r'<b>\1</b>', t)
    return t
cells = lambda row: [c.strip() for c in row.strip().strip('|').split('|')]
o, i = [], 0
while i < len(lines):
    l = lines[i]
    if l.startswith('```'):
        j = i + 1; code = []
        while not lines[j].startswith('```'): code.append(lines[j]); j += 1
        o.append('<pre>' + html.escape('\n'.join(code), quote=False) + '</pre>'); i = j + 1; continue
    m = re.match(r'^(#{1,3}) (.*)', l)
    if m:
        n = len(m.group(1)); text = m.group(2)
        clock = re.match(r'^(\d+:\d\d) · (.*)', text) if n == 3 else None
        o.append(f'<h{n}>' + (f'<span class="clock">{clock.group(1)}</span>{inline(clock.group(2))}' if clock else inline(text)) + f'</h{n}>'); i += 1; continue
    if l.startswith('|'):
        rows = []
        while i < len(lines) and lines[i].startswith('|'): rows.append(lines[i]); i += 1
        head, body = cells(rows[0]), [cells(r) for r in rows[2:]]
        o.append(f'<table class="c{len(head)}"><thead><tr>' + ''.join(f'<th>{inline(c)}</th>' for c in head) + '</tr></thead><tbody>'
                 + ''.join('<tr>' + ''.join(f'<td>{inline(c)}</td>' for c in r) + '</tr>' for r in body) + '</tbody></table>'); continue
    if re.match(r'^(- |\d+\. )', l):
        ordered = not l.startswith('- '); items = []
        while i < len(lines) and (re.match(r'^(- |\d+\. )', lines[i]) or (lines[i].startswith('  ') and lines[i].strip())):
            if re.match(r'^(- |\d+\. )', lines[i]): items.append(re.sub(r'^(- |\d+\. )', '', lines[i]))
            else: items[-1] += ' ' + lines[i].strip()
            i += 1
        def item(t):
            box = t.startswith('[ ] ')
            return f'<li class="{"box" if box else ""}">' + inline(t[4:] if box else t) + '</li>'
        tag = 'ol' if ordered else 'ul'
        o.append(f'<{tag}>' + ''.join(item(t) for t in items) + f'</{tag}>'); continue
    if not l.strip(): i += 1; continue
    para = []
    while i < len(lines) and lines[i].strip() and not re.match(r'^(#|\||```|- |\d+\. )', lines[i]): para.append(lines[i].strip()); i += 1
    o.append('<p>' + inline(' '.join(para)) + '</p>')
css = '''
@page { size: Letter; margin: 13mm 13mm 14mm; }
* { box-sizing: border-box; }
body { font: 10.5pt/1.38 -apple-system, "Helvetica Neue", Arial, sans-serif; color: #111; margin: 0; }
h1 { font-size: 20pt; margin: 0 0 4pt; }
h2 { font-size: 13.5pt; margin: 14pt 0 4pt; padding-bottom: 2pt; border-bottom: 1.5pt solid #111; break-after: avoid; }
h3 { font-size: 12pt; margin: 12pt 0 4pt; break-after: avoid; }
h3 .clock { display: inline-block; min-width: 3.2em; margin-right: .5em; padding: 1pt 5pt; border-radius: 3pt; background: #111; color: #fff; font-variant-numeric: tabular-nums; text-align: center; }
p { margin: 4pt 0; }
ul, ol { margin: 4pt 0; padding-left: 16pt; }
li { margin: 2pt 0; }
li.box { list-style: none; position: relative; }
li.box::before { content: ""; position: absolute; left: -14pt; top: 2.5pt; width: 8pt; height: 8pt; border: 1pt solid #111; }
code { font: 9pt "SF Mono", Menlo, Consolas, monospace; background: #eee; padding: 0 2.5pt; border-radius: 2pt; }
pre { font: 7.8pt/1.4 "SF Mono", Menlo, Consolas, monospace; background: #f1f1f1; border: .5pt solid #bbb; border-radius: 3pt; padding: 5pt 7pt; margin: 5pt 0; white-space: pre-wrap; break-inside: avoid; }
table { width: 100%; border-collapse: collapse; margin: 5pt 0 6pt; }
th, td { border: .6pt solid #777; padding: 3.5pt 5pt; vertical-align: top; text-align: left; }
th { background: #e6e6e6; font-size: 9.5pt; }
tr { break-inside: avoid; }
table.c2 td:first-child { width: 44%; }
table.c3 td:first-child { width: 24%; }
b { font-weight: 700; }
'''
open(out, 'w').write(f'<!doctype html><html lang="en"><head><meta charset="utf-8"><title>Cheat sheet · 35 minutes with Tap Rush</title><style>{css}</style></head><body>' + '\n'.join(o) + '</body></html>')
subprocess.run([CHROME, '--headless=new', '--disable-gpu', '--no-pdf-header-footer', f'--print-to-pdf={pdf}', 'file://' + out], check=True, stderr=subprocess.DEVNULL)
print('Wrote', pdf)
