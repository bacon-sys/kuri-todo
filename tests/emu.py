# 在模擬手機上實際操作 App：記事情、允許通知、等鬧鐘響、從通知和小工具打勾
import subprocess as sp, re, time, json, os, datetime as dt, xml.etree.ElementTree as ET
os.makedirs('shots', exist_ok=True); log = []; import atexit; atexit.register(lambda: open('shots/log.txt', 'w').write('\n'.join(log + ([] if done else ['✗ 測試中途停掉'])))); done = False; ok = all_ = 0; P = 'tw.bacon.kuritodo'
def sh(c, t=60):
    try: return sp.run(['adb', 'shell', c], capture_output=True, text=True, timeout=t).stdout.strip()
    except sp.TimeoutExpired: return ''
def say(*a): print(*a, flush=True); log.append(' '.join(map(str, a)))
def T(n, c, more=''):
    global ok, all_; all_ += 1; ok += bool(c); say('✓' if c else '✗', n, '' if c else more)
def shot(n): time.sleep(1.2); open(f'shots/{n}.png', 'wb').write(sp.run(['adb', 'exec-out', 'screencap', '-p'], capture_output=True, timeout=60).stdout)
def nodes():
    for _ in range(4):
        sh('uiautomator dump /sdcard/u.xml'); x = sp.run(['adb', 'exec-out', 'cat', '/sdcard/u.xml'], capture_output=True).stdout
        try: l = list(ET.fromstring(x).iter('node'))
        except ET.ParseError: time.sleep(1); continue
        # 模擬器自己的桌面偶爾沒反應，跳出來的視窗會擋住畫面，先關掉
        if not any("isn't responding" in (n.get('text') or '') and '栗子' not in n.get('text') for n in l): return l
        for n in l:
            if n.get('text') in ('Close app', 'Wait'): a, b, c, d = map(int, re.findall(r'\d+', n.get('bounds'))); sh(f'input tap {(a + c) // 2} {(b + d) // 2}'); time.sleep(2); break
    return []
def find(t, tries=8):
    for _ in range(tries):
        for n in nodes():
            if re.search(t, n.get('text') or '') or re.search(t, n.get('content-desc') or ''):
                a, b, c, d = map(int, re.findall(r'\d+', n.get('bounds')))
                if c > a and d > b: return (a + c) // 2, (b + d) // 2
        time.sleep(1)
def tap(t, tries=8):
    p = find(t, tries)
    if not p: say('  找不到', t); return False
    sh(f'input tap {p[0]} {p[1]}'); time.sleep(1); return True
def settle(t):
    # 鍵盤彈出來時按鈕會往上移，等位置不動了再按
    a = None
    for _ in range(8):
        b = find(t, 3)
        if b and b == a: return
        a = b; time.sleep(.7)
def state():
    try: return json.loads(sh(f'cat /data/data/{P}/files/state.json'))
    except Exception: return {}
def setclock(t): sh(f"date {t:%m%d%H%M%Y.%S}"); time.sleep(2)

sp.run(['adb', 'root']); time.sleep(4); sp.run(['adb', 'wait-for-device'])
for c in ['settings put global auto_time 0', 'settings put global hide_error_dialogs 1', 'settings put global window_animation_scale 0', 'settings put global transition_animation_scale 0', 'settings put system time_12_24 24', 'settings put secure immersive_mode_confirmations confirmed', 'settings put secure show_ime_with_hard_keyboard 1']: sh(c)
def zone():
    for _ in range(10):
        if sh('date +%z') == '+0800': return
        sh('service call alarm 3 s16 Asia/Taipei'); sh('setprop persist.sys.timezone Asia/Taipei'); time.sleep(3)
