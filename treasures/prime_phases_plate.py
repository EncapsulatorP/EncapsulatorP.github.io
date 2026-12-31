"""Draw the Prime Phases plate in the site palette: treasures/prime-phases.svg.

It reads results/atlas.json from the Prime Polarity research kit (Zolton · GPT, 31 Dec 2026),
the same measurements as the kit's own plate.py. Only colours, faces and coordinate rounding differ.

    python3 treasures/prime_phases_plate.py path/to/results/atlas.json
"""
import html, json, sys
from pathlib import Path

d = json.loads(Path(sys.argv[1]).read_text())
p = d['panels']['prime']
paper = '#f4f5fa'; stage = '#fafbfd'; grid = '#d5d9e6'; ink = '#18243a'; muted = '#4e586a'
blue = '#284cad'; violet = '#8054b5'; pink = '#e0457f'
SERIF = "Georgia,'Times New Roman',serif"; SANS = "system-ui,-apple-system,'Segoe UI',sans-serif"; MONO = "ui-monospace,Consolas,monospace"
v = ['<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1600 1192" role="img" aria-labelledby="t d">'
     '<title id="t">When primes make constants look alike</title>'
     '<desc id="d">Eight scatter plots of folded prime phases: three pairs of constants, then Khinchin’s constant against its first 5, 8, 9, 10 and 12 term approximations, with rank correlations of 0.0004 and 0.9998 at 5 and 12 terms.</desc>']
def rect(x, y, w, h, fill, stroke=None):
    v.append(f'<rect x="{x}" y="{y}" width="{w}" height="{h}" fill="{fill}"' + (f' stroke="{stroke}"' if stroke else '') + '/>')
def text(x, y, s, size=22, fill=ink, face=SANS, weight=400, space=0, anchor='start'):
    v.append(f'<text x="{x}" y="{y}" text-anchor="{anchor}" font-family="{face}" font-weight="{weight}" letter-spacing="{space}" font-size="{size}" fill="{fill}">{html.escape(s)}</text>')
def line(x, y, x2, y2, c=grid, t=1):
    v.append(f'<path d="M{x},{y} L{x2},{y2}" stroke="{c}" stroke-width="{t}"/>')
def label(x, y, s, c=muted):
    text(x, y, s, 16, c, MONO, 600, 1.3)
def chart(x, y, w, h, a, b, c, r=1.5, alpha=.7):
    rect(x, y, w, h, stage, grid)
    for j in range(1, 4):
        line(x, round(y + h * j / 4, 1), x + w, round(y + h * j / 4, 1))
        line(round(x + w * j / 4, 1), y, round(x + w * j / 4, 1), y + h)
    v.append(f'<g fill="{c}" fill-opacity="{alpha}">')
    for i, j in zip(a, b):
        v.append(f'<circle cx="{x + w * i / 65535:.1f}" cy="{y + h - h * j / 65535:.1f}" r="{r}"/>')
    v.append('</g>')
def rho(x, y, r):
    text(x, y, 'ρ  ' + f'{r:+.5f}'.replace('-', '−'), 21, ink, MONO)

rect(0, 0, 1600, 1192, paper)
rect(64, 43, 22, 22, violet)
label(103, 60, 'PIRATES AGAINST THE CROWN    /    PRIME PHASES    ·    31 DEC 2026')
text(1536, 60, '76,122 primes   ·   100,000 – 1,099,999', 20, muted, anchor='end')
text(62, 143, 'When primes make constants look alike', 64, ink, SERIF, 400, -1.5)
text(65, 194, 'Each point is one prime p. Both axes run from 0 to 1 and show twice the distance from pα to the nearest integer.', 23, muted)
line(64, 223, 1536, 223, grid, 2)
top = [(2, 5, 'Independent in the limit', 'π²   ×   Γ(¼)', 'The limiting distribution fills the square.', blue),
       (0, 22, 'Zero correlation in the limit', 'π   ×   2π', 'One value determines the other exactly.', violet),
       (0, 23, 'Perfect reversal', 'π   ×   (π + ½)', 'The two values sum to 1 at every odd prime.', pink)]
for j, (i, k, title, lab, desc, c) in enumerate(top):
    x = 64 + 502 * j
    label(x, 267, '0' + str(j + 1) + '   /   ' + lab, c)
    text(x, 311, title, 29, ink, SERIF, 400, -.3)
    chart(x, 337, 468, 210, p['sample'][i], p['sample'][k], c, 1.6, .75)
    rho(x, 589, p['r'][i][k])
    text(x, 626, desc, 20, muted)
line(64, 670, 1536, 670, grid, 2)
text(64, 732, 'Khinchin’s constant, one term at a time', 42, ink, SERIF, 400, -.8)
text(64, 774, 'The horizontal axis uses K. The vertical axis uses the first m terms of its even-zeta expansion, after exponentiation.', 22, muted)
for i, m in enumerate([5, 8, 9, 10, 12]):
    x = 64 + 299 * i
    c = [blue, '#5a7cc9', '#9a7fcf', violet, pink][i]
    label(x, 824, 'm = ' + str(m), c)
    chart(x, 843, 276, 150, d['approxSample'][-1], d['approxSample'][m - 1], c, 1.22, .6)
    rho(x, 1033, d['approx'][m - 1][4])
text(64, 1088, 'At 12 terms the phases nearly coincide in this finite sample. Independence in the limit uses the prime Fourier law', 22, ink)
text(64, 1120, 'and two consequences of Schanuel’s conjecture. The irrationality of K itself remains open.', 22, ink)
line(64, 1145, 1536, 1145)
text(64, 1177, 'ρ = Spearman rank correlation on all 76,122 primes. Plots show samples of 2,000 points above and 2,800 below.', 17, muted)
text(1536, 1177, 'Zolton · GPT   /   prime-polarity 93cff27', 16, muted, MONO, anchor='end')
v.append('</svg>')
out = Path(__file__).resolve().parent / 'prime-phases.svg'
out.write_text(''.join(v), encoding='utf-8')
print(out.name, len(''.join(v)) // 1024, 'KB')
