"""在電腦的瀏覽器裡用手機大小操作網頁：python3 tests/web_e2e.py（畫面存在 shots/）"""
import http.server, threading, functools, os, pathlib, json, datetime as dt
from playwright.sync_api import sync_playwright
R = pathlib.Path(__file__).resolve().parent.parent; (R / 'shots').mkdir(exist_ok=True)
class H(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *a): pass
srv = http.server.ThreadingHTTPServer(('127.0.0.1', 0), functools.partial(H, directory=str(R / 'web'))); threading.Thread(target=srv.serve_forever, daemon=True).start(); URL = f'http://127.0.0.1:{srv.server_port}/'
ok = n = 0
def T(m, c, more=''):
    global ok, n; n += 1; ok += bool(c); print('✓' if c else '✗', m, '' if c else more)
exe = {'executable_path': '/usr/bin/google-chrome'} if os.path.exists('/usr/bin/google-chrome') else {}
IOS = 'Mozilla/5.0 (iPhone; CPU iPhone OS 18_5 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.5 Mobile/15E148 Safari/604.1'
with sync_playwright() as p:
    b = p.chromium.launch(**exe)
    def page(w=384, h=832, at='2026-12-31T10:00:00+08:00', ua=None, **k):
        c = b.new_context(viewport={'width': w, 'height': h}, device_scale_factor=2, timezone_id='Asia/Taipei', locale='zh-TW', has_touch=True, is_mobile=True, accept_downloads=True, **({'user_agent': ua} if ua else {}), **k); g = c.new_page(); g.errs = []; g.on('pageerror', lambda e: g.errs.append(str(e))); g.on('console', lambda m: m.type == 'error' and g.errs.append(m.text)); g.clock.install(time=dt.datetime.fromisoformat(at)); g.goto(URL); g.evaluate('document.fonts.ready'); return g
    st = lambda g: json.loads(g.evaluate("localStorage.getItem('kuri-todo-v1')")); shot = lambda g, m: (g.wait_for_timeout(120), g.screenshot(path=str(R / f'shots/{m}.png')))
    wide = lambda g: g.evaluate('document.documentElement.scrollWidth>innerWidth')
    def add(g, t, *more):
        g.get_by_label('新增一件').click(); g.fill('#t', t)
        for m in more: g.get_by_role('button', name=m).or_(g.get_by_role('switch', name=m)).first.click()
        g.get_by_role('button', name='記下來').click()
    g = page(); shot(g, 'w01-hello'); g.get_by_role('button', name='開始').click(); shot(g, 'w02-empty')
    g.get_by_label('新增一件').click(); g.fill('#t', '下午三點回書商電話'); T('打字時抓到時間', '今天 下午 3:00' in g.inner_text('.when')); g.get_by_role('switch').click(); shot(g, 'w03-new'); g.get_by_role('button', name='記下來').click()
    i = st(g)['items'][0]; T('存好標題、時間、盯著我', i['t'] == '回書商電話' and i['at'] == 1798700400000 and i['w'], i)
    add(g, '買栗子的木屑', '今天傍晚'); add(g, '明早把雨傘帶回家'); add(g, '找上次活動的照片'); add(g, '1/5 繳電費'); T('五件都在', g.locator('.item').count() == 5); g.wait_for_timeout(50); g.evaluate("document.querySelector('#toast').classList.remove('on')"); g.clock.fast_forward(6000); shot(g, 'w04-home'); T('不會左右捲', not wide(g))
    g.get_by_role('button', name='買東西').click(); T('常用小事帶入', g.input_value('#t') == '買'); g.fill('#t', '買牛奶'); g.get_by_role('button', name='自己選').click(); g.fill('#own', '2027-01-02T09:30'); shot(g, 'w05-own'); g.get_by_role('button', name='記下來').click(); T('自己選的時間', st(g)['items'][-1]['at'] == 1798853400000, st(g)['items'][-1])
    g.locator('.item', has_text='買牛奶').locator('.box').click(); g.wait_for_timeout(420); g.clock.run_for(420); shot(g, 'w06-fly'); g.clock.run_for(1500); g.wait_for_timeout(900); g.clock.run_for(300); shot(g, 'w07-done'); T('打勾後從清單離開', g.locator('.item', has_text='買牛奶').count() == 0); T('罐子多一顆', '1 顆' in g.inner_text('#jar'))
    g.get_by_role('button', name='復原').click(); T('可以復原', g.locator('.item', has_text='買牛奶').count() == 1 and '0 顆' in g.inner_text('#jar'))
    for t in ['買牛奶', '找上次活動的照片']: g.locator('.item', has_text=t).locator('.box').click(); g.wait_for_timeout(500); g.clock.run_for(1500); g.wait_for_timeout(800); g.clock.run_for(300)
    g.locator('#jar').click(); shot(g, 'w08-jar'); T('瓜子罐有兩件', g.locator('.done').count() == 2); g.locator('.done', has_text='照片').get_by_role('button').click(); T('放回清單', g.locator('.done').count() == 1); g.get_by_label('回到桌面').click(); T('回來了', g.locator('.item', has_text='照片').count() == 1)
    g.locator('.item', has_text='電費').locator('.open').click(); g.fill('#t', '繳水電費'); shot(g, 'w09-edit'); g.get_by_role('button', name='儲存').click(); T('修改不動時間', st(g)['items'][4]['t'] == '繳水電費' and st(g)['items'][4]['at'] == 1799107200000, st(g)['items'][4])
    g.locator('.item', has_text='水電').locator('.open').click(); g.get_by_role('button', name='刪除').click(); T('刪除', g.locator('.item', has_text='水電').count() == 0); g.get_by_role('button', name='復原').click(); T('刪除可復原', g.locator('.item', has_text='水電').count() == 1)
    g.get_by_label('新增一件').click(); g.get_by_role('button', name='記下來').click(); T('空白擋下', '先寫一下' in g.inner_text('#err')); g.fill('#t', '今天早上八點打卡'); T('過去的時間有說', '已經過了' in g.inner_text('#err')); g.fill('#t', '<img src=x onerror=alert(1)>很長' + '很長' * 30); g.get_by_role('button', name='記下來').click(); shot(g, 'w10-long'); T('特殊字和長字', not wide(g) and g.locator('.item img').count() == 0)
    g.get_by_label('設定').click(); g.screenshot(path=str(R / 'shots/w11-set.png'), full_page=True); T('設定頁寬度', not wide(g)); g.fill('#word', '印'); g.get_by_role('button', name='加入').click(); T('新增常用小事', st(g)['set']['words'][-1] == '印')
    with g.expect_download() as d: g.get_by_role('button', name='存備份檔').click()
    d.value.save_as('/tmp/b.json'); g.get_by_role('button', name='清除所有資料').click(); g.get_by_role('button', name='全部清除').click(); T('清除', st(g)['items'] == []); g.get_by_label('設定').click(); g.set_input_files('#file', '/tmp/b.json'); g.get_by_role('button', name='換成備份').click(); T('讀回備份', len(st(g)['items']) == 7, len(st(g)['items']))
    g.clock.set_fixed_time(dt.datetime.fromisoformat('2026-12-31T19:10:00+08:00')); g.reload(); shot(g, 'w12-night'); T('晚上換夜燈', g.evaluate('document.documentElement.dataset.tod') == 'night'); T('過期有標示', '已過' in g.inner_text('.list')); g.get_by_label('新增一件').click(); g.fill('#t', '明天九點開會'); shot(g, 'w13-night-new'); g.get_by_label('關閉').click()
    T('沒有錯誤', not g.errs, g.errs)
    # 時間到了，畫面開著時會說
    g = page(at='2026-12-31T14:59:50+08:00'); g.get_by_role('button', name='開始').click(); add(g, '下午三點開會'); g.clock.run_for(20000); T('開著時會提醒', '時間到了' in g.inner_text('#say'), g.inner_text('#say')); shot(g, 'w14-due')
    # iPhone
    g = page(390, 844, ua=IOS); g.get_by_role('button', name='開始').click(); shot(g, 'w15-iphone'); g.get_by_role('button', name='怎麼做').click(); shot(g, 'w16-howto'); g.get_by_role('button', name='知道了').click(); g.reload(); T('說明看過就不再出現', g.locator('.tip').count() == 0)
    add(g, '明天三點看牙醫'); shot(g, 'w17-cal')
    with g.expect_download() as d: g.get_by_role('button', name='加到行事曆').click()
    t = open(d.value.path(), encoding='utf8').read(); T('行事曆檔', 'DTSTART:20270101T070000Z' in t and '看牙醫' in t and d.value.suggested_filename.endswith('.ics'), t); T('iPhone 沒有錯誤', not g.errs, g.errs)
    g = page(320, 568); g.get_by_role('button', name='開始').click(); add(g, '今天傍晚買東西和很多很多其他的事'); shot(g, 'w18-small'); T('小螢幕不會左右捲', not wide(g)); b.close()
print(f'{ok}/{n} 畫面通過'); raise SystemExit(ok != n)
