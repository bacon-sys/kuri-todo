// Google 端窗口的規則
const make = require('./fake_google.js'); let n = 0, bad = 0;
const eq = (a, b, m) => { n++; if (JSON.stringify(a) !== JSON.stringify(b)) { bad++; console.log('✗ ' + m + '｜得到 ' + JSON.stringify(a) + '｜應該 ' + JSON.stringify(b)); } };
const g = make(); for (let i = 0; i < 7; i++) g.add('School Tasks', '事' + i, i % 2 ? '2027-01-0' + (i + 1) : ''); g.add('Home Tasks', '家事'); g.add('空的'); g.add('School Tasks', '舊的', '', { status: 'completed', completed: '2026-12-01T00:00:00Z' });
g.ctx.start(); const k = g.props.key; eq(g.logs, ['讀取成功：3 個清單，8 項未完成', '手機要填的密碼：' + k], '第一次執行'); eq(k.length, 16, '密碼長度');
eq(g.post({ k: 'x' }), { ok: false, error: 'key' }, '密碼錯不給資料'); eq(g.post({}), { ok: false, error: 'key' }, '沒密碼不給資料'); eq(JSON.parse(g.raw('壞掉')).ok, false, '壞資料'); eq(/家事|School/.test(g.ctx.doGet().t), false, '直接打開看不到東西');
let r = g.post({ k }); eq([r.ok, r.lists.length, r.items.length], [true, 3, 8], '全部讀到（有分頁）'); eq(r.items[1], { id: 'G2-a_b', list: 'L0', t: '事1', due: '2027-01-02' }, '一件的樣子');
r = g.post({ k, ops: [{ id: 'a', g: 'G1-a_b', list: 'L0', done: 1 }, { id: 'b', g: 'G2-a_b', list: 'L0', t: '新名字', due: '' }, { id: 'c', g: 'nope', list: 'L0', done: 1 }, { id: 'd', g: '', list: 'L1', t: '買米', due: '2027-01-09', done: 0 }], known: [['L0', 'G1-a_b'], ['L0', 'G3-a_b'], ['L0', 'zzz']] });
eq([g.by('事0').status, g.by('新名字').due, r.lost], ['completed', undefined, { c: 1 }], '打勾、改名、拿掉日期、不見的'); eq(Object.keys(r.gone), ['G1-a_b', 'zzz'], '離開清單的'); eq(r.gone.zzz, 0, '刪掉的'); eq(r.gone['G1-a_b'] > 1e12, true, '做完的時間'); eq(g.by('買米').due, '2027-01-09T00:00:00.000Z', '新增'); const id = r.did.d.id;
r = g.post({ k, ops: [{ id: 'd', g: '', list: 'L1', t: '買米', due: '2027-01-09', done: 0 }] }); eq([r.did.d.id, g.lists[1].items.length], [id, 2], '重送不會變兩件');
g.post({ k, ops: [{ id: 'a', g: 'G1-a_b', list: 'L0', done: 0 }] }); eq([g.by('事0').status, g.by('事0').completed], ['needsAction', undefined], '復原');
r = g.post({ k, ops: [{ id: 'e', g: '', list: '不存在', t: 'x', due: '', done: 1 }] }); eq([r.did.e.list, g.by('x').status], ['L0', 'completed'], '清單不見就放第一個，記了就做完的也行');
g.breakIt('Service unavailable'); eq(g.post({ k }), { ok: false, error: 'Service unavailable' }, 'Google 出錯時整包不給，手機才不會誤刪'); g.breakIt('');
g.add('School Tasks', '打錯的'); g.add('School Tasks', '別人指派', '', { assignmentInfo: { surfaceType: 'DOCUMENT' } }); g.add('School Tasks', '大工作'); g.add('School Tasks', '子工作', '', { parent: g.by('大工作').id }); const gid = t => g.by(t).id, size = g.lists[0].items.length;
r = g.post({ k, ops: [{ id: 'p', g: gid('打錯的'), list: 'L0', del: 1 }, { id: 'q', g: gid('別人指派'), list: 'L0', del: 1 }, { id: 'r', g: gid('大工作'), list: 'L0', del: 1 }, { id: 's', g: 'nope', list: 'L0', del: 1 }, { id: 'd', list: 'L1', del: 1 }, { id: 'never', list: 'L1', del: 1 }] });
eq([r.v, g.by('打錯的'), g.lists[0].items.length, Object.keys(r.bad), r.lost, g.by('買米'), r.did.never], [2, undefined, size - 1, ['q', 'r'], { s: 1 }, undefined, {}], '只刪指定那件；指派的、有子工作的不刪');
g.ctx.newPassword(); eq(/Tasklists\.(?!list)|Tasks\.(clear|move)|delete\(/i.test(require('fs').readFileSync(__dirname + '/../google/Code.gs', 'utf8').replace(/deleteProperty|t\.deleted/g, '')), false, '不會動到整個清單');
console.log(`${n - bad}/${n} Google 窗口通過`); process.exit(bad ? 1 : 0);
