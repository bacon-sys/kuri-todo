{
const C = Core, $ = (q, e = document) => e.querySelector(q), native = window.KuriNative ?? null, now = () => Date.now();
const esc = t => String(t).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
const KEY = 'kuri-todo-v1', APK = 'https://github.com/bacon-sys/kuri-todo/releases/latest';
const UA = navigator.userAgent, ios = /iP(hone|ad|od)/.test(UA) || navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1, droid = /Android/.test(UA);
const home = matchMedia('(display-mode: standalone)').matches || navigator.standalone === true;
const still = matchMedia('(prefers-reduced-motion: reduce)');

// ---- 存取 ----
let s, bad = false;
const load = () => { let o = null; try { const t = native ? native.load() : localStorage.getItem(KEY); o = t && JSON.parse(t); } catch {} s = C.mend(o); C.purge(s, now()); };
const save = () => { try { const t = JSON.stringify(s); native ? native.save(t) : localStorage.setItem(KEY, t); bad = false; } catch { if (!bad) toast('沒有存成功，這支手機可能沒有空間了'); bad = true; } };
// Google Tasks（只有 Bacon 版有，分享版這裡永遠是 null）
const google = () => { try { return JSON.parse(native?.google?.() || 'null'); } catch { return null; } };
const listName = id => (s.gl?.find(l => l.id === id)?.name ?? 'Google').replace(/\s*Tasks$/i, '') || 'Google';
const ago = t => { const m = Math.floor((now() - t) / 6e4); return m < 1 ? '剛剛' : m < 60 ? `${m} 分鐘前` : C.gap(t, now()) === 0 ? C.clock(t) : C.label(t, now()); };
const mine = !!google(); // Bacon 版：首頁是一週
const lists = () => (s.gl ?? []).filter(l => !/Google Keep/i.test(l.name)); // 舊版 Keep 提醒只收不放
const uid = () => now().toString(36) + Math.random().toString(36).slice(2, 6);

// ---- 圖 ----
const I = { mic: '<path d="M12 3a3 3 0 0 0-3 3v6a3 3 0 0 0 6 0V6a3 3 0 0 0-3-3zM5.500 11.500a6.500 6.500 0 0 0 13 0M12 18v3"/>', bell: '<path d="M6 16v-5a6 6 0 0 1 12 0v5l1.500 2h-15zM10 21h4"/>', plus: '<path d="M12 5v14M5 12h14"/>', eye: '<path d="M2.500 12S6 6 12 6s9.500 6 9.500 6-3.500 6-9.500 6-9.500-6-9.500-6z"/><circle cx="12" cy="12" r="2.600"/>', gear: '<path d="M4 7h9M19 7h1M4 17h1M11 17h9"/><circle cx="16" cy="7" r="3"/><circle cx="8" cy="17" r="3"/>', back: '<path d="M15 5l-7 7 7 7"/>', nap: '<path d="M4 7h6l-6 8h6M14 4h5l-5 6h5"/>', cal: '<path d="M5 6h14v14H5zM5 10h14M9 3v4M15 3v4"/>', grid: '<rect x="4" y="4" width="7" height="7" rx="1.500"/><rect x="13" y="4" width="7" height="7" rx="1.500"/><rect x="4" y="13" width="7" height="7" rx="1.500"/><rect x="13" y="13" width="7" height="7" rx="1.500"/>', rows: '<path d="M4 6h3M10 6h10M4 12h3M10 12h10M4 18h3M10 18h10"/>', next: '<path d="M9 5l7 7-7 7"/>' };
const ic = n => `<svg class="ic" viewBox="0 0 24 24" aria-hidden="true">${I[n]}</svg>`;
const SEED = '<path d="M0-11C5-5 6.400 3 4.400 7.600 3 11-3 11-4.400 7.600-6.400 3-5-5 0-11z" fill="#3B332E"/><path d="M0-10Q-4.500 0-2.500 9.500M0-10V10M0-10Q4.500 0 2.500 9.500" stroke="#E8DCC4" fill="none" stroke-width="1.300"/>';
const seed = '<svg viewBox="-8 -13 16 26" aria-hidden="true">' + SEED + '</svg>';
// 一罐 30 顆：每層 5 顆，往上疊
const rnd = i => { const x = Math.sin(i * 91.700) * 1e4; return x - Math.floor(x); };
const jarArt = n => { let g = ''; for (let i = 0; i < n; i++) { const r = Math.floor(i / 5); g += `<g transform="translate(${17 + [2, 3, 1, 4, 0][i % 5] * 10.500 + (r % 2 ? 2 : -2) + (rnd(i + 1) - .5) * 4} ${77 - r * 9.200 - rnd(i + 40) * 3}) rotate(${Math.round(rnd(i + 9) * 150 - 75)}) scale(.8)">${SEED}</g>`; }
  return `<svg viewBox="0 0 76 88" aria-hidden="true"><path d="M8 24q0-7 8-8h44q8 1 8 8v54q0 7-8 7H16q-8 0-8-7z" fill="#F4F0E2" fill-opacity=".62"/>${g}<path d="M8 24q0-7 8-8h44q8 1 8 8v54q0 7-8 7H16q-8 0-8-7z" fill="none" stroke="#B9A98C" stroke-width="2.500"/><path d="M15 30v40" stroke="#FFF" stroke-width="4" stroke-linecap="round" opacity=".7"/><rect x="11" y="3" width="54" height="13" rx="5" fill="#A8693A"/><path d="M16 7.500h44" stroke="#D09A63" stroke-width="2.500" stroke-linecap="round"/></svg>`; };

// ---- 栗子祕書 ----
const tod = () => { if (s.set.theme !== 'auto') return s.set.theme; const h = new Date().getHours() + new Date().getMinutes() / 60; return h < 5.5 || h >= 18.5 ? 'night' : 'day'; };
const napping = () => { const h = new Date().getHours() + new Date().getMinutes() / 60; return h >= 22.5 || h < 6; };
const short = (t, n = 12) => [...t].length > n ? [...t].slice(0, n - 1).join('') + '…' : t;
const report = () => {
  const g = C.groups(s, now()), n = g.late.length + g.today.length, all = C.open(s).length, did = C.doneOn(s, now());
  if (g.late.length) return `<em>${esc(short(g.late.at(-1).t))}</em>，做好了嗎？`;
  const f = g.today.find(i => !i.day);
  if (f) return `今天還有 <em>${n} 件</em>。<span class="nb">${esc(C.clock(f.at))}</span>，${esc(short(f.t, 10))}。`;
  if (g.today.length) return `今天還有 <em>${n} 件</em>。先做「${esc(short(g.today[0].t, 10))}」吧。`;
  if (g.tomorrow.length) return `今天沒有要趕的。明天有 <em>${g.tomorrow.length} 件</em>。`;
  if (g.later.length) return `最近的一件是 ${esc(C.dayName(g.later[0].at, now()))}。`;
  if (all) return `有 <em>${all} 件</em>有空再做，不急。`;
  return did ? `都做完了！今天收了 <em>${did} 顆</em>瓜子。` : '有事就交給我，我幫你記住。';
};
const CHAT = [() => { const n = C.doneOn(s, now()); return [n ? 10 : 4, n ? `今天收了 ${n} 顆瓜子，香香的。` : '嗨，今天要記什麼？']; }, () => [3, '先吃一顆，再幫你盯著。'], () => [2, '洗把臉，上工。'], () => { const f = C.groups(s, now()).free; return [0, f.length ? `有空的話，可以先做「${esc(short(f[0].t, 9))}」。` : '桌面很乾淨，喜歡。']; }, () => [5, '嘴巴塞滿了，等我一下。']];
let mood = null, moodT = 0, tapN = 0;
const setMood = (m, ms = 5000) => { clearTimeout(moodT); mood = m; paintPet(); if (m) moodT = setTimeout(() => { mood = null; paintPet(); }, ms); };
const paintPet = () => {
  if (page !== 'home' || !$('#pet')) return; const nap = !mood && napping();
  Kuri.draw($('#pet canvas'), mood ? { seeds: 0, pose: mood.pose ?? 0, face: mood.face } : nap ? { seeds: 0, pose: 0, face: 'shut' } : { seeds: 0, pose: 0 });
  const t = mood?.say ?? (nap ? 'zzz…… ' : '') + (mine ? weekSay() : report()), e = $('#say'); if (e.innerHTML !== t) e.innerHTML = t; $('#pet').classList.toggle('hop', !!mood?.hop);
};

// ---- 畫面 ----
let page = 'home', sheet = null;
const meta = i => { const n = now(), o = []; if (i.at) { const p = C.past(i, n), near = [0, 1].includes(C.gap(i.at, n)); if (!i.day || !near) o.push(`<span class="${p ? 'past' : ''}">${ic(i.day ? 'cal' : 'bell')}${p ? '已過 ' : ''}${esc(i.day ? C.dayName(i.at, n) : near ? C.clock(i.at) : C.label(i.at, n))}</span>`); if (i.next && i.next !== i.at && !i.w) o.push(`<span>${ic('nap')}${esc(C.clock(i.next))} 再叫你</span>`); } if (i.w) o.push(`<span class="hot">${ic('eye')}盯著我</span>`); if (i.g) o.push(`<span class="tag">${esc(listName(i.g.list))}</span>`); return o.length ? `<span class="meta">${o.join('')}</span>` : ''; };
const row = i => `<div class="item" data-id="${i.id}"><button class="box" data-a="tick" data-id="${i.id}" aria-label="完成：${esc(i.t)}"><i></i></button><button class="open" data-a="edit" data-id="${i.id}"><b>${esc(i.t)}</b>${meta(i)}</button></div>`;
const GROUP = [['late', '時間過了'], ['today', '今天'], ['tomorrow', '明天'], ['later', '之後'], ['free', '有空再做']];
const tipGoogle = () => { const g = google(); return g?.on && g.err && !/網路/.test(g.err) ? `<div class="tip"><span class="grow">Google Tasks 沒有更新。${esc(g.err)}</span><button class="link" data-a="go" data-v="set">去看看</button></div>` : ''; };
const tipHome = () => native || home || s.tip || !(ios || droid) ? '' : `<div class="tip"><span class="grow">${ios ? '把我放到主畫面，資料才不會被 Safari 清掉。' : '這是網頁版。安裝 Android 版才會跳提醒。'}</span><button class="link" data-a="${ios ? 'howto' : 'apk'}">怎麼做</button></div>`;

// ---- 一週（Bacon 版的首頁） ----
// day：看哪一天，0 是今天（過了午夜會自己跟上）；about：栗子要講這天還是這週
let day = 0, about = 'day', free = false, slide = '';
const book = () => s.set.home === 'book';
const from = () => C.on(day || now(), 0, 0);
const look = (t, a = 'day') => { day = C.gap(t, now()) === 0 ? 0 : C.on(t, 0, 0); about = a; };
const md = t => { const d = new Date(t); return `${d.getMonth() + 1}/${d.getDate()}`; }, wd = t => C.WD[new Date(t).getDay()];
const weeks = () => Math.round(C.gap(C.monday(from()), C.monday(now())) / 7), weekName = n => n === 0 ? '這週' : n === 1 ? '下週' : n === -1 ? '上週' : n > 0 ? `${n} 週後` : `${-n} 週前`;
const seven = () => { const m = C.monday(from()); return [0, 1, 2, 3, 4, 5, 6].map(i => C.on(m, i, 0)); };
const weekSay = () => {
  const all = about === 'week' ? seven() : [from()], l = all.flatMap(d => C.onDay(s, d, now()).open), name = about === 'week' ? weekName(weeks()) : day ? `星期${wd(day)}` : '今天';
  if (!l.length) return day || about === 'week' ? `${name}${from() < C.on(now(), 0, 0) ? '沒有留下待辦。' : '還沒有待辦。'}` : report();
  const has = day || about === 'week' && weeks() ? '有' : '還有';
  if (book()) return `${name}${has} <em>${l.length} 件</em>`;
  const f = !day && about === 'day' && l.find(i => C.past(i, now())) || l[0]; return `${name}${has} <em>${l.length} 件</em>。先做「${esc(short(f.t, 7))}」。`;
};
// 一行只放得下一個：過期 → 時間 → 清單名稱
const side = i => { const n = now(); if (C.past(i, n)) return `<em class="past">已過 ${C.gap(i.at, n) < 0 ? md(i.at) : C.clock(i.at).split(' ')[1]}</em>`; if (i.at && !i.day) return `<em class="${i.w ? 'hot' : ''}">${i.w ? ic('eye') : ''}${C.clock(i.at)}</em>`; return i.g ? `<em class="tag">${esc(listName(i.g.list))}</em>` : ''; };
const line = i => i.done ? `<div class="item off"><button class="box" data-a="undone" data-id="${i.id}" aria-label="放回清單：${esc(i.t)}"><i>${seed}</i></button><span class="open"><b>${esc(i.t)}</b></span></div>`
  : `<div class="item" data-id="${i.id}"><button class="box" data-a="tick" data-id="${i.id}" aria-label="完成：${esc(i.t)}"><i></i></button><button class="open" data-a="edit" data-id="${i.id}"><b>${esc(i.t)}</b>${side(i)}</button></div>`;
const dayCard = d => { const r = C.onDay(s, d, now()), n = C.gap(d, now()), name = { 0: '今天', 1: '明天', 2: '後天' }[n]; return `<section class="day"><h2><b>${name ?? md(d)}</b>${name ? md(d) + ' ' : ''}星期${wd(d)}</h2><div>${[...r.open, ...r.done].map(line).join('') || '<p class="nil">沒有待辦</p>'}</div></section>`; };
const strip = () => `<div class="strip">${seven().map(d => { const r = C.onDay(s, d, now()), n = r.open.length; return `<button data-a="day" data-v="${d}" class="${C.gap(d, now()) === 0 ? 'now' : ''}" aria-pressed="${C.gap(d, from()) === 0}" aria-label="${md(d)} 星期${wd(d)}，${n ? n + ' 件' : r.done.length ? '都做完了' : '沒有待辦'}"><small>${wd(d)}</small>${new Date(d).getDate()}<i>${n ? '<u></u>'.repeat(Math.min(3, n)) : r.done.length ? seed : ''}</i></button>`; }).join('')}</div>`;
const cells = () => seven().map(d => { const r = C.onDay(s, d, now()), g = C.gap(d, now()); return `<section class="cell ${g === 0 ? 'now' : ''}" ${g < 0 ? '' : `data-a="new" data-v="${d}"`}><h2>${new Date(d).getDate()}<small>星期${wd(d)}${g === 0 ? '・今天' : ''}</small></h2>${[...r.open, ...r.done].map(i => line(i).replace(/<em class="(hot|)">.*?<\/em>|<em class="(past|tag)">.*?<\/em>/, '').replace('<b>', `<b class="${!i.done && C.past(i, now()) ? 'past' : ''}">${!i.done && i.at && !i.day && !C.past(i, now()) ? `<em>${C.clock(i.at).split(' ')[1]}</em> ` : ''}`)).join('')}</section>`; }).join('');
const freeCard = () => { const l = C.groups(s, now()).free; return l.length ? `<button class="free" data-a="free" aria-expanded="${free}"><span>有空再做　${l.length} 件</span>${ic('next')}</button>${free ? `<section class="day"><div>${l.map(line).join('')}</div></section>` : ''}` : ''; };
const weekHome = () => {
  const n = C.total(s), w = weeks(), d = seven(), b = book();
  const tools = `<div class="tools"><button class="round" data-a="layout" aria-label="${b ? '換成日期條' : '換成手帳格子'}">${ic(b ? 'rows' : 'grid')}</button><button class="round" data-a="go" data-v="set" aria-label="設定">${ic('gear')}</button></div>`;
  const kuri = `<p class="say" aria-live="polite"><span id="say"></span></p><div id="pet"><div><canvas></canvas></div><button data-a="pet" aria-label="跟栗子說話"></button></div><div class="desk"></div><button id="jar" data-a="go" data-v="jar" aria-label="瓜子罐，共 ${n} 顆">${jarArt(C.jar(n).now)}</button>`;
  const nav = `<div class="nav"><button class="round" data-a="week" data-v="-1" aria-label="前一週">${ic('back')}</button><p>${md(d[0])} – ${md(d[6])}<small>${weekName(w)}</small></p>${w ? '<button class="chip" data-a="day" data-v="0">回這週</button>' : ''}<button class="round" data-a="week" data-v="1" aria-label="後一週">${ic('next')}</button></div>`;
  return `<div class="week ${b ? 'book' : ''}">${b ? `<div class="bar0">${tools}</div>` : `<section class="scene">${tools}${kuri}</section>`}${nav}<div class="turn ${slide}">${b ? `<div class="cells">${cells()}<section class="cell scene">${kuri}</section></div>` : strip() + [0, 1, 2].map(i => dayCard(C.on(from(), i, 0))).join('')}</div>${tipGoogle()}${freeCard()}</div>
    <div class="foot0"><div class="bar"><button class="field" data-a="new">想到什麼，寫給栗子</button><button class="round" data-a="voice" aria-label="用說的">${ic('mic')}</button><button class="round add" data-a="new" aria-label="新增一件">${ic('plus')}</button></div></div>`;
};
const VIEW = {
  home() {
    if (mine) return weekHome();
    const d = new Date(), g = C.groups(s, now()), n = C.total(s), j = C.jar(n);
    return `<section class="scene"><p class="date soft">${d.getMonth() + 1}月${d.getDate()}日 星期${C.WD[d.getDay()]}</p><button class="round" data-a="go" data-v="set" aria-label="設定">${ic('gear')}</button>
      <p class="say" id="say" aria-live="polite"></p><div id="pet"><div><canvas></canvas></div><button data-a="pet" aria-label="跟栗子說話"></button></div><div class="desk"></div>
      <button id="jar" data-a="go" data-v="jar" aria-label="瓜子罐，共 ${n} 顆">${jarArt(j.now)}<span>${n} 顆</span></button></section>
      <div class="list">${tipHome()}${tipGoogle()}${GROUP.map(([k, t]) => g[k].length ? `<h2>${t}</h2>${g[k].map(row).join('')}` : '').join('') || `<p class="empty">桌上沒有待辦。<br>想到什麼，直接打字或用說的。</p>`}</div>
      <div class="foot0">${s.set.words.length ? `<div class="words">${s.set.words.map((w, i) => `<button data-a="word" data-v="${i}">${esc(wordName(w))}</button>`).join('')}</div>` : ''}<div class="bar"><button class="field" data-a="new">想到什麼，寫給栗子</button><button class="round" data-a="voice" aria-label="用說的">${ic('mic')}</button><button class="round add" data-a="new" aria-label="新增一件">${ic('plus')}</button></div></div>`;
  },
  jar() {
    const n = C.total(s), j = C.jar(n), l = s.items.filter(i => i.done).sort((a, b) => b.done - a.done), days = new Map(); for (const i of l) { const k = C.dayName(i.done, now()); days.set(k, [...days.get(k) ?? [], i]); }
    return `<div class="page"><div class="top"><button class="round" data-a="go" data-v="home" aria-label="回到桌面">${ic('back')}</button><h1>瓜子罐</h1></div>
      <div class="card" style="overflow:hidden"><h2>${n ? `收了 ${n} 顆瓜子` : '還沒有瓜子'}</h2><p class="soft">${n ? (j.full ? `滿了 ${j.full} 罐，這一罐 ${j.now} 顆。` : `再 ${C.JAR - j.now} 顆就滿一罐。`) : '每做完一件事，栗子就收一顆。'}</p><canvas id="pile"></canvas></div>
      ${l.length ? `<div class="card"><h2>做完的事</h2><p class="soft small">按錯了可以放回清單。明細留 ${C.KEEP} 天，瓜子一直都在。</p>${[...days].map(([k, v]) => `<h3 class="soft" style="margin-top:14px">${esc(k)}　${v.length} 顆</h3>${v.map(i => `<div class="done">${seed}<span>${esc(i.t)}</span><button data-a="undone" data-id="${i.id}">放回去</button></div>`).join('')}`).join('')}</div>` : ''}</div>`;
  },
  set() {
    const q = s.set, can = native?.canNotify(), time = (k, n) => `<label class="set"><span>${n}</span><input type="time" id="t-${k}" value="${q[k]}" required></label>`;
    return `<div class="page"><div class="top"><button class="round" data-a="go" data-v="home" aria-label="回到桌面">${ic('back')}</button><h1>設定</h1></div>
      ${native ? `<div class="card"><h2>提醒</h2><div class="set"><span>通知${can ? '已經打開' : '還沒打開'}</span>${can ? '' : '<button class="link" data-a="allow">打開</button>'}</div><button class="set" data-a="late"><span>提醒不準時？</span><span class="soft">›</span></button></div>`
      : `<div class="card"><h2>${ios ? 'iPhone 版說明' : '網頁版說明'}</h2><p>${ios ? '網頁版不能自己跳通知，所以有時間的事，可以加進手機的行事曆，由行事曆提醒你。' : '網頁版關掉後不會跳通知。Android 手機請改用安裝版。'}</p><div class="pick" style="margin-top:12px">${ios ? '<button data-a="howto">放到主畫面</button>' : '<button data-a="apk">下載 Android 版</button>'}</div></div>`}
      ${cardGoogle(time)}
      ${native ? `<div class="card"><h2>盯著我</h2><p class="soft small">沒做完，隔多久再叫一次</p><div class="pick" style="margin:12px 0 6px">${[15, 30, 60].map(v => `<button data-a="every" data-v="${v}" aria-pressed="${q.every === v}">${v} 分鐘</button>`).join('')}</div>${time('from', '晚上不吵我，從')}${time('to', '到早上')}</div>` : ''}
      <div class="card"><h2>快速時間</h2><p class="soft small">說「早上」「傍晚」「晚上」時，栗子用這個時間</p>${time('am', '早上')}${time('eve', '傍晚')}${time('pm', '晚上')}</div>
      <div class="card"><h2>常用小事</h2><p class="soft small">${mine ? '按＋新增時會出現' : '放在輸入列上面'}，點一下就帶入。最多 8 個。</p>${q.words.map((w, i) => `<div class="set ${i ? '' : 'first'}"><span>${esc(w)}</span><button class="link" data-a="word-del" data-v="${i}" aria-label="拿掉 ${esc(w)}">拿掉</button></div>`).join('')}${q.words.length < 8 ? '<div class="row" style="margin-top:8px"><input type="text" id="word" class="grow" maxlength="10" placeholder="例如：印" aria-label="新的常用小事"><button class="btn" data-a="word-add">加入</button></div>' : ''}</div>
      ${native ? `<div class="card"><h2>主畫面小工具</h2><p class="soft small">點一種就放到主畫面，也可以長按主畫面自己找。</p><div class="pick" style="margin-top:12px">${(mine ? [['big', '三天 4×4'], ['book', '手帳 4×4'], ['wide', '一天 4×2'], ['small', '小張 2×2'], ['line', '一條 4×1']] : [['small', '小的 2×2'], ['wide', '清單 4×2'], ['line', '一條 4×1']]).map(([v, n]) => `<button data-a="pin" data-v="${v}">${n}</button>`).join('')}</div><p style="margin:16px 0 9px">底色</p><div class="pick">${[['wood', '木屑窩'], ['clear', '透明']].map(([v, n]) => `<button data-a="widget" data-v="${v}" aria-pressed="${q.widget === v}">${n}</button>`).join('')}</div></div>` : ''}
      <div class="card"><h2>畫面明暗</h2><div class="pick" style="margin-top:12px">${[['auto', '晚上自動變夜燈'], ['day', '木屑窩'], ['night', '夜燈']].map(([v, n]) => `<button data-a="theme" data-v="${v}" aria-pressed="${q.theme === v}">${n}</button>`).join('')}</div></div>
      <div class="card"><h2>備份</h2><p class="soft small">${google()?.on ? '栗子記的只存在這支手機，換手機前先存一份。備份檔裡沒有 Google 的網址和密碼。' : '待辦只存在這支手機，不會上傳。換手機前先存一份。'}</p><div class="pick" style="margin-top:12px"><button data-a="backup">存備份檔</button><button data-a="restore">讀備份檔</button></div></div>
      <button class="btn red" data-a="wipe">清除所有資料</button></div>`;
  },
};
const cardGoogle = time => {
  const g = google(); if (!g) return '';
  if (!g.on) return `<div class="card"><h2>Google Tasks</h2><p class="soft small">連上之後，未完成的工作會和栗子的待辦排在一起。</p><div class="fields"><label>網址<input type="text" id="g-url" autocomplete="off" autocapitalize="off" spellcheck="false" inputmode="url" placeholder="結尾是 /exec"></label><label>密碼<input type="text" id="g-key" autocomplete="off" autocapitalize="off" spellcheck="false" placeholder="16 個字"></label></div><p class="err" id="g-err" aria-live="polite"></p><button class="btn" data-a="g-link" style="width:100%;margin-top:14px">連線</button></div>`;
  const n = C.open(s).filter(i => i.g).length;
  return `<div class="card"><h2>Google Tasks</h2><div class="set"><span>${n} 件未完成<br><span class="soft small">${g.last ? ago(g.last) + '更新' : '還沒更新'}</span></span><button class="link" data-a="g-now">現在更新</button></div>${g.err ? `<p class="err" style="padding-bottom:12px">${esc(g.err)}</p>` : ''}${time('dig', '早上合併提醒')}<button class="set" data-a="g-off"><span>中斷連線</span><span class="soft">›</span></button></div>`;
};
const wordName = w => ({ 買: '買東西', 回訊息給: '回訊息', 打電話給: '打電話', 帶: '帶東西' })[w] ?? w;
const render = top => {
  const t = tod(), r = document.documentElement; r.dataset.tod = t; const v = n => getComputedStyle(r).getPropertyValue(n).trim(), up = v(page === 'home' ? '--sky' : '--bg');
  $('meta[name=theme-color]').content = up; native?.bars(up, v('--bg'), t !== 'night');
  const y = scrollY, half = top ? [] : ['g-url', 'g-key', 'word'].map(k => [k, $('#' + k)?.value]); $('#view').innerHTML = VIEW[page](); for (const [k, v] of half) if (v && $('#' + k)) $('#' + k).value = v; paintPet();
  if (page === 'jar') { const w = $('.card').clientWidth, n = C.jar(C.total(s)).now; Kuri.pile($('#pile'), n, w, n ? 34 + Math.ceil(n / 14) * 13 : 10); }
  scrollTo(0, top ? 0 : y);
};

// ---- 提示條 ----
let toastT = 0, back = null;
const toast = (t, undo, name = '復原') => { const e = $('#toast'); back = undo ?? null; e.innerHTML = `<span></span>${undo ? `<button data-a="undo">${name}</button>` : ''}`; $('span', e).textContent = t; e.classList.add('on'); clearTimeout(toastT); toastT = setTimeout(() => { e.classList.remove('on'); back = null; }, 6000); };

// ---- 做完：勾變瓜子，飛進罐子 ----
const busy = new Set();
const tick = async (id, el) => {
  const i = s.items.find(q => q.id === id); if (!i || i.done || busy.has(id)) return; busy.add(id);
  C.finish(s, id, now()); save();
  const g = C.groups(s, now()), left = g.late.length + g.today.length, rest = C.open(s).length, n = C.total(s);
  const say = n % C.JAR === 0 ? `瓜子罐裝滿了！第 ${n / C.JAR} 罐。` : !rest ? '全部做完了！瓜子收好了。' : !left && i.at ? '今天的都做完了，剩下的不急。' : `收好一顆！${left ? `今天還有 ${left} 件。` : `還有 ${rest} 件，不急。`}`;
  toast(`完成：${short(i.t, 14)}`, () => { C.restore(s, id, now()); save(); setMood(null); render(); });
  const item = el?.closest('.item'), jar = $('#jar'), mb = item && getComputedStyle(item).marginBottom;
  if (item) {
    item.classList.add('off'); $('.box i', item).innerHTML = seed;
    if (!still.matches && jar && document.body.animate) {
      const a = $('.box svg', item).getBoundingClientRect(), b = jar.getBoundingClientRect(), f = document.createElement('div'); f.className = 'fly'; f.innerHTML = seed; document.body.append(f);
      await new Promise(r => setTimeout(r, 260)); $('.box i', item)?.replaceChildren();
      const x0 = a.left + a.width / 2 - 13, y0 = a.top + a.height / 2 - 21, x1 = b.left + b.width / 2 - 13, y1 = Math.max(-60, b.top - 4), at = (p, r, k) => ({ transform: `translate(${x0 + (x1 - x0) * p}px,${y0 + (y1 - y0) * p - Math.sin(p * 3.140) * 70}px) rotate(${r}deg) scale(${k})` });
      const h = item.offsetHeight; item.animate([{ height: h + 'px', opacity: 1, marginBottom: mb }, { height: h + 'px', opacity: 1, marginBottom: mb, offset: .35 }, { height: 0, opacity: 0, marginBottom: 0 }], { duration: 620, easing: 'ease-in-out', fill: 'forwards' });
      await f.animate([at(0, 0, 1), at(.25, 110, 1.250), at(.5, 210, 1.200), at(.75, 300, 1), at(1, 380, .72)], { duration: 640, easing: 'ease-in' }).finished.catch(() => {}); f.remove();
    } else await new Promise(r => setTimeout(r, 350));
  }
  busy.delete(id); if (page === 'home' && !busy.size) render(); $('#jar')?.classList.add('bump'); setMood({ pose: 10, hop: !rest || n % C.JAR === 0, say }, 4500);
};

// ---- 面板 ----
const fit = () => { const v = window.visualViewport, e = $('#shade'); if (!v || e.hidden) return; e.style.height = v.height + 'px'; e.style.top = v.offsetTop + 'px'; };
window.visualViewport?.addEventListener('resize', fit); window.visualViewport?.addEventListener('scroll', fit);
const close = () => { sheet = null; const e = $('#shade'); e.hidden = true; e.innerHTML = ''; };
const local = t => { const d = new Date(t), p = n => String(n).padStart(2, '0'); return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}T${p(d.getHours())}:${p(d.getMinutes())}`; };
const head = t => `<div class="row"><h2 class="grow" style="font-size:24px">${t}</h2><button class="x" data-a="close" aria-label="關閉">×</button></div>`;
const SHEET = {
  item() { const q = sheet; if (mine) return `${head(q.id ? '修改這件事' : '交給栗子')}<textarea id="t" maxlength="${q.g ? 1024 : 200}" enterkeyhint="done" aria-label="要做什麼" aria-describedby="err" placeholder="例如：明天三點打電話">${esc(q.t)}</textarea><div id="more">${more()}</div>
    <p class="err" id="err" aria-live="polite"></p><div class="btns ${q.id ? 'wide' : ''}">${q.id ? '<button class="btn red" data-a="del">刪除</button>' : ''}<button class="btn" data-a="ok">${q.id ? '儲存' : '記下來'}</button></div>`; return `${head(q.id ? '修改這件事' : '交給栗子')}<textarea id="t" maxlength="${q.g ? 1024 : 200}" enterkeyhint="done" aria-label="要做什麼" aria-describedby="err" placeholder="例如：明天三點打電話給書商">${esc(q.t)}</textarea><div id="more" style="display:grid;gap:13px">${more()}</div>
    <p class="err" id="err" aria-live="polite"></p><div class="btns ${q.id && !q.g ? 'wide' : ''}">${q.id && !q.g ? '<button class="btn red" data-a="del">刪除</button>' : ''}<button class="btn" data-a="ok">${q.id ? '儲存' : '記下來'}</button></div>${q.id && q.at > now() && !native ? '<button class="link" data-a="cal-now">加到手機行事曆</button>' : ''}`; },
  ask() { return `${head(sheet.title)}<p>${sheet.text}</p><div class="btns"><button class="btn line" data-a="close">${sheet.no ?? '取消'}</button><button class="btn" data-a="yes">${sheet.yes}</button></div>`; },
  hello() { return `<div style="text-align:center;height:196px"><canvas id="face" style="transform:scale(.8);transform-origin:50% 0"></canvas></div><h2 style="text-align:center;font-size:26px">嗨，我是栗子，你的小祕書</h2><p style="text-align:center">想到什麼就交給我。寫「明天三點打電話」，我會自己抓時間。<br>做完打勾，就收一顆瓜子。</p><div class="btns"><button class="btn" data-a="hello">${native ? '好，時間到了提醒我' : '開始'}</button></div>`; },
  howto() { return `${head('放到 iPhone 主畫面')}<ol><li>用 <b>Safari</b> 打開這一頁</li><li>按下方或右上角的「分享」</li><li>往下找「加入主畫面」，按「加入」</li><li>之後從主畫面的栗子打開</li></ol><p class="soft">放好以後再開始記，因為主畫面版和 Safari 的資料是分開的。</p><div class="btns"><button class="btn" data-a="tip-off">知道了</button></div>`; },
};
const when = q => q.at ? `<div class="when">${ic(q.day ? 'cal' : 'bell')}<span class="grow">${esc(q.day ? C.dayName(q.at, now()) : C.label(q.at, now()))}${C.past(q, now()) ? '<span class="err">　已經過了</span>' : ''}</span></div>` : '';
// Bacon 版：一行看時間、一排選日子、一排開關，其他都收起來
const moreWeek = () => {
  const q = sheet, on = !!q.at && !q.own, words = !q.id && !q.at && !q.t.trim() && s.set.words.length, can = !q.g && lists().length && google()?.on;
  return `<div class="slot">${q.at ? when(q) : words ? `<div class="words">${s.set.words.map((w, i) => `<button data-a="word" data-v="${i}">${esc(wordName(w))}</button>`).join('')}</div>` : `<p class="soft">${q.g ? '沒有訂日期' : '不提醒，有空再做'}</p>`}</div>
  <div class="pick four">${C.near(now(), s.set).map(x => `<button data-a="at" data-v="${q.g ? C.on(x.at, 0, 0) : x.at}" data-day="${q.g ? 1 : ''}" aria-pressed="${on && C.gap(q.at, x.at) === 0}">${x.n}</button>`).join('')}<button data-a="own" aria-pressed="${!!q.own}">自己選</button><button data-a="at" data-v="0" aria-pressed="${!q.at && !q.own}">${q.g ? '不訂日期' : '不提醒'}</button></div>
  ${q.own ? `<input type="datetime-local" id="own" value="${local(q.at || C.near(now(), s.set)[0].at)}" aria-label="提醒時間">` : ''}
  ${q.at && !q.day || can ? `<div class="pick flag">${q.at && !q.day ? `<button data-a="watch" role="switch" aria-checked="${!!q.w}">${ic('eye')}盯著我</button>` : ''}${can ? `<button data-a="also" role="switch" aria-checked="${!!q.list}">${ic('cal')}也存到 Google</button>` : ''}</div>` : ''}
  ${can && q.list ? `<div class="pick in">${lists().map(l => `<button data-a="list" data-v="${s.gl.indexOf(l)}" aria-pressed="${q.list === l.id}">${esc(listName(l.id))}</button>`).join('')}</div>` : ''}
  ${q.g ? `<p class="soft small"><span class="tag">${esc(listName(q.g.list))}</span>　修改和刪除，Google Tasks 會一起改</p>` : ''}`;
};
const more = () => { if (mine) return moreWeek(); const q = sheet, l = C.quick(now(), s.set); return `${when(q)}<div class="pick">${l.map((x, i) => `<button data-a="at" data-v="${x.at}" aria-pressed="${!q.own && q.at === x.at}">${x.n}</button>`).join('')}<button data-a="own" aria-pressed="${!!q.own}">自己選</button><button data-a="at" data-v="0" aria-pressed="${!q.at && !q.own}">${q.g ? '不訂日期' : '不提醒'}</button></div>
  ${q.own ? `<input type="datetime-local" id="own" value="${local(q.at || C.quick(now(), s.set)[0].at)}" aria-label="提醒時間">` : ''}${q.at && !q.day ? `<button class="set first" data-a="watch" role="switch" aria-checked="${!!q.w}" style="min-height:52px"><span style="line-height:1.35">盯著我<br><span class="soft small">${native ? `沒做完，每 ${s.set.every} 分鐘再叫一次` : '重要的事，行事曆會提醒兩次'}</span></span><span class="sw"></span></button>` : ''}${also(q)}`; };
// 新記的事可以選要不要也放進 Google；從 Google 來的，說明改了會怎樣
const also = q => {
  if (q.g) return `<p class="soft small"><span class="tag">${esc(listName(q.g.list))}</span>　改標題或日期，Google Tasks 會一起改；幾點只記在手機。要刪除請到 Google Tasks。</p>`;
  if (!s.gl?.length || !google()?.on) return '';
  return `<button class="set first" data-a="also" role="switch" aria-checked="${!!q.list}" style="min-height:52px"><span style="line-height:1.35">也存到 Google Tasks<br><span class="soft small">存標題和日期，幾點只記在手機</span></span><span class="sw"></span></button>${q.list ? `<div class="pick">${s.gl.map((l, i) => `<button data-a="list" data-v="${i}" aria-pressed="${q.list === l.id}">${esc(listName(l.id))}</button>`).join('')}</div>` : ''}`;
};
const openSheet = o => { close(); $('#toast').classList.remove('on'); sheet = o; const e = $('#shade'); e.hidden = false; e.innerHTML = `<div class="sheet ${mine && o.type === 'item' ? 'slim' : ''}" role="dialog" aria-modal="true">${SHEET[o.type]()}</div>`; fit(); if (o.type === 'hello') Kuri.draw($('#face'), { seeds: 0, pose: 4 }); if (o.type === 'item' && !o.id) { const t = $('#t'); t.focus(); t.setSelectionRange(t.value.length, t.value.length); } else $('.btn:last-child', e)?.focus({ preventScroll: true }); };
// 打字時自己抓時間；自己點過時間就不再改
const read = () => { const q = sheet; q.t = $('#t').value; if (!q.hand) { const p = C.parse(q.t, now(), s.set), d = q.base, at = p.past ? 0 : d && !p.at ? C.on(d, 0, C.hm(s.set.am)) : d && p.bare ? C.on(d, 0, C.hm(local(p.at).slice(11))) : p.at; q.auto = p.at > 0; if (at !== q.at || mine && $('.slot .words, .slot p')) { q.at = at; if (!at) q.w = false; $('#more').innerHTML = more(); } $('#err').textContent = p.past ? '寫的時間已經過了，這樣存不會提醒' : ''; } else $('#err').textContent = ''; };
// 正在看別天時按新增，就先幫忙帶那一天
const base = t => mine && t && C.gap(t, now()) > 0 ? { base: t, at: C.on(t, 0, C.hm(s.set.am)) } : {};
const openItem = (t = '', o = {}) => { openSheet({ type: 'item', t, at: 0, w: false, ...o }); if (t && !o.id) read(); };

// ---- 行事曆（網頁版用） ----
const calendar = async i => {
  const name = '栗子待辦.ics', f = new File([C.ics(i, now())], name, { type: 'text/calendar' });
  if (ios && home && navigator.canShare?.({ files: [f] })) { try { await navigator.share({ files: [f] }); } catch {} return; }
  const u = URL.createObjectURL(f), a = document.createElement('a'); a.href = u; a.download = name; document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(u), 6e4);
};

// ---- 用說的 ----
const heard = t => { if (!t) return; openItem(t.replace(/[。．.]$/, ''), base(day)); };
const voice = () => {
  if (native) return native.voice(); const R = window.SpeechRecognition ?? window.webkitSpeechRecognition;
  if (!R || ios && home) { openItem(); toast('按鍵盤上的麥克風就能用說的'); return; }
  const r = new R(); r.lang = 'zh-TW'; let got = false; r.onresult = e => { got = true; heard(e.results[0][0].transcript); }; r.onerror = e => { got = true; if (e.error !== 'aborted') { openItem(); toast(e.error === 'not-allowed' ? '沒有麥克風權限，先用打字的' : '沒聽清楚，再說一次或用打字的'); } }; r.onend = () => { if (!got) setMood(null); };
  try { r.start(); page = 'home'; setMood({ pose: 6, say: '我在聽，請說……' }, 12000); } catch { openItem(); }
};

const turn = n => { mood = null; slide = n > 0 ? 'fwd' : n < 0 ? 'rev' : ''; render(); slide = ''; };
const DO = {
  go: v => { page = v; render(true); }, new: v => openItem('', base(v ? +v : day)), voice, word: v => { const w = s.set.words[v]; openItem(w, sheet?.base ? base(sheet.base) : {}); },
  day: v => { const w = weeks(); look(+v || now()); turn(weeks() - w); }, week: v => { const t = C.on(C.monday(from()), 7 * v, 0); look(C.gap(t, C.monday(now())) === 0 ? now() : t, 'week'); turn(+v); },
  free: () => { free = !free; render(); if (free) $('.free').scrollIntoView({ block: 'center', behavior: still.matches ? 'auto' : 'smooth' }); }, layout: () => { s.set.home = book() ? 'strip' : 'book'; about = 'day'; save(); render(true); },
  pet: () => { if (!mood && napping()) return setMood({ pose: 9, say: '嗯……還有事要記嗎？' }); const [p, t] = CHAT[tapN++ % CHAT.length](); setMood({ pose: p, say: t }, 6000); },
  tick: (v, b) => tick(b.dataset.id, b), edit: (v, b) => { const i = s.items.find(q => q.id === b.dataset.id); if (i) openItem(i.t, { ...i, hand: true, was: i.at }); },
  undone: (v, b) => { const i = C.restore(s, b.dataset.id, now()); save(); render(); if (i) toast(`放回清單了：${short(i.t, 12)}`); },
  at: (v, b) => { const q = sheet; q.t = $('#t').value; q.hand = true; q.own = false; q.day = !!b?.dataset.day; q.at = +v; if (!q.at) q.w = false; if (q.auto) { const p = C.parse(q.t, now(), s.set); q.t = $('#t').value = p.t; q.auto = false; } $('#more').innerHTML = more(); $('#err').textContent = ''; },
  own: () => { const q = sheet; q.t = $('#t').value; if (q.auto) { q.t = $('#t').value = C.parse(q.t, now(), s.set).t; q.auto = false; } q.hand = q.own = true; if (q.day) { const [h, m] = s.set.am.split(':').map(Number); q.at = C.on(q.at, 0, h * 60 + m); q.day = false; } q.at = q.at || C.quick(now(), s.set)[0].at; $('#more').innerHTML = more(); $('#own').focus(); },
  also: () => { const q = sheet; q.list = q.list ? '' : (mine ? lists() : s.gl).find(l => l.id === s.glast)?.id ?? (mine ? lists() : s.gl)[0].id; $('#more').innerHTML = more(); }, list: v => { sheet.list = s.gl[v].id; $('#more').innerHTML = more(); },
  'g-link': () => { const u = $('#g-url').value.trim(), k = $('#g-key').value.trim(), b = $('[data-a=g-link]'); $('#g-err').textContent = ''; b.disabled = true; b.textContent = '連線中……'; native.googleLink(u, k); },
  'g-now': () => { toast('正在問 Google……'); native.googleNow(); },
  'g-off': () => openSheet({ type: 'ask', title: '中斷 Google Tasks？', text: '從 Google 來、還沒做的會離開這支手機，在 Google Tasks 裡都還在。瓜子和栗子自己記的會留著。', yes: '中斷連線', go: () => native.googleOff() }),
  watch: () => { sheet.w = !sheet.w; $('#more').innerHTML = more(); },
  ok: () => {
    const q = sheet, raw = $('#t').value.trim(), g = C.parse(raw, now(), s.set), p = q.hand || g.past ? { t: raw } : g, E = t => { $('#err').textContent = t; $('#t').focus(); };
    if (!p.t) return E('先寫一下要做什麼'); if (q.at && !q.day && q.at <= now() && q.at !== q.was) { $('#err').textContent = '這個時間已經過了，換一個吧'; return; }
    const fresh = !q.id, i = C.put(s, q.id ?? uid(), { t: p.t, at: q.at, w: q.w, day: q.day, list: q.list }, now()); close(); page = 'home'; save(); if (mine && i.at && !(C.gap(i.at, from()) >= 0 && C.gap(i.at, from()) < 3)) look(Math.max(i.at, now())); render(fresh);
    setMood({ pose: fresh ? 4 : 0, say: i.at > now() && !i.day ? `記好了，${esc(C.dayName(i.at, now()))} <span class="nb">${esc(C.clock(i.at))}</span>${native ? ' 叫你' : ''}。` : fresh ? '記好了，有空再做就好。' : '改好了。' });
    if (native && i.at > now() && !i.day) native.askNotify(); if (!native && i.at > now() && (fresh || q.at !== q.was)) toast(ios ? '要手機提醒你嗎？' : '網頁版不會跳提醒', () => calendar(i), '加到行事曆');
  },
  del: () => {
    const id = sheet.id, g = sheet.g && google();
    if (g?.on && g.v < 2) return openSheet({ type: 'ask', title: '先更新 Google 那端', text: '刪除 Google Tasks 的工作，要先把 Apps Script 換成新的程式。換好後回到這裡，到「設定」按「現在更新」就能刪。', yes: '知道了', no: '取消', go: () => {} });
    close(); const i = C.remove(s, id, now()); save(); render(); toast(i.g ? '刪掉了，Google 也會一起刪' : '刪掉了', () => { C.unremove(s, i, now()); save(); render(); });
    if (i.g) setTimeout(() => { load(); save(); }, 8000); // 過了能復原的時間，才送去 Google
  },
  'cal-now': () => { const i = s.items.find(q => q.id === sheet.id); close(); calendar(i); },
  close, undo: () => { const f = back; $('#toast').classList.remove('on'); back = null; f?.(); }, yes: () => { const f = sheet.go; close(); f(); },
  hello: () => { s.started = true; close(); save(); render(); native?.askNotify(); if (!native) navigator.storage?.persist?.(); },
  howto: () => openSheet({ type: 'howto' }), 'tip-off': () => { close(); s.tip = true; save(); render(); }, apk: () => open(APK, '_blank', 'noopener'),
  allow: () => native.openSettings(true), late: () => openSheet({ type: 'ask', title: '讓提醒準時', text: '三星手機會讓少用的 App 休眠。到「應用程式資訊 → 電池」，選「不受限制」，提醒就不容易被擋掉。', yes: '帶我去設定', go: () => native.openSettings(false) }),
  every: v => { s.set.every = +v; save(); render(); }, theme: v => { s.set.theme = v; save(); render(); }, widget: v => { s.set.widget = v; save(); render(); }, pin: v => { if (!native.pin(v)) toast('請長按主畫面，從「小工具」裡找栗子待辦'); },
  'word-del': v => { const old = [...s.set.words]; s.set.words.splice(v, 1); save(); render(); toast('拿掉了', () => { s.set.words = old; save(); render(); }); },
  'word-add': () => { const w = $('#word').value.trim(); if (!w) return $('#word').focus(); if (s.set.words.includes(w)) return toast('已經有這個了'); s.set.words.push(w); $('#word').value = ''; save(); render(); },
  backup: () => { const t = JSON.stringify(s), n = `栗子待辦備份-${local(now()).slice(0, 10)}.json`; if (native) return native.backup(t, n); const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([t], { type: 'application/json' })); a.download = n; a.click(); },
  restore: () => native ? native.restore() : $('#file').click(),
  wipe: () => openSheet({ type: 'ask', title: '清除所有資料？', text: google()?.on ? '手機上的待辦、做完的事和瓜子都會清掉，不能復原。Google Tasks 不受影響，下次更新會再匯入。' : '待辦、做完的事和瓜子都會清掉，不能復原。設定會留著。', yes: '全部清除', go: () => { s.items = []; s.old = 0; save(); page = 'home'; render(true); } }),
};
const bring = t => { let o; try { o = JSON.parse(t); } catch {} if (!o || !Array.isArray(o.items) || !o.set) return toast('這不是栗子待辦的備份檔'); const n = C.mend(o); openSheet({ type: 'ask', title: '換成備份的內容？', text: `備份裡有 ${C.open(n).length} 件待辦、${C.total(n)} 顆瓜子。現在手機裡的會被換掉。`, yes: '換成備份', go: () => { s = n; s.started = true; save(); page = 'home'; render(true); toast('讀好了'); } }); };

addEventListener('click', e => { if (e.target.id === 'shade' && sheet?.type !== 'hello') { if (sheet.type !== 'item' || !$('#t').value.trim() || sheet.id) close(); return; } const b = e.target.closest('[data-a]'); if (b && !b.disabled) DO[b.dataset.a]?.(b.dataset.v, b); });
addEventListener('input', e => { const t = e.target; if (t.id === 't') read(); if (t.id === 'own' && t.value) { sheet.at = +new Date(t.value); const w = $('.when'); if (w) w.outerHTML = when(sheet); $('#err').textContent = ''; } });
addEventListener('change', e => { const t = e.target; if (t.id.startsWith('t-') && C.isT(t.value)) { s.set[t.id.slice(2)] = t.value; save(); } if (t.id === 'file' && t.files[0]) { t.files[0].text().then(bring); t.value = ''; } });
addEventListener('keydown', e => { if (e.isComposing || e.keyCode === 229) return; if (e.key === 'Escape' && sheet && sheet.type !== 'hello') close(); if (e.key === 'Enter' && e.target.id === 't') { e.preventDefault(); DO.ok(); } if (e.key === 'Enter' && e.target.id === 'word') DO['word-add'](); });

// 左右滑換週
let sx = null, sy = 0;
addEventListener('touchstart', e => { const t = e.touches[0]; sx = mine && page === 'home' && !sheet && e.touches.length === 1 && e.target.closest('.turn, .nav') ? t.clientX : null; sy = t.clientY; }, { passive: true });
addEventListener('touchend', e => { if (sx === null) return; const t = e.changedTouches[0], x = t.clientX - sx, y = t.clientY - sy; sx = null; if (Math.abs(x) > 56 && Math.abs(x) > Math.abs(y) * 1.8) DO.week(x < 0 ? 1 : -1); }, { passive: true });

// ---- 手機端叫得到的 ----
window.kuriBack = () => { if (sheet) { if (sheet.type !== 'hello') close(); return true; } if (page !== 'home') { page = 'home'; render(true); return true; } if (mine && day) { look(now()); render(true); return true; } return false; };
window.kuriReload = () => { if (sheet || busy.size) { const q = native?.load(); if (q) s = C.mend(JSON.parse(q)); return; } load(); if (!/^(INPUT|TEXTAREA)$/.test(document.activeElement?.tagName)) render(); };
window.kuriLinked = e => { if (!e) { load(); render(); toast(`連上了，匯入 ${C.open(s).filter(i => i.g).length} 件`); native.askNotify(); return; } const b = $('[data-a=g-link]'); if (b) { b.disabled = false; b.textContent = '連線'; $('#g-err').textContent = e; } else toast(e); };
window.kuriSynced = e => { load(); if (!sheet) render(); toast(e || '更新好了'); };
window.kuriNotify = ok => { if (!ok) toast('通知沒有打開，時間到了我叫不到你', () => native.openSettings(true), '去打開'); if (page === 'set') render(); };
window.kuriHeard = t => t ? heard(t) : openItem(); window.kuriShare = t => { page = 'home'; render(true); openItem(t.replace(/\s+/g, ' ').trim().slice(0, 200)); };
const ymd = d => d ? +new Date(d + 'T00:00') : 0;
window.kuriNew = d => { led = now(); page = 'home'; if (!sheet) { if (mine && d) look(ymd(d)); if (mine) render(true); openItem('', base(ymd(d))); } };
let went = 0, led = 0; // 離開超過五分鐘再回來，從今天看起；從小工具點日期進來的除外
if (mine) document.addEventListener('visibilitychange', () => { if (document.hidden) went = now(); else if (went && now() - went > 3e5 && now() - led > 5000 && day && !sheet) { look(now()); render(true); } });
window.kuriDay = d => { led = now(); if (sheet) return; page = 'home'; look(ymd(d) || now()); render(true); }; window.kuriToast = toast; window.kuriSaved = ok => toast(ok ? '備份存好了' : '沒有存成功，再試一次'); window.kuriImport = bring;

// 開著的時候也看時間：到點了栗子直接在畫面上說
let mark = '';
setInterval(() => {
  const k = tod() + new Date().getHours() + C.open(s).filter(i => C.past(i, now())).length + C.gap(now(), 0); let hit = [];
  if (!native) { hit = C.due(s, now()); if (hit.length) save(); }
  if (k !== mark || hit.length) { const first = !mark; mark = k; if (!first && !sheet && !busy.size && !(page === 'set')) render(); }
  if (hit.length && !sheet) setMood({ pose: 6, hop: true, say: `時間到了：<em>${esc(short(hit[0].t))}</em>` }, 15000);
}, 5000);
document.addEventListener('visibilitychange', () => { if (!document.hidden && !native && !sheet) { load(); render(); } });
addEventListener('resize', () => { if (page === 'jar') render(); });

load(); render(true); if (!s.started) openSheet({ type: 'hello' }); native?.ready?.();
if (!native && 'serviceWorker' in navigator && location.protocol === 'https:') navigator.serviceWorker.register('sw.js').catch(() => {});
}