zone()
D = lambda d, h, m, s=0: dt.datetime(2026, 12, d, h, m, s)
MS = lambda d, h, m: int(dt.datetime(2026, 12, d, h, m, tzinfo=dt.timezone(dt.timedelta(hours=8))).timestamp() * 1000)
def notes(): return sh('dumpsys notification --noredact | grep -E "NotificationRecord|android.title=|android.text=" | grep -A2 bacon')
def app(): sh(f'am start -W -n {P}/.MainActivity'); time.sleep(3)
def share(t): sh(f"am start -W -a android.intent.action.SEND -t text/plain --es android.intent.extra.TEXT '{t}' -n {P}/.MainActivity"); time.sleep(3); settle('^記下來$')
def items(): return {i['t']: i for i in state().get('items', [])}
def widgets(n): sh('am start -W -n t.host/.Main'); time.sleep(3); shot(n)
def shade(): sh('cmd statusbar expand-notifications'); time.sleep(2)
def action(t):
    if not find(t, 1):
        # 展開栗子那一則：同一排最靠近「栗子的標題」的展開鈕
        l = [(n.get('text') or n.get('content-desc') or '', list(map(int, re.findall(r'\d+', n.get('bounds'))))) for n in nodes()]; y = [b[1] for x, b in l if re.search('回書商電話', x)]; e = [b for x, b in l if re.search('^(Expand|展開)', x)]
        if y and e: a, b, c, d = min(e, key=lambda q: abs(q[1] - y[-1])); sh(f'input tap {(a + c) // 2} {(b + d) // 2}'); time.sleep(1)
    return tap(t)
time.sleep(90); zone(); setclock(D(28, 10, 0)); sh('logcat -G 16M'); sh('logcat -b all -c'); say('時區', sh('date'))
print(sp.run(['adb', 'install', '-r', 'android/out/kuri-todo.apk'], capture_output=True, text=True))
sh('input keyevent 3'); time.sleep(8); nodes(); app(); time.sleep(4); nodes(); shot('01-hello'); T('第一次打開有打招呼', tap('好，時間到了提醒我')); shot('02-permission')
T('跳出通知權限', tap('^Allow$|^允許$')); time.sleep(2); T('通知權限拿到', 'granted=true' in sh(f'dumpsys package {P} | grep POST_NOTIFICATIONS')); shot('03-empty')
# 打字
T('按新增', tap('^新增一件$')); time.sleep(1); T('鍵盤有出來', 'mInputShown=true' in sh('dumpsys input_method | grep mInputShown'), sh('dumpsys input_method | grep mInputShown')); shot('04-keyboard'); sh('input text Milk'); time.sleep(1); T('記下來', tap('^記下來$') and 'Milk' in items(), items())
# 從別的 App 分享進來
share('下午三點回書商電話'); shot('05-share'); T('分享進來抓到時間', find('今天 下午 3:00', 3)); T('打開盯著我', tap('^盯著我')); T('存好', tap('^記下來$')); i = items().get('回書商電話', {}); T('時間與盯著我存好', i.get('at') == MS(28, 15, 0) and i.get('w') is True, i)
sh('am force-stop ' + P); share('明早把雨傘帶回家'); T('App 沒開時分享也行', tap('^記下來$') and '把雨傘帶回家' in items(), items()); share('下午四點半買栗子的木屑'); tap('^記下來$'); shot('06-home')
sh('input keyevent 3'); sh('am kill ' + P); time.sleep(2)
# 提醒
a = sh("dumpsys alarm | grep -B1 -A5 'RING' | head -14"); T('鬧鐘排好了', 'RING' in a, a)
setclock(D(28, 14, 59, 56)); time.sleep(3); shot('07-headsup'); time.sleep(8); n = notes(); T('三點跳提醒', '回書商電話' in n, n); shade(); shot('08-shade')
T('按 30 分鐘後', action('^30 分鐘後$')); T('延到三點半', items()['回書商電話']['next'] == MS(28, 15, 30), items()['回書商電話']); sh('cmd statusbar collapse')
setclock(D(28, 15, 29, 57)); time.sleep(12); n = notes(); T('三點半再叫', '回書商電話' in n, n); T('盯著我會再排', items()['回書商電話']['next'] == MS(28, 16, 0), items()['回書商電話'])
setclock(D(28, 15, 59, 57)); time.sleep(12); T('沒做完四點又叫', items()['回書商電話']['next'] == MS(28, 16, 30), items()['回書商電話']); shade(); shot('09-again')
T('通知上按完成', action('^完成$')); T('存成完成', items()['回書商電話']['done'] > 0, items()['回書商電話']); time.sleep(1); shot('10-seed'); T('通知可以復原', action('^復原$') and items()['回書商電話']['done'] == 0, items()['回書商電話']); sh('cmd statusbar collapse')
# 關機時錯過的，開機後補叫
sh('cmd notification cancel_all'); setclock(D(28, 16, 20)); s = state(); [i.update(next=MS(28, 16, 10)) for i in s['items'] if '木屑' in i['t']]; json.dump(s, open('/tmp/s.json', 'w')); sp.run(['adb', 'push', '/tmp/s.json', '/data/local/tmp/s.json']); sh(f'cat /data/local/tmp/s.json > /data/data/{P}/files/state.json')
sh('am broadcast -a android.intent.action.BOOT_COMPLETED -p ' + P); time.sleep(5); n = notes(); T('重開機補叫', '木屑' in n, n)
# 小工具
print(sp.run(['adb', 'install', '-r', 'tests/host/host.apk'], capture_output=True, text=True)); sh('appwidget grantbind --package t.host --user 0'); widgets('11-widgets'); T('三種小工具都放得上去', not find('bind failed', 1) and find('用說的', 3))
T('小工具直接打勾', tap('^完成：把雨傘帶回家') and items()['把雨傘帶回家']['done'] > 0, items()['把雨傘帶回家']); time.sleep(1); shot('12-widgets-tick'); time.sleep(65); shot('13-widgets-after')
T('小工具按新增', tap('^新增一件$')); time.sleep(3); shot('14-widget-new'); T('新增時鍵盤有出來', 'mInputShown=true' in sh('dumpsys input_method | grep mInputShown')); sh('input text Eggs'); time.sleep(1); T('從小工具記好', tap('^記下來$') and 'Eggs' in items(), list(items()))
widgets('15-host'); T('小工具按用說的', tap('^用說的$')); time.sleep(4); shot('16-voice'); sh('input keyevent 4'); time.sleep(1); app()
setclock(D(28, 19, 30)); time.sleep(3); widgets('17-widgets-night'); app(); shot('18-night-home')
def setting(t, n):
    app()
    if not find('^設定$', 2): sh('input keyevent 4'); time.sleep(1)
    tap('^設定$', 2); time.sleep(1)
    for _ in range(14):
        p = find(t, 1)
        if p and 300 < p[1] < 2150: sh(f'input tap {p[0]} {p[1]}'); time.sleep(2); break
        sh('input swipe 500 1600 500 1050 400'); time.sleep(.8)
    shot(n)
