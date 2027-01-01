// 栗子待辦的規則：時間判斷、排序、瓜子、提醒。畫面和手機端（Logic.java）用同一套。
(root => {
const MIN = 6e4, DAY = 864e5, KEEP = 30, JAR = 30;
const pad = n => String(n).padStart(2, '0'), hm = t => { const [h, m] = String(t).split(':').map(Number); return h * 60 + m; };
const day0 = t => { const d = new Date(t); d.setHours(0, 0, 0, 0); return d; };
const on = (t, plus, mins) => { const d = day0(t); d.setDate(d.getDate() + plus); d.setMinutes(mins); return +d; };
const gap = (t, now) => Math.round((day0(t) - day0(now)) / DAY);
const WD = '日一二三四五六';
const SET = { theme: 'auto', every: 30, from: '22:00', to: '07:00', am: '08:00', eve: '17:30', pm: '20:00', dig: '08:00', widget: 'wood', words: ['買', '回訊息給', '打電話給', '帶'] };
const fresh = () => ({ v: 1, items: [], old: 0, started: false, set: { ...SET, words: [...SET.words] } });
// Google Tasks 來的事：g 記著 Google 那邊最後的樣子，和手機上不同就是還沒傳回去。只有日期的事 day 為真，at 放當天零點。
const str = (v, n) => typeof v === 'string' ? v.slice(0, n) : '';
const goo = g => g && typeof g === 'object' && str(g.list, 200) ? { id: str(g.id, 200), list: str(g.list, 200), t: str(g.t, 1024), due: /^\d{4}-\d\d-\d\d$/.test(g.due) ? g.due : '', done: g.done ? 1 : 0 } : null;
const isT = v => /^([01]\d|2[0-3]):[0-5]\d$/.test(v);

/** 讀到舊檔、壞檔、別人的備份，都補成能用的樣子。 */
const mend = o => {
  const s = fresh(); if (!o || typeof o !== 'object') return s;
  const q = o.set && typeof o.set === 'object' ? o.set : {}, seen = new Set();
  s.started = !!o.started; if (o.tip) s.tip = true; s.old = Math.max(0, Math.floor(+o.old) || 0);
  if (['auto', 'day', 'night'].includes(q.theme)) s.set.theme = q.theme;
  if ([15, 30, 60].includes(+q.every)) s.set.every = +q.every;
  for (const k of ['from', 'to', 'am', 'eve', 'pm', 'dig']) if (isT(q[k])) s.set[k] = q[k];
  if (['wood', 'clear'].includes(q.widget)) s.set.widget = q.widget;
  if (['strip', 'book'].includes(q.home)) s.set.home = q.home;
  if (Array.isArray(q.words)) s.set.words = [...new Set(q.words.filter(w => typeof w === 'string' && w.trim()).map(w => w.trim().slice(0, 10)))].slice(0, 8);
  if (Array.isArray(o.gl)) s.gl = o.gl.filter(l => l && str(l.id, 200) && typeof l.name === 'string').map(l => ({ id: str(l.id, 200), name: str(l.name, 100) })).slice(0, 50);
  if (str(o.glast, 200)) s.glast = str(o.glast, 200); if (str(o.dig, 10)) s.dig = str(o.dig, 10);
  for (const i of Array.isArray(o.items) ? o.items : []) {
    if (!i || typeof i.t !== 'string' || !i.t.trim() || !i.id || seen.has(String(i.id))) continue; seen.add(String(i.id));
    const n = v => Number.isFinite(+v) && +v > 0 ? +v : 0;
    const g = goo(i.g), day = !!i.day && n(i.at) > 0;
    s.items.push({ id: String(i.id).replace(/[^\w-]/g, ''), t: i.t.trim().slice(0, g ? 1024 : 200), c: n(i.c) || Date.now(), at: n(i.at), next: n(i.next), w: !!i.w && n(i.at) > 0, done: n(i.done), ...(g && n(i.gone) && { gone: n(i.gone) }), ...(day && { day }), ...(g && { g }) });
  }
  return s;
};

// ---- 從句子裡找時間 ----
const CN = { 零: 0, 〇: 0, 一: 1, 二: 2, 兩: 2, 三: 3, 四: 4, 五: 5, 六: 6, 七: 7, 八: 8, 九: 9 };
const num = t => { if (/^\d+$/.test(t)) return +t; if (!t.includes('十')) return t.length === 1 ? CN[t] : NaN; const [a, b] = t.split('十'); return (a ? CN[a] : 1) * 10 + (b ? CN[b] : 0); };
const N = '(\\d{1,2}|[一二兩三四五六七八九]?十[一二三四五六七八九]?|[一二兩三四五六七八九])';
const PERIOD = { 凌晨: 'dawn', 半夜: 'late', 清晨: 'am', 早上: 'am', 早晨: 'am', 上午: 'am', 中午: 'noon', 下午: 'pm', 傍晚: 'eve', 晚上: 'night', 夜裡: 'night' };

const parse = (text, now, set = SET) => {
  let rest = ' ' + text.replace(/[０-９：]/g, c => c === '：' ? ':' : String.fromCharCode(c.charCodeAt(0) - 65248)) + ' ', at = 0;
  const cut = (re, ok = () => true) => { const g = new RegExp(re, 'g'); let m; while ((m = g.exec(rest))) { if (ok(m, rest[m.index - 1] ?? '', rest[m.index + m[0].length] ?? '')) { rest = rest.slice(0, m.index) + '\u0001' + rest.slice(m.index + m[0].length); return m; } if (!m[0]) g.lastIndex++; } return null; };
  const tidy = () => rest.replace(/^[\s\u0001,，、。.:：;；的]+|[\s\u0001,，、。:：;；]+$/g, '').replace(/\s*[在於]?\u0001+(?:之前|以前|的時候|前|要|的)?\s*/g, (m, i, all) => /[A-Za-z0-9]/.test(all[i - 1] ?? '') ? ' ' : '').replace(/^(?:請)?(?:提醒我|叫我|記得)(?=.)/, '').replace(/^要(?=[^是求])/, '').trim();
  const out = (t, more) => { const title = tidy(); return title ? { t: title, at: t, ...more } : { t: text.trim(), at: t, ...more }; };
  let m;
  // 多久以後
  if ((m = cut('(?:再過|過)?(半|' + N.slice(1, -1) + ')\\s*(個半|個)?\\s*(分鐘|小時|鐘頭)(?:之後|以後|後)'))) {
    const n = m[1] === '半' ? .5 : num(m[1]) + (m[2] === '個半' ? .5 : 0), t = now + n * (m[3] === '分鐘' ? MIN : 60 * MIN);
    return Number.isFinite(n) && n > 0 ? out(Math.floor(t / MIN) * MIN) : { t: text.trim(), at: 0 };
  }
  // 哪一天
  let plus = null, per = null, fix = false;
  const today = new Date(now), wd = c => c === '末' ? 6 : c === '天' ? 0 : WD.indexOf(c);
  if ((m = cut('大後天|後天|今早|今晚|明早|明晚|明天|明日|今天|今日'))) { plus = { 今: 0, 明: 1, 後: 2, 大: 3 }[m[0][0]]; if (/早$/.test(m[0])) per = 'am'; if (/晚$/.test(m[0])) per = 'night'; }
  if (plus === null && (m = cut(N + '\\s*(?:個)?(天|週|星期|禮拜)(?:之後|以後|後)'))) plus = num(m[1]) * (m[2] === '天' ? 1 : 7);
  if (plus === null && (m = cut('(下下|下)(?:個)?(?:週|周|星期|禮拜)([一二三四五六日天末])'))) { const w = wd(m[2]); plus = (w || 7) - (today.getDay() || 7) + (m[1] === '下' ? 7 : 14); }
  if (plus === null && (m = cut('下(?:個)?(?:週|周|星期|禮拜)(?![一二三四五六日天末])'))) plus = 8 - (today.getDay() || 7);
  if (plus === null && (m = cut('(?:這|本)?(?:個)?(?:週|周|星期|禮拜)([一二三四五六日天末])', (x, a) => a !== '每'))) { plus = (wd(m[1]) - today.getDay() + 7) % 7; fix = true; }
  if (plus === null && ((m = cut(N + '月' + N + '[日號]?')) || (m = cut('(\\d{1,2})/(\\d{1,2})', (x, a, b) => !/[\d/]/.test(a) && !/[\d/]/.test(b))))) {
    const mo = num(m[1]), d = num(m[2]); let y = today.getFullYear(), q = new Date(y, mo - 1, d); if (q < day0(now)) q = new Date(++y, mo - 1, d);
    if (q.getMonth() === mo - 1 && q.getDate() === d) plus = gap(q, now); else return { t: text.trim(), at: 0 };
  }
  if (plus === null && (m = cut(N + '號', (x, a, b) => !/[路街巷弄段第]/.test(a) && !/[碼線樓房教出電桌球店公]/.test(b)))) { const d = num(m[1]); let q = new Date(today.getFullYear(), today.getMonth(), d); if (q < day0(now)) q = new Date(today.getFullYear(), today.getMonth() + 1, d); if (q.getDate() === d) plus = gap(q, now); }
  // 什麼時段、幾點
  if ((m = cut(Object.keys(PERIOD).join('|')))) per = PERIOD[m[0]];
  let h = null, mi = 0, exact = false;
  if ((m = cut('(\\d{1,2}):(\\d{2})', (x, a, b) => !/[\d:]/.test(a) && !/[\d:]/.test(b) && +x[1] < 24 && +x[2] < 60))) { h = +m[1]; mi = +m[2]; exact = /^0/.test(m[1]); }
  else if ((m = cut(N + '\\s*點(?:(半)|' + N + '分?|整|鐘)?', (x, a, b) => !/[心數滴子頭]/.test(b) && num(x[1]) < 25 && !(x[0] === '一點' && per === null && plus === null)))) { h = num(m[1]); mi = m[2] ? 30 : m[3] ? num(m[3]) : 0; if (mi > 59) mi = 0; if (h === 24) { h = 0; plus = (plus ?? 0) + 1; } }
  if (plus === null && per === null && h === null) return { t: text.trim(), at: 0 };
  const bare = plus === null; // 只說了幾點，沒說哪一天

  if (h === null) {
    const base = { dawn: 300, late: 1440, am: hm(set.am), noon: 720, pm: 900, eve: hm(set.eve), night: hm(set.pm) }[per];
    if (per) at = on(now, plus ?? 0, base);
    else if (plus === 0 && !fix) { const c = [hm(set.eve), hm(set.pm), 1290].map(q => on(now, 0, q)).find(q => q > now + 20 * MIN); at = c ?? Math.floor((now + 30 * MIN) / MIN) * MIN; }
    else at = on(now, plus, hm(set.am));
    if (at <= now && plus === null) at = on(now, 1, base); if (at <= now && fix) at = on(now, plus + 7, base ?? hm(set.am));
  } else {
    let more = 0;
    if (per === 'pm' || per === 'eve') { if (h < 12) h += 12; }
    else if (per === 'noon') { if (h < 4) h += 12; }
    else if (per === 'night') { if (h >= 5 && h < 12) h += 12; else if (h === 12) { h = 0; more = 1; } else if (h < 5) more = 1; }
    else if (per === 'late' || per === 'dawn') { if (h === 12) h = 0; if (per === 'late' && h >= 9 && h < 12) h += 12; else if (per === 'late' || plus === null) more = on(now, plus ?? 0, h * 60 + mi) <= now ? 1 : 0; }
    else if (per === null && !exact && h >= 1 && h <= 5) h += 12;
    at = on(now, (plus ?? 0) + more, h * 60 + mi);
    if (at <= now && per === null && !exact && h < 12) { const q = on(now, plus ?? 0, (h + 12) * 60 + mi); if (q > now) at = q; }
    if (at <= now && plus === null) at = on(now, 1, h * 60 + mi);
    if (at <= now && fix) at = on(now, plus + 7, h * 60 + mi);
  }
  return at <= now ? out(at, { past: true }) : bare ? out(at, { bare }) : out(at);
};

// ---- 顯示 ----
const clock = t => { const d = new Date(t), h = d.getHours(); return `${h < 5 ? '凌晨' : h < 11 ? '早上' : h < 13 ? '中午' : h < 17 ? '下午' : h < 19 ? '傍晚' : '晚上'} ${h % 12 || 12}:${pad(d.getMinutes())}`; };
const dayName = (t, now) => { const g = gap(t, now), d = new Date(t); return g === 0 ? '今天' : g === 1 ? '明天' : g === 2 ? '後天' : g === -1 ? '昨天' : `${d.getMonth() + 1}/${d.getDate()}（${WD[d.getDay()]}）`; };
const label = (t, now) => `${dayName(t, now)} ${clock(t)}`;

const quick = (now, set = SET) => [
  { n: '1 小時後', at: Math.floor((now + 60 * MIN) / MIN) * MIN }, { n: '今天傍晚', at: on(now, 0, hm(set.eve)) }, { n: '今天晚上', at: on(now, 0, hm(set.pm)) },
  { n: '明天早上', at: on(now, 1, hm(set.am)) }, { n: '明天傍晚', at: on(now, 1, hm(set.eve)) },
].filter(q => q.at > now + 10 * MIN).slice(0, 4);

// ---- 一週（從星期一開始） ----
const monday = t => on(t, -((new Date(t).getDay() + 6) % 7), 0);
/** 這一天要看到的：沒做的照時間；過了日期還沒做的，全部跟著今天走；做完的留在做完的那一天。 */
const onDay = (s, d, now) => ({ open: open(s).filter(i => i.at && gap(Math.max(i.at, +day0(now)), d) === 0), done: s.items.filter(i => i.done && gap(i.done, d) === 0).sort((a, b) => a.done - b.done) });
/** 今天、明天兩顆按鈕：今天挑下一個合適的時刻，明天是早上。 */
const near = (now, set = SET) => { const e = on(now, 0, 1439), a = [hm(set.eve), hm(set.pm)].map(m => on(now, 0, m)).find(t => t > now + 20 * MIN) ?? Math.min(e, Math.floor((now + 30 * MIN) / MIN) * MIN); return [...(a > now + MIN ? [{ n: '今天', at: a }] : []), { n: '明天', at: on(now, 1, hm(set.am)) }]; };

// ---- 清單 ----
const order = (a, b) => (a.at || Infinity) - (b.at || Infinity) || a.c - b.c;
const open = s => s.items.filter(i => !i.done && !i.gone).sort((a, b) => a.at === b.at ? a.c - b.c : order(a, b));
/** 過了沒：只有日期的事，當天都不算過。 */
const past = (i, now) => i.at > 0 && (i.day ? gap(i.at, now) < 0 : i.at <= now);
const groups = (s, now) => { const g = { late: [], today: [], tomorrow: [], later: [], free: [] }; for (const i of open(s)) (!i.at ? g.free : past(i, now) ? g.late : gap(i.at, now) === 0 ? g.today : gap(i.at, now) === 1 ? g.tomorrow : g.later).push(i); return g; };
const put = (s, id, { t, at, w, day, list }, now) => { let i = s.items.find(q => q.id === id); if (!i) s.items.push(i = { id, c: now, at: 0, next: 0, done: 0 }); day = !!day && !!at; const moved = i.at !== at || !!i.day !== day; i.t = t; i.at = at || 0; i.w = !!w && !!at && !day; if (day) i.day = true; else delete i.day; if (moved || !at) i.next = at > now && !day ? at : 0; if (i.w && i.at && i.at <= now && !i.next) i.next = follow(now, s.set); if (list && !i.g) { i.g = { id: '', list, t: '', due: '', done: 0 }; s.glast = list; } return i; };
const finish = (s, id, now) => { const i = s.items.find(q => q.id === id); if (!i || i.done) return null; i.done = now; i.next = 0; return i; };
const restore = (s, id, now) => { const i = s.items.find(q => q.id === id); if (!i || !i.done) return null; i.done = 0; i.next = i.day ? 0 : i.at > now ? i.at : i.at && i.w ? follow(now, s.set) : 0; return i; };
/** 刪除。Google 的先藏起來，過了復原的時間才真的去刪。 */
const remove = (s, id, now) => { const n = s.items.findIndex(q => q.id === id), i = s.items[n]; if (!i) return null; if (i.g) { i.gone = now; i.next = 0; } else s.items.splice(n, 1); return i; };
const unremove = (s, i, now) => { const q = s.items.find(x => x.id === i.id); if (!q) s.items.push(i); else if (q.gone) { delete q.gone; q.next = q.day ? 0 : q.at > now ? q.at : q.at && q.w ? follow(now, s.set) : 0; } };
const purge = (s, now) => { const n = s.items.length; s.items = s.items.filter(i => !i.done || now - i.done < KEEP * DAY); s.old += n - s.items.length; return n !== s.items.length; };
const total = s => s.old + s.items.filter(i => i.done).length;
const jar = n => ({ full: n ? Math.floor((n - 1) / JAR) : 0, now: n ? (n - 1) % JAR + 1 : 0 });
const doneOn = (s, now) => s.items.filter(i => i.done && gap(i.done, now) === 0).length;

// ---- 提醒 ----
const inQuiet = (t, set) => { const d = new Date(t), m = d.getHours() * 60 + d.getMinutes(), a = hm(set.from), b = hm(set.to); return a === b ? false : a < b ? m >= a && m < b : m >= a || m < b; };
const follow = (now, set = SET) => { const t = Math.floor(now / MIN) * MIN + set.every * MIN; if (!inQuiet(t, set)) return t; const e = on(t, 0, hm(set.to)); return e > t ? e : on(t, 1, hm(set.to)); };
const due = (s, now) => { const l = open(s).filter(i => i.next && i.next <= now); for (const i of l) i.next = i.w ? follow(now, s.set) : 0; return l; };
const snooze = (s, id, t) => { const i = s.items.find(q => q.id === id); if (i && !i.done) i.next = t; return i; };

const ics = (i, now) => {
  const u = t => new Date(t).toISOString().replace(/[-:]|\.\d+/g, ''), e = t => t.replace(/[\\;,]/g, '\\$&').replace(/\r?\n/g, '\\n');
  const fold = l => { const o = []; let q = ''; for (const ch of l) { if (new TextEncoder().encode(q + ch).length > 72) { o.push(q); q = ' '; } q += ch; } o.push(q); return o.join('\r\n'); };
  const alarm = m => ['BEGIN:VALARM', 'ACTION:DISPLAY', 'DESCRIPTION:' + e(i.t), `TRIGGER:PT${m}M`, 'END:VALARM'];
  return ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//Bacon//Kuri Todo//ZH', 'CALSCALE:GREGORIAN', 'METHOD:PUBLISH', 'BEGIN:VEVENT', `UID:${i.id}@kuri-todo`, 'DTSTAMP:' + u(now), 'DTSTART:' + u(i.at), 'DTEND:' + u(i.at + 15 * MIN), 'SUMMARY:' + e(i.t), 'DESCRIPTION:' + e('栗子幫你記的'), ...alarm(0), ...(i.w ? alarm(30) : []), 'END:VEVENT', 'END:VCALENDAR'].map(fold).join('\r\n') + '\r\n';
};
root.Core = { MIN, DAY, JAR, KEEP, SET, WD, fresh, mend, parse, clock, dayName, label, quick, open, past, groups, put, finish, restore, remove, unremove, purge, total, jar, doneOn, follow, due, snooze, ics, gap, on, hm, monday, onDay, near, inQuiet, isT };
})(typeof module !== 'undefined' ? module.exports : self);
