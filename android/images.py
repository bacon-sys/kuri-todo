#!/usr/bin/env python3
"""用 web/kuri.js 畫出小工具、通知、圖示要用的圖。改了畫法後執行：python3 android/images.py（要有 playwright、Pillow）"""
import base64, io, pathlib
from PIL import Image
from playwright.sync_api import sync_playwright
R = pathlib.Path(__file__).resolve().parent.parent; OUT = R / 'android/res/drawable-nodpi'; WEB = R / 'web'
POSES = {'sit': "pose:0", 'happy': "pose:10", 'wave': "pose:4", 'nap': "pose:0,face:'shut'"}
import os; exe = {'executable_path': '/usr/bin/google-chrome'} if os.path.exists('/usr/bin/google-chrome') else {}
with sync_playwright() as p:
    b = p.chromium.launch(**exe); g = b.new_page(device_scale_factor=3); g.set_content('<body></body>'); g.add_script_tag(path=str(WEB / 'kuri.js'))
    def grab(js): return Image.open(io.BytesIO(base64.b64decode(g.evaluate("()=>{const c=document.createElement('canvas');" + js + ";return c.toDataURL('image/png')}").split(',')[1]))).convert('RGBA')
    def crop(im): return im.crop(im.getchannel('A').point(lambda a: 255 if a > 12 else 0).getbbox())
    def fit(im, m): im = im.copy(); im.thumbnail((m, m), Image.LANCZOS); return im
    for n, d in POSES.items(): fit(crop(grab("Kuri.draw(c,{seeds:0,%s})" % d)), 420).save(OUT / f'k_{n}.webp', quality=86, method=6)
    HEAD = "c.style.width=c.style.height='300px';document.body.append(c);Kuri.icon(c);c.remove()"
    h = crop(grab(HEAD)); fit(h, 380).save(OUT / 'k_head.webp', quality=88, method=6)
    # 右下角的打勾牌子，讓人分得出是待辦
    TAG = "const x=c.getContext('2d');c.width=c.height=300;x.fillStyle='#FFF8EA';x.beginPath();x.arc(150,150,144,0,7);x.fill();x.fillStyle='#A85B24';x.beginPath();x.arc(150,150,124,0,7);x.fill();x.strokeStyle='#fff';x.lineWidth=36;x.lineCap=x.lineJoin='round';x.beginPath();x.moveTo(92,156);x.lineTo(134,198);x.lineTo(212,112);x.stroke()"
    tag = grab(TAG)
    def icon(size, scale, bg=None):
        im = Image.new('RGBA', (size, size), bg or (0, 0, 0, 0)); w = int(size * scale); k = fit(h.resize((w, h.height * w // h.width), Image.LANCZOS), size); x, y = (size - k.width) // 2, int((size - k.height) * .46); im.alpha_composite(k, (x, y))
        t = tag.resize((int(w * .4),) * 2, Image.LANCZOS); im.alpha_composite(t, (x + k.width - int(t.width * .86), y + k.height - int(t.height * .8))); return im
    BG = (243, 217, 168, 255)
    icon(432, .56).save(OUT / 'icon_fg.webp', quality=90, method=6)
    for n in (180, 192, 512): icon(n * 2, .82, BG).resize((n, n), Image.LANCZOS).convert('RGB').save(WEB / f'icon-{n}.png', optimize=True)
    icon(1024, .6, BG).resize((512, 512), Image.LANCZOS).convert('RGB').save(WEB / 'icon-mask.png', optimize=True)
    b.close()
