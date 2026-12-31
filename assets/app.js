// 說明書網站：算盤、組書、相容、占卜、日曆都在這一頁算，填的東西不送出。算法和文字跟 App 相同（tools/核對.mjs 對答案）。
'use strict';
const mod = (n, m) => ((n % m) + m) % m, $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

/* ── 曆法 ── */
const EPOCH = 2415021;                                                     // 1900-01-01 的儒略日
const jdn = (y, m, d) => Math.round(Date.UTC(y, m - 1, d) / 864e5) + 2440588;
const fromJdn = j => { const d = new Date((j - 2440588) * 864e5); return [d.getUTCFullYear(), d.getUTCMonth() + 1, d.getUTCDate()]; };
const parse = s => { const m = /^(\d{4})-(\d\d)-(\d\d)$/.exec(s || ''); if (!m) return null; const [y, a, d] = m.slice(1).map(Number), j = jdn(y, a, d); return y >= 1900 && y <= 2100 && fromJdn(j)[2] === d ? { y, m: a, d, j } : null; };
const iso = j => { const [y, m, d] = fromJdn(j); return `${y}-${String(m).padStart(2, '0')}-${String(d).padStart(2, '0')}`; };
let SKY = null, T = null;                                                  // 天文資料、這個語言的文字
function setSky(al, buf) {
  const v = new Uint16Array(buf), n = v[2], run = (a, b) => { let t = -1440; const o = []; for (let i = a; i < b; i++) o.push(t += v[i]); return o; };
  SKY = { terms: al.terms, months: al.months, moon0: v[0], sun0: v[1], moon: run(3, 3 + n), sun: run(3 + n, v.length) };
}
const last = (a, x, f = v => v) => { let lo = -1, hi = a.length - 1; while (lo < hi) { const m = (lo + hi + 1) >> 1; if (f(a[m]) <= x) lo = m; else hi = m - 1; } return lo; };
const termAt = (y, k) => (jdn(y, 1, 1) - EPOCH) * 1440 + SKY.terms[y - 1900][k];
function lunar(j) {
  const i = Math.max(0, last(SKY.months, j - EPOCH, m => m[0])), [s, m, leap] = SKY.months[i], [y, gm] = fromJdn(s + EPOCH);
  return { y: m >= 11 && gm <= 2 ? y - 1 : m <= 2 && gm >= 11 ? y + 1 : y, m, leap: !!leap, d: j - EPOCH - s + 1 };
}
function solarMonth(min) {                                                 // 東八區分鐘數
  const y = fromJdn(Math.floor(min / 1440) + EPOCH)[0]; let b = null;
  for (let yy = y - 1; yy <= y + 1; yy++) if (yy >= 1900 && yy <= 2100) for (let k = 0; k < 24; k += 2) { if (termAt(yy, k) > min) { yy = 9e3; break; } b = [yy, k]; }
  return b ? { y: b[1] >= 2 ? b[0] : b[0] - 1, b: (b[1] / 2 + 1) % 12 } : { y: 1899, b: 0 };
}
const gz = n => [mod(n, 10), mod(n, 12)], dayPillar = j => gz(j + 49);
const monthPillar = m => [mod((mod(m.y - 4, 10) % 5) * 2 + 2 + mod(m.b - 2, 12), 10), m.b];
const termOn = j => { const [y, m] = fromJdn(j); for (const k of [m * 2 - 2, m * 2 - 1]) if (Math.floor(termAt(y, k) / 1440) === j - EPOCH) return k; return -1; };
const officer = j => mod(dayPillar(j)[1] - solarMonth((j - EPOCH) * 1440 + 1439).b, 12);
const FIRST = [22, 24, 26, 1, 3, 5, 8, 11, 13, 15, 18, 20], lodgeOf = j => { const l = lunar(j); return (FIRST[l.m - 1] + l.d - 1) % 27; };
const EL = [2, 2, 3, 3, 4, 4, 0, 0, 1, 1], BEL = [1, 4, 2, 2, 4, 3, 3, 4, 0, 0, 4, 1];      // 金水木火土 0…4
const FEED = a => (a + 1) % 5, CHECK = [2, 3, 4, 0, 1];

/* ── 各張盤（只有日期，沒有出生時間）── */
const digits = n => [...String(n)].reduce((a, c) => a + +c, 0), M = [11, 22, 33];
const reduce = n => { const a = [n]; while (a.at(-1) > 9 && !M.includes(a.at(-1))) a.push(digits(a.at(-1))); return a; };
const wrap = n => mod(n - 1, 9) + 1;
const TRI = { 1: 2, 2: 0, 3: 1, 4: 6, 6: 7, 7: 3, 8: 4, 9: 5 }, PAL = [1, 8, 3, 4, 9, 2, 7, 6], HS = { 4: 0, 7: 1, 3: 2, 0: 3, 1: 4, 5: 5, 6: 6, 2: 7 };
const house = (y, female) => { const r = mod(y - 1, 9) + 1, k = female ? (r + 3) % 9 + 1 : (10 - r) % 9 + 1, t = k !== 5 ? k : female ? 8 : 2; return { t, stars: PAL.map(p => HS[TRI[t] ^ TRI[p]]) }; };
function charts(p) {
  const noon = Math.floor(new Date(p.y, p.m - 1, p.d, 12).getTime() / 6e4) + 25567 * 1440;   // 這台裝置的時區；UTC 分鐘
  const at = (list, first, x) => mod(first + last(list, x) + 1, 12), signs = (l, f) => [...new Set([at(l, f, noon - 720), at(l, f, noon + 719)])];
  const sm = solarMonth(noon + 480), yr = [p.y, ...reduce(digits(p.y))], mo = reduce(p.m), dd = reduce(p.d), tot = reduce(yr.at(-1) + mo.at(-1) + dd.at(-1)), n = p.j - 584283, h = mod(n + 348, 365);
  const star = wrap(11 - wrap(sm.y));
  return { p, life: tot.at(-1), steps: { yr, mo, dd, tot }, lodge: lodgeOf(p.j), star, mstar: wrap([8, 5, 2][mod(sm.y - 4, 12) % 3] - mod(sm.b - 2, 12)), year: sm.y,
    pillars: [gz(sm.y - 4), monthPillar(sm), dayPillar(p.j)], moon: signs(SKY.moon, SKY.moon0), sun: signs(SKY.sun, SKY.sun0), maya: [mod(n + 3, 13) + 1, mod(n + 19, 20), h % 20, Math.floor(h / 20)], lunar: lunar(p.j) };
}

