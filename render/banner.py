"""Builds docs/hero.svg, the animated README banner. Needs: pip install fonttools brotli"""
import base64, io, os
from fontTools import subset
from fontTools.ttLib import TTFont
R = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..')
def font(file, text):
    f = TTFont(f'{R}/web/fonts/{file}'); o = subset.Options(); o.layout_features = ['*']; o.flavor = 'woff2'
    s = subset.Subsetter(o); s.populate(text=text); s.subset(f); f.flavor = 'woff2'; b = io.BytesIO(); f.save(b); return base64.b64encode(b.getvalue()).decode()
D = 11  # seconds in one loop
LINES = ['Ravi ne 500 ka saman liya', '200 diye', 'baaki 300 khate mein']
AT = [(4, 20), (32, 40), (52, 66)]   # % of the loop: typing starts, typing ends
STEP = 11.4                          # width of one letter in the monospace line
face = ''.join(f"@font-face{{font-family:'{n}';src:url(data:font/woff2;base64,{font(f, t)}) format('woff2')}}" for n, f, t in (
    ('RL', 'rozha-one-latin-400-normal.woff2', 'Tarazu0123456789 Hhisab,rTkodu.'), ('RD', 'rozha-one-devanagari-400-normal.woff2', 'तराज़ू'), ('H', 'hind-latin-600-normal.woff2', ' abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789.,₹')))
hold = lambda name, a, b, pre, post: f'@keyframes {name}{{0%,{a}%{{{pre}}}{b}%,97%{{{post}}}100%{{{pre}}}}}'
css = face + '''
.r{font-family:RL,Georgia,serif}.d{font-family:RD,'Noto Serif Devanagari',serif}.h{font-family:H,'Segoe UI',Arial,sans-serif;font-weight:600}.m{font:600 19px ui-monospace,Consolas,'DejaVu Sans Mono',monospace;fill:#0d3b2d}
.b,.pl,.pr,.t0,.t1,.t2,.goods,.coins,.slip,.ok,.s0,.s1,.s2{animation-duration:%ds;animation-iteration-count:infinite;animation-timing-function:cubic-bezier(.34,1.35,.5,1)}
.b{transform-origin:900px 104px;animation-name:b}.pl{animation-name:pl}.pr{animation-name:pr}''' % D
# the beam: level, goods land (left down), cash lands (half way), the khata slip lands (level)
def swing(name, f):
    v = {0: 0, 21: 0, 25: 1, 41: 1, 45: .55, 67: .55, 71: 0, 97: 0, 100: 0}
    return f'@keyframes {name}{{' + ''.join(f'{k}%{{transform:{f(x)}}}' for k, x in v.items()) + '}'
css += swing('b', lambda x: f'rotate({-9 * x:g}deg)') + swing('pl', lambda x: f'translateY({23.5 * x:g}px)') + swing('pr', lambda x: f'translateY({-23.5 * x:g}px)')
for i, (line, (a, z)) in enumerate(zip(LINES, AT)):
    n = len(line); css += f'.t{i}{{animation-name:t{i};animation-timing-function:steps({n})}}@keyframes t{i}{{0%,{a}%{{transform:scaleX(0)}}{z}%,97%{{transform:scaleX(1)}}97.01%,100%{{transform:scaleX(0)}}}}'
