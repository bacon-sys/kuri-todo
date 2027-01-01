# 接在 emu.py 後面：蓋上 Bacon 版，和假的 Google（跑真正的 Code.gs）同步
import urllib.request
fake = sp.Popen(['node', 'tests/fake_google.js', '8787']); time.sleep(2); say('— Bacon 版 —')
def ctl(**k): return json.loads(urllib.request.urlopen(urllib.request.Request('http://127.0.0.1:8787/ctl', json.dumps(k).encode(), {'Content-Type': 'application/json'}), timeout=10).read())
def far(t): return next((i for l in ctl() for i in l['items'] if i['title'] == t), None)
def wait(f, s=25):
    for _ in range(s):
        if f(): return True
        time.sleep(1)
    return False
for a in [('School Tasks', 'Review', '2026-12-29'), ('School Tasks', 'Plan', '2026-12-30'), ('School Tasks', 'Old', '2026-12-26'), ('Home Tasks', 'Renew', '2026-12-29'), ('Teaching Tasks', 'Someday', '')]: ctl(add=a)
sp.run(['adb', 'reverse', 'tcp:8787', 'tcp:8787']); before = items(); setclock(D(28, 12, 0))
r = sp.run(['adb', 'install', '-r', 'android/out/kuri-todo-bacontest.apk'], capture_output=True, text=True); T('直接蓋過分享版', 'Success' in r.stdout, r.stdout + r.stderr); sh('logcat -b all -c'); app(); T('原本的待辦都在', set(items()) == set(before), (set(before), set(items())))
def week(n, k): sh(f'am start -S -W -n t.host/.Main --es set {k}'); time.sleep(3); shot(n)
def prefs(): return sh(f'cat /data/data/{P}/shared_prefs/google.xml')
def typein(p, t): tap(p, 4); time.sleep(1); sh(f"input text '{t}'"); time.sleep(1)
key = '0123abcd456789ef'
def form(url, k):
    for _ in range(8):
        e = [list(map(int, re.findall(r'\d+', n.get('bounds')))) for n in nodes() if 'EditText' in (n.get('class') or '')]
        if len(e) >= 2: break
        time.sleep(1)
    for (a, b, c, d), t in zip(e[:2], (url, k)):
        sh(f'input tap {(a + c) // 2} {(b + d) // 2}'); time.sleep(1); sh('input keyevent 123'); [sh('input keyevent ' + ' '.join(['67'] * 40)) for _ in range(2)]; sh(f"input text '{t}'"); time.sleep(.5); sh('input keyevent 4'); time.sleep(1)
tap('^設定$'); time.sleep(1); form('http://127.0.0.1:8787/macros/s/abc/exec', 'wrong'); shot('30-link'); tap('^連線$'); T('密碼錯連不上', wait(lambda: find('密碼不對', 1), 6)); shot('31-wrong'); T('密碼錯不會記住', 'url' not in prefs(), prefs())
form('http://127.0.0.1:8787/macros/s/login/exec', key); tap('^連線$'); T('被要求登入時說明原因', wait(lambda: find('誰可以存取', 1), 6)); shot('32-login')
form('http://127.0.0.1:8787/macros/s/abc/exec', key); tap('^連線$'); T('連上並匯入', wait(lambda: 'Review' in items()), items()); time.sleep(1); shot('33-linked'); i = items(); T('五件都進來，日期對', i['Review'].get('day') and i['Review']['at'] == MS(29, 0, 0) and i['Someday']['at'] == 0 and len(i) == len(before) + 5, i); T('每小時更新有排', P in sh('dumpsys jobscheduler | grep -A3 "JOB.*' + P + '"'))
sh('input keyevent 4'); time.sleep(1); shot('34-home'); T('首頁是一週', find('12/28.*1/3', 2) and find('今天.*12/28|^今天', 2)); T('換成手帳', tap('^換成手帳格子$') and find('28 星期一・今天|^28星期一', 3)); shot('34b-book'); tap('^換成日期條$'); sh('input swipe 900 1500 200 1500 150'); time.sleep(1.5); T('往左滑看下週', find('1/4 – 1/10', 2)); shot('34c-next'); T('回這週', tap('^回這週$') and find('12/28 – 1/3', 2))
# 手機打勾 → Google
sh('input swipe 500 700 500 2000 200'); time.sleep(1); T('畫面上打勾 Old', tap('^完成：Old')); T('Google 也完成', wait(lambda: far('Old')['status'] == 'completed'), far('Old')); T('手機記得送過了', wait(lambda: items()['Old']['g']['done'] == 1), items()['Old'])