/* ── 組書 ── */
const SIDES = { pace: ['go', 'wait'], people: ['out', 'in'], words: ['open', 'hold'] }, ORDER = [1, 2, 3, 4, 5, 6, 7, 8, 9, 11, 22, 33];
const CHART = { life: 'life', lodge: 'lodge', moon: 'natal', sun: 'natal', star: 'star', stem: 'pillars' };
const text = (k, key, f) => T.book[k]?.[key]?.text[f];
const variant = (k, key, seed) => { const t = T.book[k]?.[key]?.text; if (!t) return; const a = Object.keys(t).filter(x => x.length === 1).sort(); return a.length ? t[a[mod(seed, a.length)]] : undefined; };
function manual(p) {
  const c = charts(p), f = (kind, key) => ({ kind, key: String(key) });
  const life = f('life', c.life), lodge = f('lodge', c.lodge), star = f('star', c.star), stem = f('stem', c.pillars[2][0]), moon = c.moon.length === 1 ? f('moon', c.moon[0]) : null, sun = c.sun.length === 1 ? f('sun', c.sun[0]) : null;
  const voters = [life, lodge, moon, sun, star, stem].filter(Boolean), seed = ORDER.indexOf(c.life), tallies = {};
  for (const a in SIDES) {
    const o = voters.flatMap(v => { const x = T.book[v.kind][v.key]?.vote[a]; return x ? [{ f: v, side: x[0], say: x[1] }] : []; }), n = o.filter(x => x.side === SIDES[a][0]).length, m = o.length - n;
    tallies[a] = { axis: a, o, n, m, lean: Math.min(n, m) >= 2 || n === m ? 'split' : SIDES[a][n > m ? 0 : 1], major: n === m ? o[0].side : SIDES[a][n > m ? 0 : 1] };
  }
  const together = a => { const t = variant('axis', `${a}-${tallies[a].lean}`, seed); return t && { id: 'axis-' + a, lead: t[0], plain: t[1], tally: tallies[a] }; };
  const one = (v, k) => { const t = v && text(v.kind, v.key, k); return t?.length === 2 ? { id: `${v.kind}-${k}`, lead: t[0], plain: t[1], f: v } : null; }, gap = { missing: true };
  const ch = [[together('pace'), gap, one(lodge, 'about'), together('people')], [gap, one(life, 'use'), one(moon, 'soothe') || one(sun, 'use'), one(stem, 'use')], [one(life, 'trap'), one(star, 'care'), one(lodge, 'care'), together('words')]].map(x => x.filter(Boolean));
  const q = tallies.pace.lean, obi = (q === 'split' ? text('obiLife', c.life, 'a') : variant('obi', `${q}-${tallies.people.lean}`, seed))?.[0] || '';
  return { c, ch, tallies, obi, sum: [text('life', c.life, 'sum')?.[0], text('lodge', c.lodge, 'about')?.at(-1)].filter(Boolean) };
}
const BONDS = ['ming', 'rong', 'shuai', 'an', 'wei', 'cheng', 'huai', 'you', 'qin', 'ye', 'tai'], BP = [['ming', 'ming'], ['rong', 'qin'], ['shuai', 'you'], ['an', 'huai'], ['wei', 'cheng'], ['ye', 'tai']];
const bond = (me, o) => { const d = mod(o - me, 27); return d === 9 ? 'ye' : d === 18 ? 'tai' : BONDS[d % 9]; };
const near = (a, b) => { const d = mod(b - a, 27), k = Math.min(d, 27 - d); return d % 9 === 0 ? null : k <= 4 ? 'near' : k <= 8 ? 'mid' : 'far'; };
function warmth([s, p], [t, q]) {
  const o = []; if (Math.abs(s - t) === 5) o.push('stemJoin');
  if (p === q) { if (![4, 6, 9, 11].includes(p)) o.push('branchSame'); return o; }
  if ((p + q) % 12 === 1) o.push('branchJoin'); if (mod(p - q, 4) === 0) o.push('branchTrine'); return o;
}
function pairing(a, b, rel) {
  const x = a.c.lodge, y = b.c.lodge, mine = bond(x, y), theirs = bond(y, x), dist = near(x, y), pr = BP.find(z => z.includes(mine)), sh = dist === 'near' ? pr[0] : pr[1];
  const found = Object.keys(SIDES).map(k => { const p = a.tallies[k].major, q = b.tallies[k].major, e = T.book.clash[k].text, how = e[p === q ? 'same-' + p : 'differ']; return { id: k, title: e.title[0], mine: e[p][0], theirs: e[q][0], plain: how[0], say: how[1], differs: p !== q }; });
  const clashes = [...found.filter(z => z.differs), ...found.filter(z => !z.differs)].slice(0, 2), e = T.book.bond[sh].text;
  if (e.say?.length === 2) clashes.push({ id: 'bond', title: e.title?.[0] || '', mine: text('bond', mine, 'mine')?.[0] || '', theirs: text('bond', theirs, 'mine')?.[0] || '', plain: e.say[0], say: e.say[1] });
  const m = EL[a.c.pillars[2][0]], n = EL[b.c.pillars[2][0]], match = m === n ? 'same' : FEED(m) === n || FEED(n) === m ? 'feeds' : 'checks';
  const warm = [...warmth(a.c.pillars[2], b.c.pillars[2]), ...warmth(a.c.pillars[0], b.c.pillars[0])].map(k => text('pillar', k, 'good')?.[0]).find(Boolean);
  const p = a.tallies.pace.major, q = b.tallies.pace.major, w = a.tallies.words.major === b.tallies.words.major;
  return { mine, theirs, dist, clashes, good: [e.good?.[0], text('match', match, 'good')?.[0], warm].filter(Boolean), belt: text('belt', `${p === q ? p : 'differ'}-${w ? 'same' : 'differ'}`, 'a')?.[0] || '', closing: (rel && text('relation', rel, 'end')?.[0]) || '' };
}