setting('^透明$', '19-clear'); T('換成透明', state()['set']['widget'] == 'clear', state()['set']); widgets('20-widgets-clear-night'); setclock(D(28, 11, 0)); time.sleep(3); widgets('21-widgets-clear-day'); setting('^木屑窩$', '22-wood')
setting('^清單 4×2$', '23-pin'); T('請系統放上主畫面', find('Add to home|Add widget|加到主畫面|ADD|新增', 3)); tap('Add to home|^Add$|加到主畫面', 2); time.sleep(2); sh('input keyevent 3'); time.sleep(2); shot('24-launcher')
# 做完、瓜子罐、返回鍵、重開
app(); sh('input keyevent 4'); time.sleep(1); app(); sh('input swipe 500 700 500 2000 200'); time.sleep(1); k = sum(i['done'] > 0 for i in state()['items']); T('畫面上打勾', tap('^完成：')); time.sleep(3); shot('25-tick'); T('多一顆瓜子', sum(i['done'] > 0 for i in state()['items']) == k + 1); T('打開瓜子罐', tap('^瓜子罐')); time.sleep(1); shot('26-jar'); sh('input keyevent 4'); time.sleep(1); T('返回鍵回桌面', find('想到什麼，寫給栗子', 3)); sh('input keyevent 4'); time.sleep(1); T('再按離開 App', P not in sh('dumpsys activity activities | grep -m1 ResumedActivity'))
k = len(state()['items']); sh('am force-stop ' + P); app(); T('關掉重開資料還在', len(state()['items']) == k); sh('input keyevent 3'); time.sleep(1); sh('input swipe 500 1800 500 500 200'); shot('27-apps')
c = sh("logcat -d | grep -E 'Process: tw.bacon|ANR in tw.bacon|chromium.*(ERROR:CONSOLE|Uncaught)|E Kuri' | head -20"); T('沒有當機或錯誤訊息', not c, c); c = sh('logcat -b crash -d | grep -i bacon | head'); T('當機紀錄是空的', not c, c)
exec(open('tests/emu_google.py', encoding='utf8').read())
say(f'{ok}/{all_} 通過'); done = True
