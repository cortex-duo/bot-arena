{
const $ = s => document.querySelector(s), C = Core, esc = s => String(s).replace(/[&<>"']/g, c => '&#' + c.charCodeAt(0) + ';');
const COINS = ['BTC', 'ETH', 'SOL', 'BNB', 'XRP', 'DOGE', 'ADA', 'AVAX'], PAL = ['#ffd23f', '#ff5d73', '#3ddbb4', '#58b7ff', '#ff9f43', '#c58bff', '#9be564', '#ff8fd0'], KEY = 'botarena';
const START = [{ look: 11, buy: [{ k: 'drop', p: 10, d: 3 }], sell: { tp: 12, sl: 10, days: 20 } }, { look: 27, buy: [{ k: 'above', d: 50 }, { k: 'high', d: 20 }], sell: { rule: { k: 'below', d: 20 } } }, { look: 42, buy: [{ k: 'tired', v: 35 }], sell: { tp: 15, days: 30 } }, { look: 58, buy: [{ k: 'rise', p: 15, d: 7 }], sell: { sl: 12, days: 14 } }, { look: 73, buy: [{ k: 'drop', p: 3, d: 1 }], sell: { tp: 3, sl: 3, days: 2 } }, { look: 96, buy: [{ k: 'above', d: 100 }], sell: { rule: { k: 'below', d: 100 } } }];
const S = { lang: (navigator.language || 'en').startsWith('tr') ? 'tr' : 'en', bots: null, sealed: [], claim: 10, tab: 'race', edit: -1, kind: null, pick: 0, round: null, season: null, seed: (Date.now() % 1e9) | 0, live: null };
try { const j = JSON.parse(localStorage.getItem(KEY) || '{}'); if (TEXT[j.lang]) S.lang = j.lang; if (Array.isArray(j.bots)) S.bots = j.bots.map(C.clean).filter(Boolean).slice(0, 8); if (Array.isArray(j.sealed)) S.sealed = j.sealed.map(x => ({ bot: C.clean(x.bot), hour: +x.hour })).filter(x => x.bot && x.hour > 0).slice(0, 12); if (j.claim >= 0) S.claim = Math.min(200, +j.claim || 0); } catch (e) {}
const t = (k, ...a) => { let s = TEXT[S.lang][k] ?? k; a.forEach((v, i) => s = s.replace('{' + i + '}', v)); return s; };
if (!S.bots || !S.bots.length) S.bots = START.map((b, i) => C.clean({ ...b, coin: 'BTC', name: TEXT[S.lang].starters[i] }));
const save = () => { try { localStorage.setItem(KEY, JSON.stringify({ lang: S.lang, bots: S.bots, sealed: S.sealed, claim: S.claim })); } catch (e) {} };
const data = {}, raw = {};

/* ---------- words and numbers ---------- */
const num = (v, d = 0) => v.toLocaleString(S.lang, { maximumFractionDigits: d, minimumFractionDigits: 0 });
const pct = (r, sign = true) => { const v = r * 100, a = Math.abs(v), n = num(a, a >= 100 ? 0 : a >= 10 ? 1 : 2); return (sign ? v > 0.004 ? '+' : v < -0.004 ? '−' : '' : v < -0.004 ? '−' : '') + (S.lang === 'tr' ? '%' + n : n + '%'); };
const tone = r => r > 0.00004 ? 'good' : r < -0.00004 ? 'bad' : 'soft';
const date = h => new Date(h * 36e5).toLocaleDateString(S.lang, { day: 'numeric', month: 'short', year: 'numeric', timeZone: 'UTC' });
const ruleText = x => t('s_' + x.k).replace('{p}', num(x.p ?? 0)).replace('{d}', num(x.d ?? 0)).replace('{v}', num(x.v ?? 0));
const botText = b => { const s = b.sell, out = []; if (s.tp != null) out.push(t('s_tp', num(s.tp))); if (s.sl != null) out.push(t('s_sl', num(s.sl))); if (s.days != null) out.push(t('s_days', num(s.days))); if (s.rule) out.push(ruleText(s.rule)); return t('buy') + b.buy.map(ruleText).join(t('and')) + '. ' + t('sell') + out.join(t('or')) + '.'; };
let toastT; const toast = m => { const e = $('#toast'); e.textContent = m; e.hidden = false; clearTimeout(toastT); toastT = setTimeout(() => e.hidden = true, 3500); };

/* ---------- faces ---------- */
function face(k, col, size = 36, pos = '') {
  const D = '#1d1024'; let g;
  if (k === 'monkey') g = `<circle cx="7" cy="19" r="6" fill="#a97e55"/><circle cx="33" cy="19" r="6" fill="#a97e55"/><circle cx="20" cy="20" r="14" fill="#a97e55"/><ellipse cx="20" cy="24.5" rx="10" ry="8" fill="#ecd0aa"/><circle cx="15" cy="17" r="2.3" fill="${D}"/><circle cx="25" cy="17" r="2.3" fill="${D}"/><path d="M15 26.5q5 4 10 0" stroke="${D}" stroke-width="2" fill="none" stroke-linecap="round"/>`;
  else if (k === 'hold') g = `<rect x="6" y="9" width="28" height="25" rx="12" fill="#9d8fad"/><path d="M11 20q3 3 6 0M23 20q3 3 6 0" stroke="${D}" stroke-width="2.2" fill="none" stroke-linecap="round"/><path d="M17 28h6" stroke="${D}" stroke-width="2.2" stroke-linecap="round"/><path d="M30 3h6l-6 6h6" stroke="#fbf3ff" stroke-width="1.8" fill="none" stroke-linecap="round" stroke-linejoin="round"/>`;
  else { const a = k % 3, e = (k / 3 | 0) % 3, m = (k / 9 | 0) % 3, n = (k / 27 | 0) % 3;
    g = [`<path d="M20 10V5" stroke="${col}" stroke-width="2.4" stroke-linecap="round"/><circle cx="20" cy="4.5" r="2.4" fill="${col}"/>`, `<path d="M13 10l-3-6M27 10l3-6" stroke="${col}" stroke-width="2.4" stroke-linecap="round"/>`, `<rect x="14" y="5" width="12" height="5" rx="2" fill="${col}"/>`][n]
      + `<rect x="6" y="10" width="28" height="24" rx="${[4, 8, 12][a]}" fill="${col}"/>`
      + [`<circle cx="14.5" cy="20" r="3.6" fill="${D}"/><circle cx="25.5" cy="20" r="3.6" fill="${D}"/><circle cx="15.6" cy="18.9" r="1.2" fill="#fff"/><circle cx="26.6" cy="18.9" r="1.2" fill="#fff"/>`, `<rect x="10" y="16" width="20" height="7" rx="3.5" fill="${D}"/><circle cx="15.5" cy="19.5" r="1.6" fill="${col}"/><circle cx="24.5" cy="19.5" r="1.6" fill="${col}"/>`, `<rect x="11" y="16.5" width="6.5" height="6.5" rx="1.5" fill="${D}"/><rect x="22.5" y="16.5" width="6.5" height="6.5" rx="1.5" fill="${D}"/>`][e]
      + [`<path d="M15 28.5h10" stroke="${D}" stroke-width="2.4" stroke-linecap="round"/>`, `<rect x="13" y="26.5" width="14" height="4" rx="1.5" fill="${D}"/><path d="M17.7 26.5v4M22.3 26.5v4" stroke="${col}" stroke-width="1.3"/>`, `<path d="M15 27q5 3.6 10 0" stroke="${D}" stroke-width="2.4" fill="none" stroke-linecap="round"/>`][m]; }
  return `<svg ${pos} width="${size}" height="${size}" viewBox="0 0 40 40" aria-hidden="true">${g}</svg>`;
}
const who = k => k === 'monkey' ? { name: t('monkey'), col: '#c9a27a', f: 'monkey' } : k === 'hold' ? { name: t('sleeper'), col: '#9d8fad', f: 'hold' } : { name: S.bots[k].name, col: PAL[k % 8], f: S.bots[k].look };
const ICON = { race: '<path d="M5 21V4M5 4h13l-3 4 3 4H5"/>', shop: '<path d="M14.5 6.5a4 4 0 0 0 5 5L11 20a2.1 2.1 0 0 1-3-3z"/><path d="M4 4l4 4"/>', truth: '<circle cx="11" cy="11" r="6.5"/><path d="M16 16l4.5 4.5M8.5 11l2 2 3.5-4"/>', league: '<path d="M7 4h10v5a5 5 0 0 1-10 0zM7 6H4a3 3 0 0 0 3 4M17 6h3a3 3 0 0 1-3 4M12 14v4M8 20h8"/>' };
const icon = k => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${ICON[k]}</svg>`;

/* ---------- controls ---------- */
const stepper = (path, v, unit) => `<span class="step"><button data-step="-1" data-path="${path}" aria-label="−">−</button><input type="number" inputmode="decimal" id="f-${path.replace(/\./g, '-')}" data-path="${path}" value="${v}" aria-label="${unit}"><button data-step="1" data-path="${path}" aria-label="+">+</button><span>${unit}</span></span>`;
const ruleRow = (x, path, del) => { const R = C.RULES[x.k]; return `<div class="rule"><button class="kind" data-kind="${path}">${t('k_' + x.k)} ▾</button>${['p', 'd', 'v'].filter(p => R[p]).map(p => stepper(path + '.' + p, x[p], t('u_' + p))).join('')}${del ? `<button class="x" data-delrule="${path}" aria-label="${t('del')}">×</button>` : ''}${S.kind === path ? `<div class="chips" style="flex-basis:100%">${Object.keys(C.RULES).map(k => `<button data-setkind="${k}" data-path="${path}" aria-pressed="${k === x.k}">${t('k_' + k)}</button>`).join('')}</div>` : ''}</div>`; };
const coinChips = (cur, attr) => `<div class="chips">${COINS.map(c => `<button data-${attr}="${c}" aria-pressed="${c === cur}">${c}</button>`).join('')}</div>`;

/* ---------- screens ---------- */
const V = {
  race: () => { const R = S.round, done = R && R.done;
    return `<section class="b"><h1>${t('h_race')}</h1><p class="soft">${t('p_race')}</p><svg class="chart" id="race" role="img" aria-label="${t('race')}"></svg>
    <p class="small ${done ? '' : 'soft'}" id="what">${done ? t('was', R.coin, date(data[R.coin].t[R.from]), date(data[R.coin].t[R.to - 1])) : '&nbsp;'}</p>
    <div class="two"><button class="go" data-do="race">${R ? t('again') : t('start')}</button><button class="alt" data-do="season">${t('season')}</button></div></section>
    <section class="b" id="ranks">${done ? ranks() : lineup()}</section>${S.season ? seasonTable() : ''}<p class="small soft" style="margin-top:22px">${t('warn')}</p>`; },
  shop: () => `<section class="b"><h1>${t('h_shop')}</h1><p class="soft">${t('p_shop')}</p></section>
    <section class="b">${S.bots.map((b, i) => i === S.edit ? editor(b, i) : `<div class="card"><div class="row">${face(b.look, PAL[i % 8], 44)}<div class="grow"><b>${esc(b.name)}</b><div class="small soft">${esc(botText(b))}</div></div></div><div class="chips"><button data-edit="${i}">${t('edit')}</button><button data-totruth="${i}">${t('test')}</button><button data-seal="${i}">${t('seal')}</button><button data-share="${i}">${t('share')}</button></div></div>`).join('')}
    <button class="go" data-do="add">${t('add')}</button><form class="row" id="codeform"><input type="text" id="code" class="grow" aria-label="${t('paste')}" placeholder="${t('paste')}" autocomplete="off"><button class="alt" style="width:auto">${t('addcode')}</button></form></section>`,
  truth: () => `<section class="b"><h1>${t('h_truth')}</h1><p class="soft">${t('p_truth')}</p>
    <div class="chips">${S.bots.map((b, i) => `<button data-pick="${i}" aria-pressed="${i === S.pick}">${esc(b.name)}</button>`).join('')}</div>${coinChips(S.bots[S.pick].coin, 'tcoin')}
    <div class="row"><span class="grow">${t('claim')}</span>${stepper('claim', S.claim, t('u_p'))}</div></section><div id="verdict"></div>`,
  league: () => { const rows = S.sealed.map((x, i) => ({ x, i, j: judge(x) })), last = Math.max(...COINS.map(c => data[c].t[data[c].n - 1])) + 4;
    return `<section class="b"><h1>${t('h_league')}</h1><p class="soft">${t('p_league')}</p></section>
    <section class="b">${rows.length ? rows.map(({ x, i, j }) => `<div class="card"><div class="row">${face(x.bot.look, PAL[i % 8], 44)}<div class="grow"><b>${esc(x.bot.name)}</b> <span class="tag">${x.bot.coin}</span><div class="small soft">${date(x.hour)} · ${esc(botText(x.bot))}</div></div><button class="x" data-unseal="${i}" aria-label="${t('del')}">×</button></div>${j ? `<div class="facts"><div><b class="${tone(j.res.ret)}">${pct(j.res.ret)}</b><span class="small soft">${t('since')}</span></div><div><b>${num(j.days, 1)}</b><span class="small soft">${t('judged')}</span></div><div><b class="${tone(j.hold)}">${pct(j.hold)}</b><span class="small soft">${t('holdl')}</span></div></div><p class="small soft">${j.beat === null ? t('notrade') : t('monk_r', num(Math.round(j.beat * 1000)))}</p>` : `<p class="small soft">${t('waiting')}</p>`}</div>`).join('') : `<p class="soft">${t('none')}</p>`}
    <p class="small soft">${t('upto', new Date(last * 36e5).toLocaleString(S.lang, { day: 'numeric', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit', timeZone: 'UTC' }))} ${S.live === false ? t('offline') : t('live')}</p><p class="small soft">${t('src')}</p>
    <div class="chips">${Object.keys(TEXT).map(k => `<button data-lang="${k}" aria-pressed="${k === S.lang}">${TEXT[k].name}</button>`).join('')}</div></section>`; }
};
function editor(b, i) { const s = b.sell, sw = (k, def, unit) => `<div class="rule"><button class="sw" data-toggle="${k}" data-def="${def}" aria-pressed="${s[k] != null}" aria-label="${t(k)}"></button><span class="grow">${t(k)}</span>${s[k] != null ? stepper('sell.' + k, s[k], unit) : ''}</div>`;
  return `<div class="card" id="editor"><div class="row">${face(b.look, PAL[i % 8], 52)}<input type="text" id="f-name" class="grow" maxlength="18" value="${esc(b.name)}" aria-label="${t('nm')}"><button class="alt" style="width:auto" data-do="look">${t('look')}</button></div>
    <p class="small soft">${esc(botText(b))}</p><b>${t('buyh')}</b>${b.buy.map((x, k) => ruleRow(x, 'buy.' + k, b.buy.length > 1)).join('')}${b.buy.length < 3 ? `<button class="alt" data-do="addrule">${t('addrule')}</button>` : ''}
    <b style="margin-top:8px">${t('sellh')}</b>${sw('tp', 10, t('u_p'))}${sw('sl', 8, t('u_p'))}${sw('days', 14, t('u_d'))}<div class="rule"><button class="sw" data-toggle="rule" aria-pressed="${!!s.rule}" aria-label="${t('srule')}"></button><span class="grow">${t('srule')}</span></div>${s.rule ? ruleRow(s.rule, 'sell.rule', false) : ''}
    <b style="margin-top:8px">${t('home')}</b>${coinChips(b.coin, 'bcoin')}<div class="two"><button class="go" data-edit="-1">${t('done')}</button><button class="alt bad" data-del="${i}">${t('del')}</button></div></div>`; }
const lineup = () => [...S.bots.map((_, k) => k), 'monkey', 'hold'].map(k => { const w = who(k); return `<div class="rank">${face(w.f, w.col)}<div><b>${esc(w.name)}</b><span class="small soft">${esc(typeof k === 'number' ? botText(S.bots[k]) : t(k === 'monkey' ? 'monkey_p' : 'sleeper_p'))}</span></div><span></span></div>`; }).join('');
function ranks() { const L = [...S.round.list].sort((a, b) => b.res.ret - a.res.ret), top = Math.max(...L.map(x => Math.abs(x.res.ret)), .01);
  return L.map((x, i) => { const w = who(x.k), n = x.res.trades.length; return `<div class="rank">${face(w.f, w.col)}<div><b>${i + 1}. ${esc(w.name)}</b><div class="meter"><i style="width:${Math.abs(x.res.ret) / top * 100}%;background:${x.res.ret >= 0 ? 'var(--good)' : 'var(--bad)'}"></i></div><span class="small soft">${typeof x.k !== 'number' ? t(x.k === 'monkey' ? 'monkey_p' : 'sleeper_p') : n ? t('trades', n) : t('notrade')}</span></div><span class="v ${tone(x.res.ret)}">${pct(x.res.ret)}</span></div>`; }).join(''); }
const seasonTable = () => `<section class="b" id="season"><h2>${t('season_h')}</h2><p class="small soft">${t('season_p')}</p><table><thead><tr><th></th><th>${t('score')}</th><th>${t('wins')}</th><th>${t('overmonkey')}</th><th class="hide-s">${t('worst')}</th></tr></thead><tbody>${S.season.map(r => { const w = who(r.k); return `<tr><td>${face(w.f, w.col, 28)}<span>${esc(w.name)}</span></td><td><b>${num(r.score, 0)}</b></td><td>${num(Math.round(r.wins))}</td><td>${r.k === 'monkey' ? '–' : num(r.beat) + '/300'}</td><td class="hide-s bad">${pct(r.worst)}</td></tr>`; }).join('')}</tbody></table></section>`;

/* ---------- race ---------- */
function drawRace(p) {
  const svg = $('#race'), R = S.round; if (!svg) return; const W = svg.clientWidth || 340, H = 300; svg.setAttribute('viewBox', `0 0 ${W} ${H}`);
  if (!R) { svg.innerHTML = [...S.bots.map((_, k) => k), 'monkey', 'hold'].map((k, i, a) => { const w = who(k); return face(w.f, w.col, 38, `x="${14}" y="${14 + i * ((H - 60) / Math.max(1, a.length - 1))}"`) + `<path d="M62 ${33 + i * ((H - 60) / Math.max(1, a.length - 1))}H${W - 16}" stroke="${w.col}" stroke-width="2" stroke-dasharray="2 9" stroke-linecap="round" opacity=".5"/>`; }).join(''); return; }
  const n = R.list[0].res.eq.length, L = 46, Rt = 20, Tp = 16, B = 26; let lo = 1, hi = 1; for (const x of R.list) for (const v of x.res.eq) { if (v < lo) lo = v; if (v > hi) hi = v; }
  const pad = (hi - lo) * .08 || .05; lo -= pad; hi += pad; const X = i => L + (i + 1) / n * (W - L - Rt), Y = v => Tp + (hi - v) / (hi - lo) * (H - Tp - B), upto = Math.max(1, Math.round(n * p));
  const raw = (hi - lo) / 4, mag = Math.pow(10, Math.floor(Math.log10(raw))), stepv = [1, 2, 5, 10].map(m => m * mag).find(s => s >= raw); let o = '';
  for (let v = Math.ceil((lo - 1) / stepv) * stepv; v <= hi - 1; v += stepv) o += `<path d="M${L} ${Y(1 + v)}H${W - Rt}" stroke="#4a3358" stroke-width="${Math.abs(v) < 1e-9 ? 1.6 : .6}"/><text x="${L - 6}" y="${Y(1 + v) + 4}" text-anchor="end">${pct(v, false)}</text>`;
  o += `<text x="${W - Rt}" y="${H - 8}" text-anchor="end">${t('day')} ${Math.round(upto / C.DAY)}/90</text>`;
  const faces = []; for (const x of R.list) { const w = who(x.k), e = x.res.eq; let d = `M${L} ${Y(1)}`; for (let i = 0; i < upto; i++) d += `L${X(i).toFixed(1)} ${Y(e[i]).toFixed(1)}`; o += `<path d="${d}" fill="none" stroke="${w.col}" stroke-width="${typeof x.k === 'number' ? 2.4 : 1.8}" stroke-linejoin="round" ${typeof x.k === 'number' ? '' : 'stroke-dasharray="5 4"'}/>`; faces.push(face(w.f, w.col, 24, `x="${X(upto - 1) - 12}" y="${Y(e[upto - 1]) - 12}"`)); }
  svg.innerHTML = o + faces.join('');
}
let raf = 0;
function race() { cancelAnimationFrame(raf); S.round = C.round(data, S.bots, S.seed = (S.seed * 1103515245 + 12345) & 0x7fffffff); S.round.done = false; render(); const still = matchMedia('(prefers-reduced-motion:reduce)').matches, t0 = performance.now(), R = S.round;
  const tick = now => { if (S.round !== R || S.tab !== 'race') return; const p = still ? 1 : Math.min(1, (now - t0) / 5200); drawRace(p); if (p < 1) raf = requestAnimationFrame(tick); else { R.done = true; $('#what').className = 'small'; $('#what').textContent = t('was', R.coin, date(data[R.coin].t[R.from]), date(data[R.coin].t[R.to - 1])); $('#ranks').innerHTML = ranks(); } };
  raf = requestAnimationFrame(tick); }

/* ---------- truth test ---------- */
function showTruth() { const box = $('#verdict'); if (!box) return; const b = S.bots[S.pick], d = data[b.coin], T = C.truth(d, b, S.claim, 1, data), c = T.checks, yrs = num(T.months / 12, 1), r = T.res;
  const ok = v => v === null ? `<i style="background:var(--line);color:var(--soft)">?</i>` : v ? `<i style="background:var(--good)">✓</i>` : `<i style="background:var(--bad)">✗</i>`;
  const beat = T.monkeys.beat === null ? null : Math.round(T.monkeys.beat * 1000), ny = T.years.length, top = Math.max(...T.years.map(y => Math.abs(y.r)), .01);
  const checks = [['promise', S.claim ? t('e_promise', pct(S.claim / 100, false), pct(T.monthly)) : t('noclaim')], ['luck', beat === null ? t('e_na') : t('e_luck', num(beat))], ['hold', t('e_hold', pct(r.ret), pct(T.hold.ret))], ['three', c.three === null ? t('e_na') : t('e_three', pct(T.rest))], ['nudge', c.nudge === null ? t('e_na') : t('e_nudge', num(Math.round(T.near.good * 60)))], ['years', c.years === null ? t('e_na') : t('e_years', T.years.filter(y => y.r > 0).length, ny)]];
  box.innerHTML = `<section class="b"><div class="card"><div class="row">${face(b.look, PAL[S.pick % 8], 52)}<div class="grow"><h2 class="${T.verdict === 'stands' ? 'good' : ['weak', 'less', 'few'].includes(T.verdict) ? '' : 'bad'}" id="vh">${t('v_' + T.verdict)}</h2><p class="small soft">${T.verdict === 'idle' ? t('d_idle', yrs) : S.claim ? t('d_real', pct(S.claim / 100, false), yrs, pct(T.monthly)) : t('d_noclaim', yrs, pct(T.monthly))}</p></div></div>
    <div class="facts"><div><b class="${tone(T.monthly)}">${pct(T.monthly)}</b><span class="small soft">${t('real')}</span></div><div><b class="${tone(r.ret)}">${pct(r.ret)}</b><span class="small soft">${t('total')}</span></div><div><b class="${tone(T.hold.ret)}">${pct(T.hold.ret)}</b><span class="small soft">${t('holdl')}</span></div></div>
    ${S.claim && r.trades.length ? `<p class="small soft">${t('months', T.hit, T.mo.length)}</p>` : ''}${T.few && r.trades.length ? `<p class="small" style="color:var(--sun)">${t('few', r.trades.length)}</p>` : ''}</div></section>
    ${beat === null ? '' : `<section class="b"><h2>${t('monk_h')}</h2><p class="big ${beat >= 950 ? 'good' : beat < 500 ? 'bad' : ''}">${num(beat)}<span class="small soft" style="font-weight:600;letter-spacing:0"> / 1.000</span></p><svg class="chart" id="hist" style="height:170px" role="img" aria-label="${t('monk_r', num(beat))}"></svg><p class="small soft">${t('monk_p')}</p></section>`}
    <section class="b"><h2>${t('c_h')}</h2><div>${checks.map(([k, e]) => `<div class="check">${ok(c[k])}<div><b>${t('c_' + k)}</b><div class="small soft">${e}</div></div></div>`).join('')}</div>${r.trades.length ? `<p class="small soft">${t('fee', pct(Math.max(0, (T.free - r.ret) / (1 + T.free)), false), pct(T.free))} ${t('trades', r.trades.length)}.</p>` : ''}</section>
    ${r.trades.length ? `<section class="b"><h2>${t('yr_h')}</h2><div class="yr small soft"><span></span><span></span><span>${t('robotl')}</span><span>${t('holdl')}</span></div>${T.years.map(y => `<div class="yr"><span>${y.y}</span><div><i style="width:${Math.abs(y.r) / top * 100}%;background:${y.r >= 0 ? 'var(--good)' : 'var(--bad)'}"></i></div><span class="${tone(y.r)}">${pct(y.r)}</span><span class="soft">${pct(y.h)}</span></div>`).join('')}</section>
    <section class="b"><h2>${t('other_h')}</h2><div class="yr small soft"><span></span><span></span><span>${t('robotl')}</span><span>${t('holdl')}</span></div>${T.other.map(o => { const m = Math.max(...T.other.map(q => Math.abs(q.r)), .01); return `<div class="yr"><span>${o.c}</span><div><i style="width:${Math.abs(o.r) / m * 100}%;background:${o.r >= 0 ? 'var(--good)' : 'var(--bad)'}"></i></div><span class="${tone(o.r)}">${pct(o.r)}</span><span class="soft">${pct(o.h)}</span></div>`; }).join('')}</section>` : ''}
    <section class="b"><button class="alt" data-do="copyres">${t('copyres')}</button><p class="small soft">${t('warn')}</p></section>`;
  S.truth = { T, text: `${b.name} (${b.coin}): ${t('v_' + T.verdict)}. ${t('real')}: ${pct(T.monthly)} · ${t('total')}: ${pct(r.ret)} · ${t('holdl')}: ${pct(T.hold.ret)}${beat === null ? '' : ' · ' + t('monk_r', num(beat))}\n${botText(b)}\n${C.enc(b)}` };
  drawHist(); }
function drawHist() { const svg = $('#hist'), T = S.truth && S.truth.T; if (!svg || !T || T.monkeys.beat === null) return; const W = svg.clientWidth || 340, H = 170, f = v => Math.log10(Math.max(1 + v, .01)), a = Array.from(T.monkeys.all, f).sort((x, y) => x - y), me = f(T.res.ret);
  const lo = Math.min(a[10], me) - .05, hi = Math.max(a[989], me) + .05, N = 36, bins = new Array(N).fill(0); a.forEach(v => bins[Math.max(0, Math.min(N - 1, Math.floor((v - lo) / (hi - lo) * N)))]++); const top = Math.max(...bins), X = v => 12 + (v - lo) / (hi - lo) * (W - 24), w = (W - 24) / N, base = H - 26, mx = Math.max(16, Math.min(W - 16, X(me)));
  svg.setAttribute('viewBox', `0 0 ${W} ${H}`);
  svg.innerHTML = bins.map((b, i) => b ? `<rect x="${12 + i * w + .5}" y="${base - b / top * (base - 34)}" width="${Math.max(1, w - 1)}" height="${b / top * (base - 34)}" rx="2" fill="#c9a27a"/>` : '').join('') + `<path d="M12 ${base + .5}H${W - 12}" stroke="#4a3358"/><text x="12" y="${H - 8}">${pct(Math.pow(10, lo) - 1)}</text><text x="${W - 12}" y="${H - 8}" text-anchor="end">${pct(Math.pow(10, hi) - 1)}</text><path d="M${mx} 30V${base}" stroke="#ffd23f" stroke-width="2.5"/>${face(S.bots[S.pick].look, PAL[S.pick % 8], 26, `x="${mx - 13}" y="3"`)}`; }

/* ---------- league ---------- */
function judge(x) { const d = data[x.bot.coin]; let from = d.n; while (from > 0 && d.t[from - 1] > x.hour) from--; if (from >= d.n) return null; const res = C.run(d, x.bot, from, d.n); return { res, days: (d.n - from) / C.DAY, hold: C.hold(d, from, d.n).ret, beat: C.monkeys(d, res, 1000, x.hour).beat }; }
async function refresh() { let got = 0, fail = 0;
  await Promise.all(COINS.map(async c => { try { const d = data[c], ctl = new AbortController(), tm = setTimeout(() => ctl.abort(), 9000), r = await fetch(`https://data-api.binance.vision/api/v3/klines?symbol=${c}USDT&interval=4h&limit=1000&startTime=${(d.t[d.n - 1] + 4) * 36e5}`, { signal: ctl.signal }); clearTimeout(tm); const j = await r.json(), now = Date.now(), add = []; let prev = d.t[d.n - 1];
      for (const k of j) { const h = k[0] / 36e5, v = [k[1], k[2], k[3], k[4]].map(Number); if (k[6] >= now || h !== prev + 4 || !v.every(x => x > 0 && isFinite(x)) || v[2] > Math.min(v[0], v[3]) || v[1] < Math.max(v[0], v[3])) break; add.push([h, ...v].join(',')); prev = h; }
      if (add.length) { raw[c] += add.join('\n') + '\n'; data[c] = C.parse(raw[c]); got += add.length; } } catch (e) { fail++; } }));
  S.live = fail < COINS.length; if (got || S.tab === 'league') render(); }

/* ---------- plumbing ---------- */
function render(top) { cancelAnimationFrame(raf); document.documentElement.lang = S.lang; if (S.pick >= S.bots.length) S.pick = 0;
  $('#view').innerHTML = V[S.tab](); $('#tabs').innerHTML = ['race', 'shop', 'truth', 'league'].map(k => `<button data-tab="${k}" ${k === S.tab ? 'aria-current="page"' : ''}>${icon(k)}${t(k)}</button>`).join('');
  if (S.tab === 'race') drawRace(1); if (S.tab === 'truth') showTruth(); if (top) scrollTo(0, 0); }
const at = (b, path) => { const p = path.split('.'); let o = b; for (let i = 0; i < p.length - 1; i++) o = o[p[i]]; return [o, p[p.length - 1]]; };
function setNum(path, v) { if (path === 'claim') { S.claim = Math.min(200, Math.max(0, Math.round(v) || 0)); save(); render(); return; }
  const b = S.bots[S.edit], [o, k] = at(b, path), lim = o.k ? C.RULES[o.k][k] : C.LIMITS[k]; o[k] = Math.min(lim[1], Math.max(lim[0], Math.round(v * 10) / 10 || lim[0])); changed(); }
function changed() { S.season = null; S.round = null; save(); render(); }
const fresh = k => { const R = C.RULES[k], o = { k }; for (const p of ['p', 'd', 'v']) if (R[p]) o[p] = R[p][2]; return o; };
const DO = {
  race, season: () => { S.season = C.season(data, S.bots, 300, 20261231); render(); $('#season').scrollIntoView({ behavior: 'smooth', block: 'start' }); },
  add: () => { if (S.bots.length >= 8) return toast(t('full')); S.bots.push(C.clean({ name: t('newbot') + ' ' + (S.bots.length + 1), look: Math.random() * 1e5 | 0, coin: 'BTC', buy: [fresh('drop')], sell: { tp: 10, sl: 8 } })); S.edit = S.bots.length - 1; changed(); $('#editor').scrollIntoView({ block: 'start' }); },
  look: () => { S.bots[S.edit].look = Math.random() * 1e5 | 0; changed(); }, addrule: () => { S.bots[S.edit].buy.push(fresh('above')); changed(); },
  copyres: () => navigator.clipboard.writeText(S.truth.text).then(() => toast(t('copied')), () => {})
};
document.addEventListener('click', e => { const b = e.target.closest('button'); if (!b) return; const d = b.dataset, bot = S.bots[S.edit];
  if (d.tab) { S.tab = d.tab; S.kind = null; render(true); }
  else if (d.do) DO[d.do]();
  else if (d.step) { const i = b.parentNode.querySelector('input'), big = d.path.endsWith('.v') ? 5 : 1; setNum(d.path, (+i.value || 0) + d.step * big); }
  else if (d.kind) { S.kind = S.kind === d.kind ? null : d.kind; render(); }
  else if (d.setkind) { const [o, k] = at(bot, d.path); o[k] = fresh(d.setkind); S.kind = null; changed(); }
  else if (d.delrule) { bot.buy.splice(+d.delrule.split('.')[1], 1); changed(); }
  else if (d.toggle) { const s = bot.sell, k = d.toggle; if (s[k] != null) { if (Object.keys(s).length > 1) delete s[k]; } else s[k] = k === 'rule' ? fresh('below') : +d.def; changed(); }
  else if (d.bcoin) { bot.coin = d.bcoin; changed(); }
  else if (d.tcoin) { S.bots[S.pick].coin = d.tcoin; save(); render(); }
  else if (d.pick) { S.pick = +d.pick; render(); }
  else if (d.edit) { S.edit = +d.edit; S.kind = null; render(); if (S.edit >= 0) $('#editor').scrollIntoView({ block: 'nearest' }); }
  else if (d.del) { if (S.bots.length > 1) { S.bots.splice(+d.del, 1); S.edit = -1; changed(); } }
  else if (d.totruth) { S.pick = +d.totruth; S.tab = 'truth'; render(true); }
  else if (d.seal) { const x = S.bots[+d.seal], c = data[x.coin]; S.sealed.unshift({ bot: C.clean(x), hour: c.t[c.n - 1] }); S.sealed = S.sealed.slice(0, 12); save(); toast(t('sealed')); }
  else if (d.unseal) { S.sealed.splice(+d.unseal, 1); save(); render(); }
  else if (d.share) navigator.clipboard.writeText(C.enc(S.bots[+d.share])).then(() => toast(t('copied')), () => {});
  else if (d.lang) { S.lang = d.lang; save(); render(); } });
document.addEventListener('change', e => { const i = e.target; if (i.dataset.path) setNum(i.dataset.path, +i.value); else if (i.id === 'f-name') { S.bots[S.edit].name = i.value.trim().slice(0, 18) || t('newbot'); save(); } });
document.addEventListener('submit', e => { e.preventDefault(); const b = C.dec($('#code').value); if (!b) return toast(t('badcode')); if (S.bots.length >= 8) return toast(t('full')); S.bots.push(b); changed(); });
let W = innerWidth; addEventListener('resize', () => { if (innerWidth !== W) { W = innerWidth; if (S.tab === 'race') drawRace(1); drawHist(); } });

(async () => { let n = 0; try { await Promise.all(COINS.map(async c => { const r = await fetch('prices/' + c + '.csv'); if (!r.ok) throw new Error(c); raw[c] = await r.text(); data[c] = C.parse(raw[c]); $('#boot').textContent = t('loading', ++n); })); } catch (e) { $('#boot').textContent = 'Prices could not be loaded: ' + e.message; return; }
  render(); refresh(); })();
}