/* ── 名稱與句子 ── */
const S = (k, ...a) => a.reduce((s, v, i) => s.split(`{${i}}`).join(v), T.s[k] ?? k), HAN = () => T.lang.startsWith('zh');
const NUM = ['零', '一', '兩', '三', '四', '五', '六', '七', '八', '九', '十'];
const nCharts = (n, side) => HAN() ? S('n_' + side, NUM[n]) : S((n === 1 ? 'n1_' : 'n_') + side, n);
function tallyLine(t) {
  const [a, b] = SIDES[t.axis], x = nCharts(t.n, a), y = nCharts(t.m, b);
  if (!t.n || !t.m) return S('stop', t.n ? x : y);
  return t.n >= t.m ? S('two', x, y) : S('two', y, x);
}
const pillarName = ([s, b]) => T.names.stem[s] + (HAN() ? '' : ' ') + T.names.branch[b];
function title({ kind, key }) {
  const n = T.names;
  return kind === 'life' ? key : kind === 'lodge' ? n.lodge[key][0] : kind === 'moon' ? `${n.body.mo} ${n.sign[key]}` : kind === 'sun' ? `${n.body.su} ${n.sign[key]}` : kind === 'star' ? n.star[key - 1][0] : `${n.stem[key]} ${n.element[EL[key]]}`;
}
function detail({ kind, key }) {
  const n = T.names;
  return kind === 'life' ? n.life[key][2] : kind === 'lodge' ? n.lodge[key][2] : kind === 'moon' ? n.moonText[key] : kind === 'sun' ? n.sunText[key] : kind === 'star' ? n.star[key - 1][1] : Object.entries(T.book.stem[key].vote).sort((a, b) => a[0] < b[0] ? -1 : 1).map(x => x[1][1]).join(HAN() ? '；' : '; ');
}
const lunarText = l => HAN() ? `農曆${l.leap ? '閏' : ''}${l.m === 1 ? '正' : l.m <= 10 ? '一二三四五六七八九十'[l.m - 1] : '十' + '一二'[l.m - 11]}月${lunarDay(l.d)}` : `Lunar ${l.leap ? 'leap ' : ''}month ${l.m}, day ${l.d}`;
const lunarDay = n => HAN() ? (n <= 10 ? '初' : n < 20 ? '十' : n === 20 ? '二' : n < 30 ? '廿' : '三') + '一二三四五六七八九十'[(n - 1) % 10] : String(n);

