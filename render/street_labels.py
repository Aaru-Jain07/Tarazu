# textures for the street: the van's painted board, cartons, the neighbours' boards. All names are invented.
import asyncio, base64
from playwright.async_api import async_playwright
F='/home/claude/tarazu_repo/web/fonts/'; b=lambda p: base64.b64encode(open(F+p,'rb').read()).decode()
FACE=''.join(f"@font-face{{font-family:{n};font-weight:{w};src:url(data:font/woff2;base64,{b(f)})}}" for n,w,f in [('R',400,'rozha-one-devanagari-400-normal.woff2'),('RL',400,'rozha-one-latin-400-normal.woff2'),('H',700,'hind-devanagari-700-normal.woff2'),('HL',700,'hind-latin-700-normal.woff2')])
flower=lambda c:''.join(f'<div style="position:absolute;left:50%;top:50%;width:46px;height:46px;margin:-23px;border-radius:50% 50% 50% 0;background:{c};transform:rotate({a}deg) translate(26px,-26px)"></div>' for a in range(0,360,45))+'<div style="position:absolute;left:50%;top:50%;width:36px;height:36px;margin:-18px;border-radius:50%;background:#f5b90a"></div>'
van=f'''<div id="van" style="width:1800px;height:330px;background:#0f5a43;position:relative;border:16px solid #f5b90a;overflow:hidden"><div style="position:absolute;inset:10px;border:5px solid #fff3d2"></div>
<div style="position:absolute;left:60px;top:50%;width:190px;height:190px;margin-top:-95px">{flower('#e8452c')}</div><div style="position:absolute;right:60px;top:50%;width:190px;height:190px;margin-top:-95px">{flower('#e8452c')}</div>
<div style="text-align:center;font:400 168px/298px R;color:#ffd24a;text-shadow:6px 6px 0 #a11d10;margin-top:8px">श्री गणेश ट्रेडर्स</div></div>'''
C=[('c_atta','आटा','SURAJ','#c8321f'),('c_cheeni','चीनी','MADHUR','#1f5fae'),('c_dal','दाल','ANNAPURNA','#0d6b3c'),('c_namak','नमक','SAGAR','#7a2d08')]
car=lambda i,h,e,c:f'''<div id="{i}" style="width:640px;height:440px;background:#c39a66;position:relative;overflow:hidden"><div style="position:absolute;left:0;right:0;top:196px;height:52px;background:#d9bd8a;opacity:.75"></div>
<div style="position:absolute;left:60px;top:40px;width:520px;height:150px;font:400 128px/170px R;color:{c};text-align:center">{h}</div><div style="position:absolute;left:0;right:0;bottom:92px;text-align:center;font:700 54px HL;letter-spacing:5px;color:{c}">{e}</div><div style="position:absolute;left:0;right:0;bottom:36px;text-align:center;font:700 30px HL;color:#5a3d1c">20 x 1 kg &nbsp; HANDLE WITH CARE</div></div>'''
nb=lambda i,t,bg,c,w=1500:f'<div id="{i}" style="width:{w}px;height:260px;background:{bg};border:10px solid {c};text-align:center;font:400 150px/250px R;color:{c};overflow:hidden">{t}</div>'
html=f'<style>{FACE}*{{margin:0;box-sizing:border-box}}</style>'+van+''.join(car(*x) for x in C)+nb('nb1','शारदा टेलर्स','#1d4f86','#ffe9b8')+nb('nb2','न्यू भारत चाय','#f2dfb4','#a11d10')+'<div id="plate" style="width:420px;height:110px;background:#f5c518;border:6px solid #111;font:700 62px/104px HL;text-align:center;color:#111">TARAZU 01</div>'
async def main():
    async with async_playwright() as p:
        br=await p.chromium.launch(); pg=await br.new_page(viewport={'width':1900,'height':1200}); await pg.set_content(html); await pg.wait_for_timeout(500)
        for i in ['van','nb1','nb2','plate']+[c[0] for c in C]: await pg.locator('#'+i).screenshot(path=f'tex/{i}.png')
        await br.close()
asyncio.run(main())