for c, a in (('goods', 19), ('coins', 39), ('slip', 65)): css += f'.{c}{{animation-name:{c};animation-timing-function:cubic-bezier(.5,0,.9,.6)}}' + f'@keyframes {c}{{0%,{a}%{{opacity:0;transform:translateY(-64px)}}{a + .4}%{{opacity:1;transform:translateY(-64px)}}{a + 2.6}%,96%{{opacity:1;transform:none}}99%,100%{{opacity:0;transform:none}}}}'
css += '.ok{animation-name:ok;transform-origin:900px 330px}' + hold('ok', 71, 74, 'opacity:0;transform:scale(.8)', 'opacity:1;transform:none')
css += '@media(prefers-reduced-motion:reduce){*{animation:none!important}}'
y = [214, 246, 278]
typed = ''.join(f'<clipPath id="c{i}"><rect class="t{i}" x="84" y="{y[i]-20}" width="{len(l)*STEP+2:g}" height="28" style="transform-origin:84px 0"/></clipPath>' for i, l in enumerate(LINES))
text = ''.join(f'<text x="84" y="{y[i]}" class="m" textLength="{len(l)*STEP:g}" clip-path="url(#c{i})">{l}</text>' for i, l in enumerate(LINES))
def pan(x, cls, goods): return f'<g class="{cls}"><path d="M{x} 104l-46 112M{x} 104l46 112M{x} 104v112" stroke="#d9a93f" stroke-width="2" stroke-dasharray="5 2.5" fill="none"/>{goods}<path d="M{x-64} 216h128q-14 36-64 36t-64-36z" fill="url(#g)" stroke="#8a5a12" stroke-width="1.5"/><path d="M{x-64} 216h128" stroke="#ffe7a6" stroke-width="3" stroke-linecap="round"/></g>'
pouch = lambda x, w, h, c, t: f'<g><rect x="{x}" y="{216-h}" width="{w}" height="{h}" rx="4" fill="{c}"/><rect x="{x}" y="{216-h+h*.36:g}" width="{w}" height="{h*.34:g}" fill="#fff5dc"/><text x="{x+w/2}" y="{216-h+h*.6:g}" text-anchor="middle" class="h" style="font-size:10px" fill="{c}">{t}</text></g>'
L = pan(745, 'pl', '<g class="goods">' + pouch(706, 36, 50, '#c8412b', 'atta') + pouch(745, 36, 40, '#2f6fb0', 'namak') + '</g>')
coin = ''.join(f'<ellipse cx="{x}" cy="{yy}" rx="17" ry="5.5" fill="#f3c04b" stroke="#8a5a12"/>' for x, yy in ((1026, 211), (1026, 204), (1027, 197), (1025, 190)))
Rr = pan(1055, 'pr', f'<g class="coins">{coin}</g><g class="slip"><rect x="1051" y="166" width="46" height="50" rx="2" fill="#fffdf6" stroke="#c8412b" stroke-width="2"/><text x="1074" y="186" text-anchor="middle" class="h" style="font-size:11px" fill="#c8412b">khata</text><text x="1074" y="204" text-anchor="middle" class="h" style="font-size:13px" fill="#0d3b2d">₹300</text></g>')
svg = f'''<svg xmlns="http://www.w3.org/2000/svg" width="1200" height="372" viewBox="0 0 1200 372" role="img" aria-label="Tarazu. Ravi took goods worth 500, paid 200, and 300 went on the khata: the scale comes level. Har hisaab, barabar.">
<defs><linearGradient id="g" x1="0" x2="0" y1="0" y2="1"><stop offset="0" stop-color="#f0c868"/><stop offset="1" stop-color="#a8721c"/></linearGradient><linearGradient id="bg" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#11583f"/><stop offset="1" stop-color="#0a3d2e"/></linearGradient>{typed}<style>{css}</style></defs>
<rect width="1200" height="372" rx="18" fill="url(#bg)"/><rect x="12" y="12" width="1176" height="348" rx="10" fill="none" stroke="#f3b51c" stroke-width="2.5"/>
<text x="60" y="122" class="r" font-size="82" fill="#fff8e6">Tarazu<tspan class="d" dx="24" font-size="70" fill="#f3b51c">तराज़ू</tspan></text>
<text x="63" y="160" class="h" font-size="21" fill="#cfe6d8">The kirana owner says it once. Tarazu does the hisaab.</text>
<rect x="60" y="182" width="500" height="116" rx="8" fill="#fffdf6"/>{text}
<text x="63" y="332" class="h" font-size="17" fill="#f3c04b">Khata, delivery check, stock and closing, in the words of the shop</text>
<path d="M893 104h14l5 190h-24z" fill="url(#g)"/><path d="M836 306q10-18 48-20h32q38 2 48 20z" fill="url(#g)"/>
<g class="b"><path d="M745 99.5q155 -13 310 0v9q-155 -5 -310 0z" fill="url(#g)"/><path d="M896 104l4-44 4 44z" fill="#fff0c2"/></g><circle cx="900" cy="104" r="11" fill="#f0c868" stroke="#8a5a12" stroke-width="2"/>
{L}{Rr}
<g class="ok"><text x="900" y="342" text-anchor="middle" class="r" font-size="28" fill="#fff8e6">Har hisaab, barabar</text></g>
</svg>'''
open(f'{R}/docs/hero.svg', 'w', encoding='utf-8').write(svg); print(len(svg), 'bytes')
