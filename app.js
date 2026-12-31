'use strict';
// Bot Arena: pick a trading rule, see how it did on real history. Everything runs in the browser.
const COINS = ['BTC', 'ETH', 'SOL', 'BNB', 'XRP', 'DOGE', 'ADA', 'AVAX'];
const PRESETS = {
  surfer: { buy: [{ k: 'above', d: 50 }, { k: 'high', d: 20 }], sell: { rule: { k: 'below', d: 20 } } },
  guard: { buy: [{ k: 'above', d: 100 }], sell: { rule: { k: 'below', d: 100 } } },
  rocket: { buy: [{ k: 'rise', p: 15, d: 7 }], sell: { sl: 12, days: 14 } },
  dipper: { buy: [{ k: 'drop', p: 10, d: 3 }], sell: { tp: 12, sl: 10, days: 20 } },
  rsi: { buy: [{ k: 'tired', v: 35 }], sell: { rule: { k: 'hot', v: 65 }, sl: 15 } },
  flea: { buy: [{ k: 'drop', p: 2, d: 1 }], sell: { tp: 2, sl: 2 } }
};
const UI = { tp: [1, 100, 12], sl: [1, 50, 10], days: [1, 120, 14] };   // slider ranges and starting values for the sell side
const ROBOT_URL = 'https://github.com/cortex-duo/trading-robot';
let lang = 'tr'; try { lang = localStorage.getItem('arena.lang') || ((navigator.language || 'tr').startsWith('tr') ? 'tr' : 'en'); } catch (e) {}
let T = TEXT[lang];
const data = {}, st = { robot: null, preset: 'surfer', res: null, busy: false, others: {}, fail: false };
const $ = s => document.querySelector(s), clone = o => JSON.parse(JSON.stringify(o));
const loc = () => lang === 'tr' ? 'tr-TR' : 'en-US';
const n0 = v => Math.round(v).toLocaleString(loc());
const pct = r => (r >= 0 ? '+' : '−') + (lang === 'tr' ? '%' : '') + Math.abs(r * 100).toLocaleString(loc(), { maximumFractionDigits: Math.abs(r) >= 1 ? 0 : 1 }) + (lang === 'tr' ? '' : '%');
const tone = v => v > 0 ? 'up' : v < 0 ? 'down' : '';
const day = h => new Date(h * 36e5).toLocaleDateString(loc(), { day: 'numeric', month: 'short', year: 'numeric' });
function toast(m) { const t = $('#toast'); t.textContent = m; t.className = 'show'; clearTimeout(toast.t); toast.t = setTimeout(() => t.className = '', 3000); }

/* ---------- prices ---------- */
async function load(coin) {
  if (data[coin]) return data[coin];
  const r = await fetch('prices/' + coin + '.csv?v=3'); if (!r.ok) throw new Error('prices');
  const d = Core.parse(await r.text()); data[coin] = d; return d;
}
/* ---------- the rule ---------- */
function setRobot(r, preset) { const c = Core.clean({ ...r, coin: r.coin || (st.robot && st.robot.coin) || 'BTC' }); if (!c) return false; st.robot = c; st.preset = preset || null; return true; }
function save() { try { localStorage.setItem('arena.rule', Core.enc(st.robot)); } catch (e) {} try { history.replaceState(null, '', '#' + Core.enc(st.robot)); } catch (e) {} }
const says = r => T.rule[r.k](r);
function sentence(r) { const s = r.sell, out = []; if (s.rule) out.push(says(s.rule)); if (s.tp != null) out.push(T.tpS(s.tp)); if (s.sl != null) out.push(T.slS(s.sl)); if (s.days != null) out.push(T.daysS(s.days)); return [r.buy.map(says).join(' ' + T.and + ' '), out]; }

