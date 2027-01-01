// 栗子待辦的 Google Tasks 窗口。
// 會做的事：讀未完成的工作、打勾、改標題或日期、新增、刪除你在手機上按了刪除的那一件。
// 第 2 版（2027-01-01）：可以刪除。
const VERSION = 2;

/** 第一次請執行這個：確認讀得到，並顯示要填進手機的密碼。 */
function start() {
  const r = pull_(lists_());
  console.log('讀取成功：' + r.lists.length + ' 個清單，' + r.items.length + ' 項未完成');
  console.log('手機要填的密碼：' + key_());
}

/** 密碼外流時執行這個，舊密碼馬上失效，再把新的填進手機。 */
function newPassword() {
  PropertiesService.getScriptProperties().deleteProperty('key');
  console.log('新的密碼：' + key_());
}

function doGet() { return ContentService.createTextOutput('栗子的窗口開著。請從手機的栗子待辦連線。'); }

function doPost(e) {
  let r;
  try {
    const q = JSON.parse(e.postData.contents);
    r = q.k === key_() ? work_(q) : { ok: false, error: 'key' };
  } catch (x) { r = { ok: false, error: String(x && x.message || x).slice(0, 300) }; }
  return ContentService.createTextOutput(JSON.stringify(r)).setMimeType(ContentService.MimeType.JSON);
}

function key_() {
  const p = PropertiesService.getScriptProperties();
  let k = p.getProperty('key');
  if (!k) { k = Utilities.getUuid().replace(/-/g, '').slice(0, 16); p.setProperty('key', k); }
  return k;
}

function work_(q) {
  const lock = LockService.getScriptLock();
  lock.waitLock(20000);
  try {
    const lists = lists_(), did = {}, lost = {}, bad = {};
    for (const o of q.ops || []) {
      try { did[o.id] = o.del ? remove_(o) : o.g ? change_(o) : add_(o, lists); }
      catch (x) { if (gone_(x)) lost[o.id] = 1; else bad[o.id] = String(x && x.message || x).slice(0, 200); }
    }
    const r = pull_(lists), open = new Set(r.items.map(i => i.id)), gone = {};
    for (const [list, id] of q.known || []) {
      if (open.has(id)) continue;
      try {
        const t = Tasks.Tasks.get(list, id);
        if (t.deleted) gone[id] = 0;
        else if (t.status === 'completed') gone[id] = t.completed ? Date.parse(t.completed) : Date.now();
      } catch (x) { if (gone_(x)) gone[id] = 0; }
    }
    return { ok: true, v: VERSION, lists: r.lists, items: r.items, did: did, lost: lost, bad: bad, gone: gone };
  } finally { lock.releaseLock(); }
}

const gone_ = x => /not found|404/i.test(String(x && x.message || x));
const due_ = d => d ? d + 'T00:00:00.000Z' : null;

function lists_() {
  let page; const l = [];
  do { const r = Tasks.Tasklists.list({ maxResults: 100, pageToken: page }); l.push.apply(l, r.items || []); page = r.nextPageToken; } while (page);
  return l.map(x => ({ id: x.id, name: x.title }));
}

function pull_(lists) {
  const items = [];
  for (const l of lists) {
    let page;
    do {
      const r = Tasks.Tasks.list(l.id, { showCompleted: false, showAssigned: true, maxResults: 100, pageToken: page });
      for (const t of r.items || []) if (!t.deleted && t.status !== 'completed') items.push({ id: t.id, list: l.id, t: t.title || '', due: (t.due || '').slice(0, 10) });
      page = r.nextPageToken;
    } while (page);
  }
  return { lists: lists, items: items };
}

/** 只送有變的欄位。 */
function change_(o) {
  const t = {};
  if ('t' in o) t.title = o.t;
  if ('due' in o) t.due = due_(o.due);
  if ('done' in o) { t.status = o.done ? 'completed' : 'needsAction'; if (!o.done) t.completed = null; }
  Tasks.Tasks.patch(t, o.list, o.g);
  return { id: o.g, list: o.list };
}

/** 只刪指定的那一件。別人指派的、底下還有子工作的不刪，免得連帶刪到別的。 */
function remove_(o) {
  const had = o.g ? null : JSON.parse(PropertiesService.getScriptProperties().getProperty('added') || '[]').find(x => x[0] === o.id);
  const id = o.g || (had && had[1]), list = o.g ? o.list : had && had[2];
  if (!id) return {}; // 還沒存進 Google 就刪了
  if (Tasks.Tasks.get(list, id).assignmentInfo) throw new Error('這件是別人指派的，請到 Google Tasks 處理');
  let page;
  do {
    const r = Tasks.Tasks.list(list, { showCompleted: false, maxResults: 100, pageToken: page });
    if ((r.items || []).some(t => t.parent === id)) throw new Error('這件底下還有子工作，請到 Google Tasks 刪除');
    page = r.nextPageToken;
  } while (page);
  Tasks.Tasks.remove(list, id);
  return { id: id, list: list };
}

/** 手機沒收到回覆會再送一次，記住最近新增過的，才不會變成兩件。 */
function add_(o, lists) {
  const p = PropertiesService.getScriptProperties(), old = JSON.parse(p.getProperty('added') || '[]'), had = old.find(x => x[0] === o.id);
  if (had) { const r = { id: had[1], list: had[2] }; if (o.done) change_({ g: r.id, list: r.list, done: 1 }); return r; }
  const list = lists.some(l => l.id === o.list) ? o.list : lists[0].id, t = { title: o.t };
  if (o.due) t.due = due_(o.due);
  if (o.done) t.status = 'completed';
  const n = Tasks.Tasks.insert(t, list);
  p.setProperty('added', JSON.stringify(old.concat([[o.id, n.id, list]]).slice(-40)));
  return { id: n.id, list: list };
}