# 一週小工具
def look(k): s = state(); s['set']['widget'] = k; json.dump(s, open('/tmp/s.json', 'w')); sp.run(['adb', 'push', '/tmp/s.json', '/data/local/tmp/s.json']); sh(f'cat /data/local/tmp/s.json > /data/data/{P}/files/state.json')
sh('input keyevent 3'); sh('am force-stop ' + P); look('wood')
week('35a-big', 'big'); T('大張放得上去', not find('bind failed', 1) and find('今天 12/28 星期一', 3)); T('大張點星期三', tap('^12/30 星期三') and wait(lambda: find('12/31 星期四', 1), 5)); shot('35b-big-wed'); T('大張看下一週', tap('^後一週$') and wait(lambda: find('1/4 – 1/10', 1), 5)); shot('35c-big-next'); T('大張回這一週', tap('^前一週$') and wait(lambda: find('今天 12/28', 1), 5))
week('35d-book', 'book'); T('手帳放得上去', not find('bind failed', 1) and find('28 星期一・今天', 3)); T('手帳點格子打開那天', tap('^31 星期四') and wait(lambda: find('^12/31', 1), 6)); shot('35e-day')
week('35-mid', 'mid'); T('中張有加號', find('^新增一件$', 2)); T('中張點星期二', tap('^12/29 星期二') and wait(lambda: find('^完成：Renew', 1), 5)); shot('35f-mid-tue'); T('中張按加號帶那一天', tap('^新增一件$') and wait(lambda: find('明天 早上 8:00', 1), 8)); shot('35g-new'); sh('input keyevent 4'); time.sleep(1); sh('input keyevent 4'); time.sleep(1)
week('35h-mid', 'mid'); tap('^12/29 星期二'); time.sleep(2); T('小工具打勾 Review', tap('^完成：Review')); T('App 沒開也會送到 Google', wait(lambda: far('Review')['status'] == 'completed', 60), far('Review'))
# Google 改 → 手機
ctl(done='Someday'); ctl(name=['Plan', 'Plan B']); ctl(add=['School Tasks', 'Extra', '2026-12-29']); sh(f'cmd jobscheduler run -f {P} 1'); T('背景更新：改名、新增、做完', wait(lambda: 'Plan B' in items() and 'Extra' in items() and items()['Someday']['done'] > 0), items()); T('改名不會多一件', 'Plan' not in items())
# 新增也存到 Google
app(); tap('^新增一件$'); time.sleep(1); sh('input text Stamp'); time.sleep(1); tap('也存到 Google'); time.sleep(1); shot('36-also'); tap('^Home$'); tap('^記下來$'); T('新增也到 Google', wait(lambda: far('Stamp')), ctl()); T('不會變兩件', wait(lambda: items()['Stamp']['g']['id'] == far('Stamp')['id']) and len([k for k in state()['items'] if k['t'] == 'Stamp']) == 1, state()['items'])
# 刪除
ctl(add=['School Tasks', 'Typo', '2026-12-29']); sh('input keyevent 3'); app(); sh(f'cmd jobscheduler run -f {P} 1'); wait(lambda: 'Typo' in items()); app(); tap('^Typo'); time.sleep(1.5); shot('36b-edit'); T('按刪除', tap('^刪除$')); T('馬上看不到，還能復原', not find('^完成：Typo', 1) and far('Typo')); tap('^復原$', 2); T('復原了', 'gone' not in items().get('Typo', {'gone': 1})); tap('^Typo'); time.sleep(1.5); tap('^刪除$'); shot('36c-deleted'); T('過一會兒 Google 也刪掉', wait(lambda: not far('Typo')), ctl()); T('手機也清掉，別的都在', wait(lambda: 'Typo' not in items()) and 'Plan B' in items(), items())
# 沒網路時打勾，恢復後補送
sh('input keyevent 3'); fake.terminate(); fake.wait(); app(); sh('input swipe 500 700 500 2000 200'); time.sleep(1); T('連不上時照樣打勾', tap('^完成：Extra') and items()['Extra']['done'] > 0); time.sleep(3); T('連不上不會掉資料', items()['Extra']['g']['done'] == 0 and 'Plan B' in items(), items())
fake = sp.Popen(['node', 'tests/fake_google.js', '8787', '100']); time.sleep(2)
for a in [('School Tasks', 'Alpha', '2026-12-29'), ('School Tasks', 'Beta', '2026-12-29'), ('School Tasks', 'Gone', '2026-12-29'), ('Home Tasks', 'Late', '2026-12-27')]: ctl(add=a)
app(); tap('^設定$'); time.sleep(1); tap('^現在更新$'); T('恢復後接得上', wait(lambda: 'Alpha' in items()), items()); shot('37-set')
# 早上合併提醒：提醒前先問一次 Google
ctl(done='Gone'); sh('input keyevent 3'); sh('am kill ' + P); sh('cmd notification cancel_all'); a = sh("dumpsys alarm | grep -A6 'RING' | head -20"); setclock(D(29, 7, 59, 57)); T('八點合併成一則', wait(lambda: 'Google Tasks' in notes(), 25), notes() + a); n = notes(); T('兩件都有，昨晚在電腦做完的不念', '今天有 2 件 Google Tasks' in n and 'Alpha' in n and 'Beta' in n and 'Gone' not in n, n); shade(); shot('38-digest'); sh('cmd statusbar collapse'); T('今天說過了', state().get('dig') == '2026-12-29', state().get('dig'))
said = lambda: re.findall(r'm(?:Update|Creation)TimeMs=\d+', sh('dumpsys notification --noredact | grep -A60 "tag=day"'))[:2]; was = said(); sh(f'am broadcast -a android.intent.action.BOOT_COMPLETED -p {P}'); time.sleep(6); T('一天只說一次', len(was) == 2 and said() == was, (was, said()))
app(); shot('39-home-day'); tap('^設定$'); time.sleep(1); tap('中斷連線'); time.sleep(1); tap('^中斷連線$'); [tap('^中斷連線$', 2) for _ in range(1) if 'url' in prefs()]; T('中斷後沒做的離開，手機記的留著', wait(lambda: 'Alpha' not in items()) and set(before) <= set(items()) and 'url' not in prefs(), items()); T('Google 那邊都還在', far('Alpha')['status'] == 'needsAction'); shot('40-off')
setclock(D(29, 20, 0)); [week(n, k) for n, k in (('41-night-big', 'big'), ('42-night-book', 'book'), ('43-night-mid', 'mid'))]; sh('input keyevent 3'); sh('am force-stop ' + P); look('clear'); setclock(D(29, 11, 0)); [week(n, k) for n, k in (('45-clear-big', 'big'), ('46-clear-mid', 'mid'))]; T('夜燈和透明都畫得出來', not find('bind failed', 1))
c = sh("logcat -d | grep -E 'Process: tw.bacon|ANR in tw.bacon|chromium.*(ERROR:CONSOLE|Uncaught)|E Kuri|W KuriSync' | head -20"); T('Bacon 版沒有當機或錯誤', not c, c); fake.terminate()