/* ---------- working it out ---------- */
let timer;
function compute(now) {
  clearTimeout(timer); st.busy = true; const el = $('#out'); if (el) el.classList.add('stale');
  timer = setTimeout(async () => {
    const coin = st.robot.coin; let d;
    try { d = await load(coin); } catch (e) { st.fail = true; return drawOut(); }
    if (coin !== st.robot.coin) return;
    const t = Core.truth(d, st.robot, 0, 1); st.res = { t, d, coin }; st.busy = false; st.others = {}; drawOut(); save(); others(st.robot);
  }, now ? 0 : 140);
}
// The same rule on the other coins, one at a time so the page stays responsive.
async function others(robot) {
  for (const c of COINS) {
    if (c === robot.coin) continue; let d; try { d = await load(c); } catch (e) { continue; }
    if (robot !== st.robot) return;
    await new Promise(r => setTimeout(r, 0)); const res = Core.run(d, robot, 1, d.n), h = Core.hold(d, 1, d.n);
    st.others[c] = { r: res.ret, h: h.ret, n: res.trades.length }; const el = $('#others'); if (el) el.innerHTML = othersRows();
  }
}

/* ---------- drawing ---------- */
function slider(path, key, val, min, max, label, unit) { return `<label class="sl"><span>${label}</span><input type="range" min="${min}" max="${max}" step="1" value="${val}" data-path="${path}" data-key="${key}"><b>${unit === '%' && lang === 'tr' ? '%' + val : val + (unit === '%' ? '%' : '')}</b></label>`; }
function cond(r, path, removable) {
  const R = Core.RULES[r.k];
  return `<div class="cond"><div class="kinds">${Object.keys(Core.RULES).map(k => `<button class="kind ${k === r.k ? 'on' : ''}" data-kind="${k}" data-path="${path}">${T.kind[k]}</button>`).join('')}</div>
  <p class="says">${says(r)}</p>${['p', 'd', 'v'].filter(p => R[p]).map(p => slider(path, p, r[p], R[p][0], R[p][1], T.par[p], p === 'p' ? '%' : '')).join('')}${removable ? `<button class="link" data-remove="${path}">${T.remove}</button>` : ''}</div>`;
}
function controls() {
  const r = st.robot, s = r.sell, on = k => s[k] != null;
  const sw = (k, body) => `<div class="sw ${on(k) || (k === 'rule' && s.rule) ? 'on' : ''}"><button class="toggle" role="switch" aria-checked="${k === 'rule' ? !!s.rule : on(k)}" data-toggle="${k}"><i></i>${T[k === 'rule' ? 'srule' : k]}</button>${body}</div>`;
  return `<section class="card"><h2>${T.s1}</h2><div class="presets">${Object.keys(PRESETS).map(k => `<button class="preset ${st.preset === k ? 'on' : ''}" data-preset="${k}"><b>${T.presets[k][0]}</b><span>${T.presets[k][1]}</span></button>`).join('')}</div></section>
  <section class="card"><h2>${T.s3}</h2><div class="chips">${COINS.map(c => `<button class="chip ${c === r.coin ? 'on' : ''}" data-coin="${c}">${c}</button>`).join('')}</div></section>
  <!--split--><section class="card edit"><h2>${T.s2}</h2><h3 class="up">${T.buyWhen}</h3>${r.buy.map((x, i) => (i ? `<p class="andp">${T.and}</p>` : '') + cond(x, 'buy.' + i, r.buy.length > 1)).join('')}${r.buy.length < 3 ? `<button class="link add" data-add="1">${T.addCond}</button>` : ''}
  <h3 class="down">${T.sellWhen}</h3>
  ${sw('rule', s.rule ? cond(s.rule, 'sell.rule', false) : '')}
  ${sw('tp', on('tp') ? slider('sell', 'tp', Math.min(s.tp, UI.tp[1]), UI.tp[0], UI.tp[1], T.tpS(s.tp), '%') : '')}
  ${sw('sl', on('sl') ? slider('sell', 'sl', Math.min(s.sl, UI.sl[1]), UI.sl[0], UI.sl[1], T.slS(s.sl), '%') : '')}
  ${sw('days', on('days') ? slider('sell', 'days', Math.min(s.days, UI.days[1]), UI.days[0], UI.days[1], T.daysS(s.days), '') : '')}</section>`;
}
function chart(t, d) {
  const W = 900, H = 300, a = t.res.eq, b = t.hold.eq, n = a.length, N = 360, pick = e => Array.from({ length: N }, (_, i) => Math.max(e[Math.round(i * (n - 1) / (N - 1))], 1e-6));
  const A = pick(a), B = pick(b), all = A.concat(B).map(Math.log10), lo = Math.floor(Math.min(...all) * 2) / 2, hi = Math.ceil(Math.max(...all) * 2) / 2 || 0.5, y = v => H - (Math.log10(v) - lo) / (hi - lo || 1) * H;
  const line = e => e.map((v, i) => (i ? 'L' : 'M') + (i * W / (N - 1)).toFixed(1) + ' ' + y(v).toFixed(1)).join('');
  let grid = '', ylab = ''; for (let p = Math.ceil(lo); p <= Math.floor(hi); p++) { const yy = y(Math.pow(10, p)); grid += `<line x1="0" x2="${W}" y1="${yy.toFixed(1)}" y2="${yy.toFixed(1)}" class="${p === 0 ? 'base' : ''}"/>`; ylab += `<span style="top:${(yy / H * 100).toFixed(1)}%">${n0(100 * Math.pow(10, p))}</span>`; }
  let xlab = '', last = null; for (let i = 0; i < n; i += 6) { const yr = new Date(d.t[t.res.from + i] * 36e5).getUTCFullYear(); if (yr !== last) { if (last !== null) { const x = i / (n - 1) * 100; grid += `<line y1="0" y2="${H}" x1="${(x * W / 100).toFixed(1)}" x2="${(x * W / 100).toFixed(1)}"/>`; xlab += `<span style="left:${x.toFixed(2)}%">${yr}</span>`; } last = yr; } }
  return `<div class="chart"><div class="ylab">${ylab}</div><svg viewBox="0 0 ${W} ${H}" preserveAspectRatio="none" aria-hidden="true"><g class="grid">${grid}</g><path class="h" d="${line(B)}"/><path class="r" d="${line(A)}"/></svg><div class="xlab">${xlab}</div></div><div class="key"><i class="r"></i>${T.ruleL}<i class="h"></i>${T.holdL}</div>`;
}
function othersRows() { return COINS.filter(c => c !== st.robot.coin).map(c => { const o = st.others[c]; return `<tr><td>${c}</td>${o ? `<td class="${tone(o.r)}">${pct(o.r)}</td><td class="dim">${pct(o.h)}</td><td>${o.r > o.h && o.r > 0 ? '<i class="yes"></i>' : '<i class="no"></i>'}</td>` : `<td colspan="3" class="mut">${T.calc}</td>`}</tr>`; }).join(''); }
function drawOut() {
  const el = $('#out'); if (!el) return; el.classList.remove('stale');
  if (st.fail) { el.innerHTML = `<section class="card"><p class="verdict bad">${T.loadFail}</p></section>`; return; }
  if (!st.res) { el.innerHTML = `<section class="card"><p class="mut">${T.loading}</p></section>`; return; }
  const { t, d, coin } = st.res, res = t.res, c = t.checks, years = d.n / Core.DAY / 365.25, [buyS, sellS] = sentence(st.robot);
  const v = t.verdict === 'less' || t.verdict === 'lie' ? 'weak' : t.verdict, cls = { stands: 'good', weak: 'mid', luck: 'mid', few: 'mid', loses: 'bad', idle: 'bad' }[v];
  const inM = res.trades.reduce((a, x) => a + (x.o - x.i), 0) / (res.to - res.from), wins = res.trades.filter(x => x.r > 0).length, beat = t.monkeys.beat === null ? null : Math.round(t.monkeys.beat * 1000), yrs = t.years, good = yrs.filter(y => y.r > 0).length;
  const q = (k, text) => `<li class="${c[k] === null ? 'na' : c[k] ? 'pass' : 'fail'}"><i></i><div><b>${T.q[k]}</b><span>${c[k] === null ? T.a.none : text}</span></div></li>`;
  const tr = res.trades.slice(-12).reverse().map(x => `<tr><td>${day(d.t[x.i])}</td><td>${day(d.t[x.o])}</td><td>${T.reasons[x.why] || x.why}</td><td class="${tone(x.r)}">${pct(x.r)}</td></tr>`).join('');
  el.innerHTML = `<section class="card result">
  <p class="plain"><b class="up">${T.buyWhen.split(' ').pop() === 'AL' ? 'Alır:' : 'Buys:'}</b> ${buyS}. <b class="down">${lang === 'tr' ? 'Satar:' : 'Sells:'}</b> ${sellS.join(lang === 'tr' ? ' ya da ' : ' or ')}.</p>
  <p class="verdict ${cls}">${T.verdict[v]}</p>
  <p class="ifyou">${T.ifYou(coin, years.toFixed(1).replace('.', lang === 'tr' ? ',' : '.'))}</p>
  <div class="vs"><div><span>${T.ruleL}</span><b class="${tone(res.ret)}">${n0(100 * (1 + res.ret))} <em>USDT</em></b><small>${pct(res.ret)} · ${T.dd} ${pct(-res.dd)}</small></div><div><span>${T.holdL}</span><b class="dim">${n0(100 * (1 + t.hold.ret))} <em>USDT</em></b><small>${pct(t.hold.ret)} · ${T.dd} ${pct(-t.hold.dd)}</small></div></div>
  <h3>${T.chart}</h3>${chart(t, d)}
  <div class="stats"><div><span>${T.trades}</span><b>${res.trades.length}</b><small>${wins} ${T.wins}</small></div><div><span>${T.inMarket}</span><b>${lang === 'tr' ? '%' + Math.round(inM * 100) : Math.round(inM * 100) + '%'}</b></div><div><span>${T.perMonth}</span><b class="${tone(t.monthly)}">${pct(t.monthly)}</b></div><div><span>${T.noFee}</span><b class="${tone(t.free)}">${pct(t.free)}</b></div></div></section>
  <section class="card"><h2>${T.five}</h2><ul class="five">${q('luck', T.a.luck(beat))}${q('hold', T.a.hold(pct(res.ret), pct(t.hold.ret)))}${q('three', T.a.three(pct(t.rest)))}${q('nudge', T.a.nudge(Math.round(t.near.good * 60)))}${q('years', T.a.years(good, yrs.length))}</ul></section>
  <div class="two"><section class="card"><h2>${T.yearsT}</h2><div class="scroll"><table><thead><tr><th>${T.year}</th><th>${T.ruleL}</th><th>${T.holdL}</th></tr></thead><tbody>${yrs.map(y => `<tr><td>${y.y}</td><td class="${tone(y.r)}">${pct(y.r)}</td><td class="dim">${y.h == null ? '' : pct(y.h)}</td></tr>`).join('')}</tbody></table></div></section>
  <section class="card"><h2>${T.othersT}</h2><div class="scroll"><table><thead><tr><th>${T.coin}</th><th>${T.ruleL}</th><th>${T.holdL}</th><th></th></tr></thead><tbody id="others">${othersRows()}</tbody></table></div></section></div>
  ${tr ? `<section class="card"><h2>${T.lastT}</h2><div class="scroll"><table><thead><tr><th>${T.bought}</th><th>${T.sold}</th><th>${T.why}</th><th>${T.result}</th></tr></thead><tbody>${tr}</tbody></table></div></section>` : ''}
  <section class="card foot"><div class="btns"><button class="btn" data-share="1">${T.share}</button><a class="btn ghost" href="${ROBOT_URL}" target="_blank" rel="noopener">${T.robot} ↗</a></div><details><summary>${T.how}</summary><p>${T.howText}</p></details><p class="mut">${T.upTo(day(d.t[d.n - 1] + 4))} ${T.warn}</p></section>`;
}
function draw() {
  document.documentElement.lang = lang;
  $('#app').innerHTML = `<header><div class="in"><div class="title"><span class="brand">${T.brand}</span><h1>${T.h1}</h1><p>${T.lead}</p></div><button class="lang" data-lang="1">${lang === 'tr' ? 'EN' : 'TR'}</button></div></header><main><div id="pick"></div><div id="out"></div><div id="edit"></div></main>`;
  redoCtl();
  drawOut();
}
const redoCtl = () => { const [a, b] = controls().split('<!--split-->'); $('#pick').innerHTML = a; $('#edit').innerHTML = b; };