/* ── 印出來的樣子 ── */
function passage(b) {
  if (b.missing) return `<div class="psg gap"><p class="lead">${esc(S('gap_t'))}</p><p>${esc(S('gap_p'))}</p></div>`;
  const src = b.tally ? tallyLine(b.tally) : `${S('c_' + CHART[b.f.kind])} ${title(b.f)}`;
  const say = o => `<li><b>${esc(S('c_' + CHART[o.f.kind]))} ${esc(title(o.f))}</b>${esc(o.say)}${HAN() ? '。' : '.'}</li>`;
  const body = b.tally ? SIDES[b.tally.axis].map(s => { const o = b.tally.o.filter(x => x.side === s); return o.length ? `<div><p class="hd">${esc(S('h_' + s))}</p><ul>${o.map(say).join('')}</ul></div>` : ''; }).join('') : `<div><p>${esc(detail(b.f))}</p><p class="only">${esc(S('only'))}</p></div>`;
  return `<div class="psg"><p class="lead">${esc(b.lead)}</p><p>${esc(b.plain)}</p><details><summary><span>${esc(src)}</span><em>${esc(S('source'))}</em></summary><div class="src">${body}</div></details></div>`;
}
const chapterHTML = (m, i) => m.ch[i].map(passage).join('');
function specHTML(m) {
  const c = m.c, n = T.names, none = S('need_time'), row = (k, v, more) => `<div><dt>${esc(S('c_' + k))}</dt><dd><b>${esc(v)}</b>${more ? `<span>${esc(more)}</span>` : ''}</dd></div>`, sg = a => a.map(i => n.sign[i]).join(S('or'));
  return `<dl class="spec">${row('pillars', c.pillars.map(pillarName).join(HAN() ? '　' : ' · '), S('sp_pillars'))}${row('natal', `${n.body.su} ${sg(c.sun)}${HAN() ? '　' : ' · '}${n.body.mo} ${sg(c.moon)}`, S('sp_natal'))}${row('life', c.life, n.life[c.life][0])}${row('star', n.star[c.star - 1][0], S('sp_star', n.star[c.mstar - 1][0]))}${row('lodge', n.lodge[c.lodge][0], lunarText(c.lunar))}${row('maya', `${c.maya[0]} ${n.maya[c.maya[1]][0]}`, n.maya[c.maya[1]][1])}${row('house', [1, 0].map(f => `${S(f ? 'female' : 'male')} ${n.house[house(c.year, f).t][0]}`).join(HAN() ? '　' : ' · '), S('sp_house'))}${row('energy', none, S('sp_energy'))}${row('bone', none, S('sp_bone'))}</dl>`;
}
const bookTitle = name => name ? S('book_of', name) : S('book_you');
function manualText(m) {
  const out = [S('ai_intro')];
  m.ch.forEach((ch, i) => { out.push(`【${S('ch' + (i + 1))}】`); ch.forEach(b => { if (!b.missing) out.push(`◆ ${b.plain}\n` + (b.tally ? b.tally.o.map(o => `- ${S('c_' + CHART[o.f.kind])} ${title(o.f)}${HAN() ? '：' : ': '}${o.say}`).join('\n') : `- ${S('c_' + CHART[b.f.kind])} ${title(b.f)}`)); }); });
  return [...out, S('ai_ask')].join('\n\n');
}
function matchHTML(r, a, b) {
  const q = (n, s) => `<div><p class="who">${esc(n)}</p><p>${esc(s)}</p></div>`;
  return `<p class="belt">${esc(r.belt)}</p><h3>${esc(S('clash_h'))}</h3>${r.clashes.map((c, i) => `<div class="clash"><h4><span>${i + 1}</span>${esc(c.title)}</h4><div class="vs">${q(a, c.mine)}${q(b, c.theirs)}</div><p>${esc(c.plain)}</p><p class="say"><em>${esc(S('try_say'))}</em>${esc(c.say)}</p></div>`).join('')}<h3>${esc(S('good_h'))}</h3><ul class="good">${r.good.map(g => `<li>${esc(g)}</li>`).join('')}</ul>${r.closing ? `<p class="closing">${esc(r.closing)}</p>` : ''}<p class="note">${esc(S('lack', T.names.bond[r.mine][0], T.names.bond[r.theirs][0]))}</p>`;
}
function dayHTML(j, me) {
  const k = officer(j), e = T.book.day[k].text, t = termOn(j), l = lunar(j), d = new Date((j - 2440588) * 864e5), f = o => new Intl.DateTimeFormat(T.lang, { timeZone: 'UTC', calendar: 'gregory', ...o }).format(d);
  const mine = me == null ? '' : variant('today', bond(me, lodgeOf(j)), 0)?.[0];
  return `<div class="dt"><b>${fromJdn(j)[2]}</b><p>${esc(f({ year: 'numeric', month: 'long', weekday: 'long' }))}<br>${esc(lunarText(l))}${HAN() ? '，' : ' · '}${esc(S('day_p', pillarName(dayPillar(j))))}${t >= 0 ? `<br><strong>${esc(T.names.term[t])}</strong>` : ''}</p></div><p class="lead">${esc(e.plain[0])}</p><dl class="do"><div><dt>${esc(S('good'))}</dt><dd>${esc(e.good[0])}</dd></div><div><dt>${esc(S('avoid'))}</dt><dd>${esc(e.avoid[0])}</dd></div></dl>${mine ? `<p class="mine"><em>${esc(S('for_you'))}</em>${esc(mine)}</p>` : ''}`;
}

/* ── 占卜 ── */
const rnd = n => { const m = Math.floor(2 ** 32 / n) * n, u = new Uint32Array(1); do crypto.getRandomValues(u); while (u[0] >= m); return u[0] % n; }, flip = () => rnd(2) === 1;
const deal = (n, total) => { const a = [...Array(total).keys()], o = []; while (o.length < n) o.push([a.splice(rnd(a.length), 1)[0], flip()]); return o; };
const TRIG = ['111', '110', '101', '100', '011', '010', '001', '000'], TEL = [0, 0, 3, 2, 2, 1, 4, 4];
const triNo = s => TRIG.indexOf(s), turn = (k, set) => [...k].map((c, i) => set.includes(i) ? (c === '1' ? '0' : '1') : c).join('');
const relation = (a, b) => a === b ? 0 : FEED(b) === a ? 1 : FEED(a) === b ? 2 : CHECK[a] === b ? 3 : 4;
const plum = (up, lo, mv) => { const k = TRIG[mod(lo - 1, 8)] + TRIG[mod(up - 1, 8)], m = mod(mv - 1, 6), c = turn(k, [m]), lower = m < 3, el = (s, low) => TEL[triNo(low ? s.slice(0, 3) : s.slice(3))]; const body = el(k, !lower), use = el(k, lower), later = el(c, lower); return { k, c, m, body, use, now: relation(body, use), next: relation(body, later) }; };
const hexSVG = (k, mv = []) => `<svg viewBox="0 0 60 64" role="img" aria-hidden="true">${[...k].map((c, i) => { const y = 54 - i * 10, f = mv.includes(i) ? ' class="mv"' : ''; return c === '1' ? `<rect${f} x="4" y="${y}" width="52" height="6"/>` : `<rect${f} x="4" y="${y}" width="22" height="6"/><rect${f} x="34" y="${y}" width="22" height="6"/>`; }).join('')}</svg>`;
const ROUND = ['gebo', 'hagalaz', 'naudiz', 'isaz', 'jera', 'eihwaz', 'sowilo', 'ingwaz', 'dagaz'];                    // 倒過來也一樣的字
const runeSVG = (s, rev) => `<span class="stone${rev ? ' rev' : ''}"><svg viewBox="-1 -1 6 10" aria-hidden="true">${s.split(' ').map(l => `<polyline points="${l.replace(/-/g, ' ')}"/>`).join('')}</svg></span>`;
const advice = (a, src = '') => `<p class="lead">${esc(a.j)}</p><p>${esc(a.p)}</p>${src}<p class="todo"><em>${esc(S('todo'))}</em>${esc(a.d)}</p>`;

