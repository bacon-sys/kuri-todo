// 假的 Google Tasks：跑的是真正的 google/Code.gs，只有資料是假的。node tests/fake_google.js 8787
const vm = require('vm'), fs = require('fs'), http = require('http'), path = require('path');
const make = (from = 0) => {
  const lists = [], props = {}, logs = []; let seq = from, broken = '';
  const clone = o => JSON.parse(JSON.stringify(o)), L = id => { const l = lists.find(q => q.id === id); if (!l) throw new Error('API call to tasks.tasks.list failed with error: Not Found'); return l; };
  const find = (l, id) => { const t = L(l).items.find(q => q.id === id); if (!t) throw new Error('API call to tasks.tasks.get failed with error: Not Found'); return t; };
  const api = {
    Tasklists: { list: () => { if (broken) throw new Error(broken); return lists.length ? { items: lists.map(l => ({ id: l.id, title: l.title })) } : {}; } },
    Tasks: {
      list: (l, o) => { const a = L(l).items.filter(t => !t.deleted && (o.showCompleted !== false || t.status !== 'completed')), s = +(o.pageToken || 0), n = Math.min(o.maxResults, 3), p = a.slice(s, s + n); return { ...(p.length && { items: clone(p) }), ...(s + n < a.length && { nextPageToken: String(s + n) }) }; },
      get: (l, id) => clone(find(l, id)),
      patch: (c, l, id) => { const t = find(l, id); for (const k in c) if (c[k] === null) delete t[k]; else t[k] = c[k]; if (c.status === 'completed') t.completed = new Date().toISOString(); if (c.status === 'needsAction') delete t.completed; return clone(t); },
      remove: (l, id) => { find(l, id); L(l).items = L(l).items.filter(t => t.id !== id); },
      insert: (c, l) => { const t = { id: 'T' + ++seq + '_x-Y', status: 'needsAction', ...c }; L(l).items.unshift(t); return clone(t); },
    },
  };
  const ctx = vm.createContext({ Tasks: api, console: { log: t => logs.push(t) }, JSON, Date,
    ContentService: { MimeType: { JSON: 'j' }, createTextOutput: t => ({ t, setMimeType() { return this; } }) },
    PropertiesService: { getScriptProperties: () => ({ getProperty: k => props[k] ?? null, setProperty: (k, v) => { props[k] = String(v); }, deleteProperty: k => { delete props[k]; } }) },
    LockService: { getScriptLock: () => ({ waitLock() {}, releaseLock() {} }) }, Utilities: { getUuid: () => '0123abcd-4567-89ef-0123-456789abcdef' } });
  vm.runInContext(fs.readFileSync(path.join(__dirname, '../google/Code.gs'), 'utf8'), ctx);
  const add = (list, title, due, more) => { let l = lists.find(q => q.title === list); if (!l) lists.push(l = { id: 'L' + lists.length, title: list, items: [] }); if (title) l.items.push({ id: 'G' + ++seq + '-a_b', title, status: 'needsAction', ...(due && { due: due + 'T00:00:00.000Z' }), ...more }); };
  const by = t => lists.flatMap(l => l.items).find(q => q.title === t);
  return { ctx, lists, props, logs, add, by, post: q => JSON.parse(ctx.doPost({ postData: { contents: JSON.stringify(q) } }).t), raw: b => ctx.doPost({ postData: { contents: b } }).t, drop: t => { for (const l of lists) l.items = l.items.filter(q => q.title !== t); }, breakIt: m => { broken = m; } };
};
module.exports = make;
if (require.main === module) {
  const g = make(+process.argv[3] || 0), out = new Map(); let n = 0;
  http.createServer((q, r) => {
    let b = ''; q.on('data', d => b += d); q.on('end', () => {
      if (q.url === '/ctl') { const c = JSON.parse(b); let v = null; if (c.add) g.add(...c.add); if (c.done) Object.assign(g.by(c.done), { status: 'completed', completed: new Date().toISOString() }); if (c.drop) g.drop(c.drop); if (c.name) g.by(c.name[0]).title = c.name[1]; r.end(JSON.stringify(g.lists)); return; }
      if (q.method === 'POST' && q.url === '/macros/s/abc/exec') { out.set(String(++n), g.raw(b)); r.writeHead(302, { Location: '/macros/echo?u=' + n }); return r.end('<html>Moved</html>'); }
      const m = q.url.match(/^\/macros\/echo\?u=(\d+)$/); if (q.method === 'GET' && m) { r.setHeader('Content-Type', 'application/json'); return r.end(out.get(m[1])); }
      if (q.url === '/macros/s/login/exec') { r.writeHead(302, { Location: 'https://accounts.google.com/ServiceLogin' }); return r.end(); }
      r.writeHead(404); r.end('no');
    });
  }).listen(+process.argv[2] || 8787);
}