/* ---------- acting ---------- */
const at = path => path.split('.').reduce((o, k) => o[k], st.robot);
function change(fn) { const r = clone(st.robot); fn(r); if (!Core.clean(r)) return toast(T.needSell); st.robot = Core.clean(r); st.preset = null; redoCtl(); compute(); }
document.addEventListener('click', e => {
  const b = e.target.closest('button'); if (!b) return; const x = b.dataset;
  if (x.lang) { lang = lang === 'tr' ? 'en' : 'tr'; T = TEXT[lang]; try { localStorage.setItem('arena.lang', lang); } catch (z) {} return draw(); }
  if (x.preset) { setRobot({ ...clone(PRESETS[x.preset]), coin: st.robot.coin }, x.preset); redoCtl(); return compute(true); }
  if (x.coin) { st.robot.coin = x.coin; redoCtl(); return compute(true); }
  if (x.kind) return change(r => { const R = Core.RULES[x.kind], o = { k: x.kind }; for (const p of ['p', 'd', 'v']) if (R[p]) o[p] = R[p][2]; const parts = x.path.split('.'); if (parts[0] === 'buy') r.buy[+parts[1]] = o; else r.sell.rule = o; });
  if (x.add) return change(r => r.buy.push({ k: 'above', d: 50 }));
  if (x.remove) return change(r => r.buy.splice(+x.remove.split('.')[1], 1));
  if (x.toggle) return change(r => { const k = x.toggle; if (r.sell[k] != null) delete r.sell[k]; else r.sell[k] = k === 'rule' ? { k: 'below', d: 20 } : UI[k][2]; });
  if (x.share) { const url = location.origin + location.pathname + '#' + Core.enc(st.robot); (navigator.clipboard ? navigator.clipboard.writeText(url) : Promise.reject()).then(() => toast(T.copied), () => { prompt('', url); }); }
});
document.addEventListener('input', e => {
  const i = e.target; if (i.type !== 'range') return; const o = at(i.dataset.path), k = i.dataset.key; o[k] = +i.value; st.preset = null;
  const lab = i.parentElement, unit = k === 'p' || k === 'tp' || k === 'sl'; lab.querySelector('b').textContent = unit ? (lang === 'tr' ? '%' + i.value : i.value + '%') : i.value;
  if (i.dataset.path === 'sell') lab.querySelector('span').textContent = T[k + 'S'](+i.value); else { const p = i.closest('.cond').querySelector('.says'); if (p) p.textContent = says(o); }
  document.querySelectorAll('.preset.on').forEach(p => p.classList.remove('on')); compute();
});
window.addEventListener('hashchange', () => { const r = Core.dec(location.hash); if (r && Core.enc(r) !== Core.enc(st.robot)) { st.robot = r; st.preset = null; redoCtl(); compute(true); } });

/* ---------- start ---------- */
(function start() {
  let r = Core.dec(location.hash || ''), preset = null; if (!r) { try { r = Core.dec(localStorage.getItem('arena.rule') || ''); } catch (e) {} }
  if (r) { const same = Object.keys(PRESETS).find(k => { const p = Core.clean({ ...PRESETS[k], coin: r.coin }); return JSON.stringify([p.buy, p.sell]) === JSON.stringify([r.buy, r.sell]); }); preset = same || null; st.robot = r; st.preset = preset; } else setRobot({ ...clone(PRESETS.surfer), coin: 'BTC' }, 'surfer');
  draw(); compute(true);
})();