/* ── 頁面 ── */
if (typeof document !== 'undefined' && document.getElementById('data')) {
  const D = JSON.parse($('#data').textContent), still = matchMedia('(prefers-reduced-motion:reduce)').matches, get = async (u, k = 'json') => (await fetch(u))[k]();
  let ready; const load = () => ready ??= Promise.all([get(D.u.text), get(D.u.almanac), get(D.u.moon, 'arrayBuffer')]).then(([t, a, m]) => { T = t; setSky(a, m); });
  const mem = { get: k => { try { return JSON.parse(sessionStorage.getItem('nm-' + k)); } catch { return null; } }, set: (k, v) => { try { sessionStorage.setItem('nm-' + k, JSON.stringify(v)); } catch { } } };   // 同一個分頁裡換頁時記得，關掉就沒了
  const wait = ms => new Promise(r => setTimeout(r, still ? 0 : ms)), chips = (box, fn) => box && box.addEventListener('click', e => { const b = e.target.closest('button'); if (!b) return; $$('button', box).forEach(x => x.setAttribute('aria-pressed', x === b)); fn(b.dataset.v); });
  const show = el => { if (innerWidth < 900) el.scrollIntoView({ behavior: still ? 'auto' : 'smooth', block: 'start' }); };
  const print = el => { if (!still) { el.classList.remove('printing'); void el.offsetWidth; el.classList.add('printing'); } };
  const phrases = t => t.split(/(?<=[，、])/).map(x => { const i = document.createElement('i'); i.textContent = x; return i; });
  const bad = f => { const i = $$('input[type=date]', f).find(x => !parse(x.value)); if (i) { i.focus(); i.reportValidity?.(); } return !!i; };
  document.addEventListener('focusin', e => { if (e.target.matches('input')) load(); }, { once: true });

  /* 首頁：封面、書、今天 */
  if ($('#try')) {
    let book = null;
    const cover = name => { $$('#bt span').forEach(s => { s.textContent = s.dataset.l.replace('{n}', name); }); $('#bt').setAttribute('aria-label', D.plain.replace('{n}', name)); $('#bt').classList.toggle('long', [...name].length > 5); };
    const tab = i => { $$('#tabs button').forEach((b, k) => b.setAttribute('aria-selected', k === i)); $$('.sheet').forEach((s, k) => { s.hidden = k !== i; }); };
    $('#tabs').addEventListener('click', e => { const b = e.target.closest('button'); if (b) tab(+b.dataset.v); });
    $$('[data-next]').forEach(b => b.addEventListener('click', () => { tab(+b.dataset.next); $('#book-in').scrollIntoView({ behavior: still ? 'auto' : 'smooth' }); }));
    const press = async (who, go) => {
      await load(); const p = parse(who.d); if (!p) return; book = manual(p); const name = who.n || '';
      cover(name || D.ph); $('#obi').replaceChildren(...phrases(book.obi)); $('#num').textContent = tallyLine(book.tallies.pace);
      $('#who').textContent = bookTitle(name); $('#sum').innerHTML = book.sum.map(x => `<span>${esc(x)}</span>`).join(' ');
      [0, 1, 2].forEach(i => { $('#c' + i).innerHTML = chapterHTML(book, i); }); $('#c3').innerHTML = specHTML(book); tab(0);
      if (go) { $('#book-in').scrollIntoView({ behavior: still ? 'auto' : 'smooth' }); print($('#c0')); }
    };
    $('#try').addEventListener('submit', async e => { e.preventDefault(); if (bad(e.target)) return; const who = { n: $('#n').value.trim(), d: $('#d').value }; mem.set('me', who); const b = $('#try button'); b.disabled = true; try { await press(who, true); } finally { b.disabled = false; } });
    $('#covers').addEventListener('click', e => { const b = e.target.closest('button'); if (!b) return; $('#book img').src = b.dataset.src; $('#book img').alt = $('img', b).alt; $$('#covers button').forEach(x => x.setAttribute('aria-pressed', x === b)); });
    $('#copy').addEventListener('click', async e => { const b = e.currentTarget, old = b.textContent; const text = load().then(() => manualText(book ??= manual(parse(D.sample))));
      // Safari 要在點按當下就呼叫寫入，所以把還沒算完的內容直接交給它；寫不進去時把文字攤開讓人自己複製
      try { await navigator.clipboard.write([new ClipboardItem({ 'text/plain': text.then(t => new Blob([t], { type: 'text/plain' })) })]); b.textContent = S('copied'); setTimeout(() => { b.textContent = old; }, 1800); }
      catch { let a = $('#copy-text'); if (!a) { a = document.createElement('textarea'); a.id = 'copy-text'; a.readOnly = true; a.setAttribute('aria-label', old); b.after(a); } a.value = await text; a.focus(); a.select(); } });
    const me = mem.get('me'); if (me?.d) { $('#n').value = me.n || ''; $('#d').value = me.d; press(me); }
  }
  const now = $('#today'); if (now) new IntersectionObserver(async (x, o) => { if (!x[0].isIntersecting) return; o.disconnect(); await load(); const d = new Date(), me = parse(mem.get('me')?.d); now.innerHTML = dayHTML(jdn(d.getFullYear(), d.getMonth() + 1, d.getDate()), me && lodgeOf(me.j)); }, { rootMargin: '400px' }).observe(now);

  /* 九張盤 */
  if ($('#mine')) {
    let sex = 'f'; const seat = async () => { const p = parse($('#d').value); if (!p) return; await load(); const c = charts(p), h = house(c.year, sex === 'f'); $$('#rose [data-i]').forEach(el => { const s = h.stars[+el.dataset.i], k = ['vigor', 'harmony', 'healer', 'calm', 'nuisance', 'tangle', 'ghosts', 'severed'][s], t = T.book.place[k].text; el.classList.toggle('ok', s < 4); el.querySelector('p').innerHTML = `<b>${esc(T.names.houseStar[s])}</b>${esc((t.good || t.other)[1])}`; }); $('#kua').textContent = `${T.names.house[h.t][0]} · ${T.names.houseGroup[[1, 3, 4, 9].includes(h.t) ? 0 : 1]}`; };
    const draw = async go => {
      const p = parse($('#d').value); if (!p) return; await load(); const c = charts(p), n = T.names, put = (k, v, more) => { $('#r-' + k).innerHTML = `<b>${esc(v)}</b>${more ? `<span>${esc(more)}</span>` : ''}`; }, sg = a => a.map(i => n.sign[i]).join(S('or')), st = c.steps, sum = a => a.join(' → ');
      put('pillars', c.pillars.map(pillarName).join(HAN() ? '　' : ' · '), detail({ kind: 'stem', key: c.pillars[2][0] })); put('natal', `${n.body.su} ${sg(c.sun)} · ${n.body.mo} ${sg(c.moon)}`, `${n.sunText[c.sun[0]]} ${n.moonText[c.moon[0]]}`);
      put('life', `${c.life} ${n.life[c.life][0]}`, `${sum(st.yr)}, ${sum(st.mo)}, ${sum(st.dd)} = ${sum(st.tot)}`); put('star', n.star[c.star - 1][0], n.star[c.star - 1][1]); put('lodge', `${n.lodge[c.lodge][0]} · ${lunarText(c.lunar)}`, n.lodge[c.lodge][2]);
      put('maya', `${c.maya[0]} ${n.maya[c.maya[1]][0]} · ${c.maya[2]} ${n.haab[c.maya[3]]}`, n.maya[c.maya[1]][2]);
      $$('[data-kind]').forEach(li => li.classList.toggle('me', li.dataset.key === { life: String(c.life), star: String(c.star), lodge: String(c.lodge), maya: String(c.maya[1]), stem: String(c.pillars[2][0]), sign: String(c.sun[0]) }[li.dataset.kind])); seat(); if (go) show($('#pillars'));
    };
    $('#mine').addEventListener('submit', e => { e.preventDefault(); if (bad(e.target)) return; mem.set('me', { ...mem.get('me'), d: $('#d').value }); draw(true); });
    chips($('#sex'), v => { sex = v; seat(); }); const me = mem.get('me'); if (me?.d) { $('#d').value = me.d; draw(); }
  }

  /* 兩個人 */
  if ($('#pair')) {
    let rel = null; const go = async first => { const p = parse($('#d1').value), q = parse($('#d2').value); if (!p || !q) return; await load(); const a = $('#n1').value.trim() || D.ph1, b = $('#n2').value.trim() || D.ph2; $('#names').textContent = S('pair_t', a, b); $('#match').innerHTML = matchHTML(pairing(manual(p), manual(q), rel), a, b); if (!first) { show($('#names')); print($('#match')); } };
    chips($('#rel'), v => { rel = v; go(true); });
    $('#pair').addEventListener('submit', e => { e.preventDefault(); if (bad(e.target)) return; go(); });
    const me = mem.get('me'); if (me?.d) { $('#n1').value = me.n || ''; $('#d1').value = me.d; if (me.d) go(true); }
  }

  /* 日曆 */
  if ($('#grid')) (async () => {
    await load(); const d = new Date(), today = jdn(d.getFullYear(), d.getMonth() + 1, d.getDate()), me = parse(mem.get('me')?.d), mine = me && lodgeOf(me.j); let [y, m] = fromJdn(today), pick = today;
    const f = (o, j) => new Intl.DateTimeFormat(T.lang, { timeZone: 'UTC', calendar: 'gregory', ...o }).format(new Date((j - 2440588) * 864e5));
    $('#wd').innerHTML = [...Array(7).keys()].map(i => `<span>${esc(f({ weekday: HAN() ? 'narrow' : 'short' }, 2461045 + i))}</span>`).join('');
    const draw = () => {
      const a = jdn(y, m, 1), n = (m === 12 ? jdn(y + 1, 1, 1) : jdn(y, m + 1, 1)) - a; $('#mon').textContent = f({ year: 'numeric', month: 'long' }, a);
      $('#grid').innerHTML = '<i></i>'.repeat((a + 1) % 7) + [...Array(n).keys()].map(i => { const j = a + i, l = lunar(j), t = termOn(j), s = t >= 0 ? T.names.term[t] : l.d === 1 ? (HAN() ? lunarText(l).slice(2, -2) : `${l.m}/1`) : lunarDay(l.d); return `<button data-j="${j}" aria-pressed="${j === pick}"${j === today ? ' class="now" aria-current="date"' : ''}><b>${i + 1}</b><small${t >= 0 ? ' class="t"' : ''}>${esc(s)}</small></button>`; }).join('');
      $('#day').innerHTML = dayHTML(pick, mine);
    };
    const step = k => { m += k; if (m < 1) { m = 12; y--; } if (m > 12) { m = 1; y++; } if (y < 1900) [y, m] = [1900, 1]; if (y > 2100) [y, m] = [2100, 12]; pick = jdn(y, m, 1); const t = fromJdn(today); if (t[0] === y && t[1] === m) pick = today; draw(); };
    $('#prev').onclick = () => step(-1); $('#nextm').onclick = () => step(1); $('#back').onclick = () => { [y, m] = fromJdn(today); pick = today; draw(); };
    $('#grid').addEventListener('click', e => { const b = e.target.closest('button'); if (!b) return; pick = +b.dataset.j; draw(); $(`#grid [data-j="${pick}"]`).focus({ preventScroll: true }); if (innerWidth < 900) show($('#day')); }); draw();
  })();

  /* 六種占卜 */
  if ($('#tools')) {
    const W = $('#tools'), box = t => $('#t-' + t), files = {}, file = k => files[k] ??= get(D.u[k]), say = (t, h) => { const r = $('.out', box(t)); r.innerHTML = h; print(r); }, count = { tarot: 1, runes: 1 }, spots = () => [S('now'), S('stuck'), S('way')];
    const open = t => { $$('#tools > section').forEach(s => { s.hidden = s.id !== 't-' + t; }); $$('#pick a').forEach(a => a.setAttribute('aria-current', a.hash === '#' + t)); };
    const route = () => { const t = location.hash.slice(1); open(box(t) ? t : 'tarot'); }; addEventListener('hashchange', route); route();
    $('#pick').addEventListener('click', e => { const a = e.target.closest('a'); if (!a) return; e.preventDefault(); history.replaceState(null, '', a.hash); route(); show(W); });
    const act = (id, fn) => { const b = $('#' + id); b?.addEventListener('click', async () => { if (b.disabled) return; b.disabled = true; try { await load(); await fn(b); } finally { b.disabled = false; } }); };
    // 塔羅：從牌列裡挑
    let hand = [], drawn = []; const fan = $('#fan');
    const shuffle = () => { hand = deal(13, 78); drawn = []; $('.out', box('tarot')).innerHTML = ''; fan.innerHTML = hand.map((_, i) => `<button data-i="${i}" style="--i:${i}" aria-label="${esc(D.card.replace('{n}', i + 1))}"><img src="${D.u.back}" width="320" height="550" alt=""></button>`).join(''); };
    shuffle(); chips($('#n-tarot'), v => { count.tarot = +v; shuffle(); }); $('#reshuffle').onclick = shuffle;
    fan.addEventListener('click', async e => {
      const b = e.target.closest('button'); if (!b || b.disabled || drawn.length >= count.tarot) return; b.disabled = true; b.classList.add('out-card'); drawn.push(hand[+b.dataset.i]); await load(); const { cards, theme } = await file('tarot'); if (drawn.length < count.tarot) return;
      const suit = k => ['wands', 'cups', 'swords', 'pentacles'].findIndex(s => k.endsWith(s)) + 1, n = {}; drawn.forEach(([i]) => { const s = suit(cards[i][0]); n[s] = (n[s] || 0) + 1; });
      const many = Object.keys(n).find(k => n[k] > 1), th = theme[many ?? 5];
      say('tarot', `<div class="cards n${drawn.length}">${drawn.map(([i, rev], k) => { const [key, c] = cards[i], a = rev ? c.rev : c.up; return `<article>${drawn.length > 1 ? `<p class="no">${esc(spots()[k])}</p>` : ''}<img class="${rev ? 'rev' : ''}" src="${D.u.cards}${key}.webp" width="360" height="618" alt="${esc(c.n)}"><h3>${esc(c.n)}<small>${esc(S(rev ? 'rev' : 'up'))}</small></h3>${advice(a, `<p class="q">${esc(S('ask', c.q))}</p>`)}</article>`; }).join('')}</div>${drawn.length > 1 ? `<div class="all"><p class="lead">${esc(th[0])}</p><p>${esc(th[1])}</p></div>` : ''}`); show($('.out', box('tarot')));
    });
    // 盧恩
    chips($('#n-runes'), v => { count.runes = +v; $('.out', box('runes')).innerHTML = ''; });
    act('draw-rune', async () => { const { runes } = await file('runes'), img = $('.prop', box('runes')); img.classList.add('shake'); await wait(700); img.classList.remove('shake');
      say('runes', `<div class="cards n${count.runes}">${deal(count.runes, 24).map(([i, rev], k) => { const [, r, s] = runes[i], same = ROUND.includes(runes[i][0]); return `<article>${count.runes > 1 ? `<p class="no">${esc(spots()[k])}</p>` : ''}${runeSVG(s, rev)}<h3>${esc(r.n)}<small>${esc(S(rev ? same ? 'same' : 'rev' : 'up'))}</small></h3>${advice(rev ? r.rev : r.up, `<p class="q">${esc(S('lit', r.lit))}</p>`)}</article>`; }).join('')}</div>`); });
    // 擲筊
    let log = []; const toss = async pair => { const up = [flip(), flip()], J = $$('.jiao', pair); if (!still) { J.forEach(j => j.classList.add('air')); await wait(750); } J.forEach((j, i) => { j.classList.remove('air'); j.classList.toggle('round', up[i]); j.style.rotate = rnd(50) - 25 + 'deg'; }); return up[0] !== up[1] ? 'yes' : up[0] ? 'no' : 'laugh'; };
    act('toss', async () => { if (log.length === 3) log = []; const k = await toss($('#blocks')); log.push(k); say('blocks', `<h3>${esc(S('b_' + k))}</h3>${advice({ j: S('j_' + k), p: S('p_' + k), d: S('d_' + k) })}${log.length > 1 ? `<p class="log">${log.map(x => `<span>${esc(S('b_' + x))}</span>`).join('')}</p>` : ''}${log.length === 3 && log.every(x => x === 'yes') ? `<p>${esc(S('three'))}</p>` : ''}`); });
    // 靈籤
    act('draw-lot', async () => { const { lots, poems, grade } = await file('lots'), img = $('.prop', box('lots')); img.classList.add('shake'); await wait(900); img.classList.remove('shake'); const n = rnd(100) + 1, a = lots[n], p = poems[n];
      say('lots', `<div class="lot"><div class="slip" lang="zh-Hant"><b>${n}</b>${p.poem.map(x => `<span>${esc(x)}</span>`).join('')}</div><div><p class="no">${esc(S('lot_n', n))} · ${esc(grade[p.grade])}${HAN() ? ' · ' + esc(p.title) : ''}</p>${advice(a)}</div></div>`); });
    // 銅錢
    let lines = []; const LN = i => S('line' + i);
    const coins = all => { const f = [flip(), flip(), flip()]; lines.push(f.reduce((a, b) => a + (b ? 3 : 2), 0)); if (all && lines.length < 6) coins(true); };
    const casts = async () => { const { hex } = await file('hex'), done = lines.length === 6, k = lines.map(x => x % 2 ? '1' : '0').join(''), mv = lines.flatMap((x, i) => x === 6 || x === 9 ? [i] : []);
      $('#lines').innerHTML = [...Array(6).keys()].reverse().map(i => { const v = lines[i]; return `<li class="${v ? (v % 2 ? 'yang' : 'yin') + (v === 6 || v === 9 ? ' mv' : '') : ''}"><span>${esc(LN(i))}</span><i></i></li>`; }).join(''); $('#coin b').textContent = done ? D.again : D.cast.replace('{n}', lines.length + 1);
      $('#coin-all').hidden = done || !lines.length; if (!done) { $('.out', box('coins')).innerHTML = ''; return; } const a = hex[k], c = turn(k, mv), b = hex[c];
      say('coins', hexPair(hex, k, c, mv) + `${advice(a)}<h3>${esc(S('moving'))}</h3>${mv.length ? `<ul class="mvs">${mv.map(i => `<li><b>${esc(LN(i))}</b>${esc(a.lines[i])}</li>`).join('')}</ul><h3>${esc(S('next'))} · ${esc(b.f)}</h3><p>${esc(b.p)}</p>` : `<p>${esc(S('still'))}</p>`}`); };
    const hexPair = (hex, k, c, mv) => `<div class="hexes"><figure>${hexSVG(k, mv)}<figcaption>${esc(S('ben'))}<b>${esc(hex[k].f)}</b></figcaption></figure>${mv.length ? `<figure>${hexSVG(c)}<figcaption>${esc(S('bian'))}<b>${esc(hex[c].f)}</b></figcaption></figure>` : ''}</div>`;
    act('coin', async () => { if (lines.length === 6) lines = []; const img = $('.prop', box('coins')); img.classList.add('shake'); await wait(420); img.classList.remove('shake'); coins(); await casts(); }); act('coin-all', async () => { coins(true); await casts(); });
    // 梅花
    let mode = 'now'; chips($('#n-plum'), v => { mode = v; $('#nums').hidden = v === 'now'; });
    act('plum', async () => { const { hex, plum: P, later } = await file('hex'); let x; if (mode === 'now') { const d = new Date(), l = lunar(jdn(d.getFullYear(), d.getMonth() + 1, d.getDate()) + (d.getHours() >= 23 ? 1 : 0)), s = mod(l.y - 4, 12) + 1 + l.m + l.d, h = Math.floor((d.getHours() + 1) / 2) % 12 + 1; x = plum(s, s + h, s + h); } else { const [a, b] = ['#x', '#y'].map(q => Math.floor(+$(q).value)); if (!(a > 0 && b > 0)) { $(a > 0 ? '#y' : '#x').focus(); return; } x = plum(a, b, a + b); }
      const [j, p, d] = P[x.now], E = T.names.element, me = E[x.body], it = E[x.use], line = [[me], [it, me, it, me], [me, it, me, it], [me, it, me, it], [it, me, it, me]][x.now];
      say('plum', hexPair(hex, x.k, x.c, [x.m]) + advice({ j, p, d }, `<p class="q">${esc(S('r' + x.now, ...line))}</p>`) + `<h3>${esc(S('next'))}</h3><p>${esc(later[x.next])}</p>`); });
  }
}
