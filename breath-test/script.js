'use strict';

/* ---------------- state ---------------- */
const state = { attempts: [], age: null };
try {
  const saved = JSON.parse(sessionStorage.getItem('breath-attempts') || '[]');
  if (Array.isArray(saved)) state.attempts = saved.filter(a => (a.test===1||a.test===2) && a.seconds > 0);
  const savedAge = parseInt(sessionStorage.getItem('breath-age') || '', 10);
  if (savedAge >= 6 && savedAge <= 110) state.age = savedAge;
} catch(e) {}

function persist(){
  try {
    sessionStorage.setItem('breath-attempts', JSON.stringify(state.attempts));
    if (state.age) sessionStorage.setItem('breath-age', String(state.age));
    else sessionStorage.removeItem('breath-age');
  } catch(e){}
}

/* ---------------- rating scales ---------------- */
const SCALES = {
  1: { elite:180, bands:[[30,'Below average'],[60,'Average'],[90,'Good'],[120,'Very good'],[180,'Excellent']], top:'Elite' },
  2: { elite:90,  bands:[[10,'Below average'],[20,'Average'],[40,'Good'],[60,'Very good'],[90,'Excellent']],  top:'Elite' }
};
const AGE_GROUPS = [
  { max: 12,  label: 'under 13',  factor: 0.60 },
  { max: 17,  label: '13–17',     factor: 0.85 },
  { max: 39,  label: '18–39',     factor: 1.00 },
  { max: 59,  label: '40–59',     factor: 0.90 },
  { max: 110, label: '60+',       factor: 0.75 }
];
function ageGroup(){
  if (!state.age) return AGE_GROUPS[2];
  return AGE_GROUPS.find(g => state.age <= g.max) || AGE_GROUPS[2];
}
function rate(test, s){
  const f = ageGroup().factor;
  for (const [max, label] of SCALES[test].bands) if (s < max * f) return label;
  return SCALES[test].top;
}

/* ---------------- timers ---------------- */
function fmt(s){ return s.toFixed(1); }
function makeTimer(test){
  const btn = document.getElementById('btn'+test);
  const cancel = document.getElementById('cancel'+test);
  const timerEl = document.getElementById('timer'+test);
  const subEl = document.getElementById('sub'+test);
  let t0 = null, raf = null;

  function render(s, live){
    timerEl.innerHTML = '';
    timerEl.appendChild(document.createTextNode(fmt(s)));
    const u = document.createElement('span');
    u.style.cssText = 'font-size:26px;color:var(--text-muted)';
    u.textContent = 's';
    timerEl.appendChild(u);
    if (live) { subEl.textContent = 'Holding… stop the moment you breathe'; subEl.className = 'timer-sub phase-live'; }
  }
  function tick(){
    render((performance.now() - t0) / 1000, true);
    raf = requestAnimationFrame(tick);
  }
  function stopRun(save){
    cancelAnimationFrame(raf); raf = null;
    const secs = (performance.now() - t0) / 1000;
    t0 = null;
    btn.textContent = 'Start'; btn.classList.remove('stop');
    cancel.disabled = true;
    subEl.className = 'timer-sub';
    if (save && secs >= 1) {
      state.attempts.push({ test, seconds: Math.round(secs*10)/10 });
      persist();
      subEl.textContent = fmt(secs) + 's — rated ' + rate(test, secs);
      renderSummary();
    } else {
      render(0, false);
      subEl.textContent = save ? 'Too short — not recorded' : 'Cancelled';
    }
  }
  btn.addEventListener('click', () => {
    if (t0 === null) {
      t0 = performance.now();
      btn.textContent = 'Stop'; btn.classList.add('stop');
      cancel.disabled = false;
      tick();
    } else stopRun(true);
  });
  cancel.addEventListener('click', () => { if (t0 !== null) stopRun(false); });
  return { isRunning: () => t0 !== null, toggle: () => btn.click() };
}
const timer1 = makeTimer(1);
const timer2 = makeTimer(2);

document.addEventListener('keydown', e => {
  if (e.code === 'Space' && (timer1.isRunning() || timer2.isRunning())) {
    e.preventDefault();
    (timer1.isRunning() ? timer1 : timer2).toggle();
  }
});

/* ---------------- summary ---------------- */
const S1 = 'var(--series-1)', S2 = 'var(--series-2)';
function best(test){
  const xs = state.attempts.filter(a => a.test === test).map(a => a.seconds);
  return xs.length ? Math.max(...xs) : null;
}
function tile(label, keyColor, value, sub, delta){
  const t = document.createElement('div'); t.className = 'tile';
  const l = document.createElement('div'); l.className = 'lbl';
  if (keyColor){ const k = document.createElement('span'); k.className='key'; k.style.background = keyColor; l.appendChild(k); }
  l.appendChild(document.createTextNode(label)); t.appendChild(l);
  const v = document.createElement('div'); v.className = 'val'; v.textContent = value; t.appendChild(v);
  if (sub){ const r = document.createElement('div'); r.className = 'rating'; r.textContent = sub; t.appendChild(r); }
  if (delta){ const d = document.createElement('div'); d.className = 'delta' + (delta.up ? ' up' : ''); d.textContent = delta.text; t.appendChild(d); }
  return t;
}

function renderSummary(){
  const sec = document.getElementById('summary');
  if (!state.attempts.length){ sec.classList.add('hidden'); return; }
  sec.classList.remove('hidden');

  const b1 = best(1), b2 = best(2);
  const kpis = document.getElementById('kpis');
  kpis.innerHTML = '';
  const n1 = state.attempts.filter(a=>a.test===1), n2 = state.attempts.filter(a=>a.test===2);

  if (b1 !== null){
    const first = n1[0].seconds;
    const delta = n1.length > 1 ? { text: (b1-first>=0?'+':'') + fmt(b1-first) + 's vs first attempt', up: b1-first>0 } : null;
    kpis.appendChild(tile('Full-lung best', S1, fmt(b1)+'s', rate(1,b1), delta));
  }
  if (b2 !== null){
    const first = n2[0].seconds;
    const delta = n2.length > 1 ? { text: (b2-first>=0?'+':'') + fmt(b2-first) + 's vs first attempt', up: b2-first>0 } : null;
    kpis.appendChild(tile('Empty-lung best', S2, fmt(b2)+'s', rate(2,b2), delta));
  }
  kpis.appendChild(tile('Attempts', null, String(state.attempts.length),
    n1.length + ' full · ' + n2.length + ' empty'));
  if (b1 !== null && b2 !== null){
    kpis.appendChild(tile('Empty ÷ full ratio', null, Math.round(b2/b1*100) + '%',
      b2/b1 >= 0.33 ? 'Typical is ~30–50%' : 'Below the typical ~30–50%'));
  }

  const f = ageGroup().factor;
  const e1 = Math.round(SCALES[1].elite * f), e2 = Math.round(SCALES[2].elite * f);
  document.getElementById('meterLbl1').textContent = `Full-lung best vs ${e1}s (elite)`;
  document.getElementById('meterLbl2').textContent = `Empty-lung best vs ${e2}s (elite)`;
  document.getElementById('meterMax1').textContent = `elite · ${e1}s`;
  document.getElementById('meterMax2').textContent = `elite · ${e2}s`;
  const p1 = b1 !== null ? Math.min(100, b1/e1*100) : 0;
  const p2 = b2 !== null ? Math.min(100, b2/e2*100) : 0;
  document.getElementById('fill1').style.width = p1 + '%';
  document.getElementById('fill2').style.width = p2 + '%';
  document.getElementById('pct1').textContent = b1 !== null ? Math.round(p1) + '%' : '–';
  document.getElementById('pct2').textContent = b2 !== null ? Math.round(p2) + '%' : '–';
  document.getElementById('meter1a').setAttribute('aria-label', 'Full-lung best ' + (b1??0) + ' of ' + e1 + ' seconds');
  document.getElementById('meter2a').setAttribute('aria-label', 'Empty-lung best ' + (b2??0) + ' of ' + e2 + ' seconds');

  renderChart();
  renderTable();
  renderVerdict(b1, b2);
}

/* ---- grouped bar chart ---- */
function renderChart(){
  const host = document.getElementById('chart');
  host.innerHTML = '';
  const a1 = state.attempts.filter(a=>a.test===1), a2 = state.attempts.filter(a=>a.test===2);
  const groups = Math.max(a1.length, a2.length);
  if (!groups){ host.innerHTML = '<div class="empty-note">No attempts yet</div>'; return; }

  const W = 900, H = 300, padL = 44, padR = 16, padT = 16, padB = 34;
  const plotW = W - padL - padR, plotH = H - padT - padB;
  const maxV = Math.max(...state.attempts.map(a=>a.seconds), 30);
  const step = maxV <= 60 ? 15 : maxV <= 120 ? 30 : 60;
  const yMax = Math.ceil(maxV / step) * step;

  const NS = 'http://www.w3.org/2000/svg';
  const svg = document.createElementNS(NS, 'svg');
  svg.setAttribute('viewBox', `0 0 ${W} ${H}`);
  svg.setAttribute('role','img');
  svg.setAttribute('aria-label','Bar chart of hold times per attempt for both tests');

  const y = v => padT + plotH - (v/yMax)*plotH;

  for (let v = 0; v <= yMax; v += step){
    const ln = document.createElementNS(NS,'line');
    ln.setAttribute('x1', padL); ln.setAttribute('x2', W-padR);
    ln.setAttribute('y1', y(v)); ln.setAttribute('y2', y(v));
    ln.setAttribute('stroke', v===0 ? 'var(--baseline)' : 'var(--grid)');
    ln.setAttribute('stroke-width','1');
    svg.appendChild(ln);
    const tx = document.createElementNS(NS,'text');
    tx.setAttribute('x', padL-8); tx.setAttribute('y', y(v)+4);
    tx.setAttribute('text-anchor','end');
    tx.setAttribute('font-size','11'); tx.setAttribute('fill','var(--text-muted)');
    tx.style.fontVariantNumeric = 'tabular-nums';
    tx.textContent = v + 's';
    svg.appendChild(tx);
  }

  const groupW = plotW / groups;
  const barW = Math.min(24, Math.max(8, groupW/2 - 8));
  const gap = 2;
  const tt = document.getElementById('tt');
  const wrap = document.getElementById('chart-wrap');
  const names = {1:'Full-lung', 2:'Empty-lung'};
  const colors = {1:S1, 2:S2};

  function bar(g, test, val){
    if (val == null) return;
    const cx = padL + g*groupW + groupW/2;
    const x = test===1 ? cx - barW - gap/2 : cx + gap/2;
    const h = Math.max(0, y(0) - y(val));
    const r = Math.min(4, h/2, barW/2);
    const yTop = y(val);
    const p = document.createElementNS(NS,'path');
    p.setAttribute('d',
      `M${x},${y(0)} L${x},${yTop+r} Q${x},${yTop} ${x+r},${yTop} L${x+barW-r},${yTop} Q${x+barW},${yTop} ${x+barW},${yTop+r} L${x+barW},${y(0)} Z`);
    p.setAttribute('fill', colors[test]);
    svg.appendChild(p);
    const hit = document.createElementNS(NS,'rect');
    const hitW = Math.max(24, barW + gap*2);
    hit.setAttribute('x', x + barW/2 - hitW/2); hit.setAttribute('y', padT);
    hit.setAttribute('width', hitW); hit.setAttribute('height', plotH);
    hit.setAttribute('fill','transparent');
    hit.setAttribute('tabindex','0');
    hit.setAttribute('role','img');
    hit.setAttribute('aria-label', names[test] + ' attempt ' + (g+1) + ': ' + fmt(val) + ' seconds, rated ' + rate(test,val));
    function show(evt){
      p.setAttribute('opacity','0.82');
      tt.innerHTML = '';
      const t = document.createElement('div'); t.className='tt-title';
      t.textContent = 'Attempt ' + (g+1); tt.appendChild(t);
      const row = document.createElement('div'); row.className='tt-row';
      const lk = document.createElement('span'); lk.className='lk'; lk.style.background = colors[test]; row.appendChild(lk);
      const b = document.createElement('b'); b.textContent = fmt(val)+'s'; row.appendChild(b);
      const nm = document.createElement('span'); nm.textContent = names[test] + ' · ' + rate(test,val); row.appendChild(nm);
      tt.appendChild(row);
      tt.style.display = 'block';
      const wr = wrap.getBoundingClientRect();
      let px, py;
      if (evt && evt.clientX !== undefined){ px = evt.clientX - wr.left + 14; py = evt.clientY - wr.top - 10; }
      else { const hr = hit.getBoundingClientRect(); px = hr.left - wr.left + hr.width/2; py = hr.top - wr.top + 20; }
      const maxX = wr.width - tt.offsetWidth - 4;
      tt.style.left = Math.min(px, Math.max(0,maxX)) + 'px';
      tt.style.top = Math.max(0, py) + 'px';
    }
    function hide(){ p.removeAttribute('opacity'); tt.style.display='none'; }
    hit.addEventListener('pointermove', show);
    hit.addEventListener('pointerleave', hide);
    hit.addEventListener('focus', show);
    hit.addEventListener('blur', hide);
    svg.appendChild(hit);
    return { x: x + barW/2, yTop, val, test };
  }

  const tips = [];
  for (let g = 0; g < groups; g++){
    tips.push(bar(g, 1, a1[g] ? a1[g].seconds : null));
    tips.push(bar(g, 2, a2[g] ? a2[g].seconds : null));
    const tx = document.createElementNS(NS,'text');
    tx.setAttribute('x', padL + g*groupW + groupW/2); tx.setAttribute('y', H-12);
    tx.setAttribute('text-anchor','middle');
    tx.setAttribute('font-size','11.5'); tx.setAttribute('fill','var(--text-muted)');
    tx.textContent = 'Attempt ' + (g+1);
    svg.appendChild(tx);
  }

  for (const test of [1,2]){
    const mine = tips.filter(t => t && t.test===test);
    if (!mine.length) continue;
    const top = mine.reduce((a,b)=> b.val>a.val ? b : a);
    const tx = document.createElementNS(NS,'text');
    tx.setAttribute('x', top.x); tx.setAttribute('y', top.yTop - 6);
    tx.setAttribute('text-anchor','middle');
    tx.setAttribute('font-size','11.5'); tx.setAttribute('font-weight','650');
    tx.setAttribute('fill','var(--text-primary)');
    tx.setAttribute('stroke','var(--surface-1)');
    tx.setAttribute('stroke-width','3');
    tx.setAttribute('paint-order','stroke');
    tx.textContent = fmt(top.val) + 's';
    svg.appendChild(tx);
  }

  host.appendChild(svg);
}

/* ---- table view ---- */
function renderTable(){
  const tv = document.getElementById('tableView');
  tv.innerHTML = '';
  const tbl = document.createElement('table');
  const thead = document.createElement('thead');
  const hr = document.createElement('tr');
  for (const h of ['Test','Attempt','Hold (s)','Rating']){
    const th = document.createElement('th'); th.textContent = h; hr.appendChild(th);
  }
  thead.appendChild(hr); tbl.appendChild(thead);
  const tb = document.createElement('tbody');
  const counters = {1:0, 2:0};
  for (const a of state.attempts){
    counters[a.test]++;
    const tr = document.createElement('tr');
    for (const cell of [a.test===1?'Full-lung':'Empty-lung', String(counters[a.test]), fmt(a.seconds), rate(a.test, a.seconds)]){
      const td = document.createElement('td'); td.textContent = cell; tr.appendChild(td);
    }
    tb.appendChild(tr);
  }
  tbl.appendChild(tb); tv.appendChild(tbl);
}

function renderVerdict(b1, b2){
  const el = document.getElementById('verdict');
  el.innerHTML = '';
  const g = ageGroup();
  const parts = [];
  const ageNote = state.age ? ` for your age group (${g.label})` : ' for an untrained adult (18–39 baseline — enter your age above for age-adjusted ratings)';
  if (b1 !== null) parts.push(`Your best full-lung hold is <b>${fmt(b1)}s</b> — <b>${rate(1,b1)}</b>${ageNote}. Untrained 18–39s typically manage 30–60s; 90s+ is good; 3 min+ is elite freediver territory.`);
  if (b2 !== null) parts.push(`Your best empty-lung hold is <b>${fmt(b2)}s</b> — <b>${rate(2,b2)}</b>${state.age ? ` for ${g.label}` : ''}. Empty-lung holds are far harder; 10–20s is typical and 40s+ is strong.`);
  if (b1 !== null && b2 !== null){
    const ratio = b2/b1;
    parts.push(ratio >= 0.3
      ? `Your empty-lung time is <b>${Math.round(ratio*100)}%</b> of your full-lung time — a healthy ratio (typical is 30–50%), suggesting good CO₂ tolerance rather than just lung volume.`
      : `Your empty-lung time is only <b>${Math.round(ratio*100)}%</b> of your full-lung time (typical is 30–50%) — your full-lung result likely leans on lung volume; relaxed, calm CO₂-tolerance practice would raise the empty-lung number.`);
  }
  parts.push(`Times improve quickly with relaxation and practice — most people add 30–50% within weeks. Always rest fully between attempts, and never practice in water.`);
  el.innerHTML = parts.join('<br><br>');
}

/* ---------------- controls ---------------- */
const ageInput = document.getElementById('ageInput');
const ageHint = document.getElementById('ageHint');
if (state.age) ageInput.value = state.age;
function refreshAgeHint(){
  ageHint.textContent = state.age
    ? `Ratings adjusted for age group ${ageGroup().label}.`
    : 'Ratings are adjusted for your age group — enter it before starting.';
}
ageInput.addEventListener('input', () => {
  const v = parseInt(ageInput.value, 10);
  state.age = (v >= 6 && v <= 110) ? v : null;
  persist();
  refreshAgeHint();
  renderSummary();
});
refreshAgeHint();

document.getElementById('tblBtn').addEventListener('click', () => {
  const tv = document.getElementById('tableView'), ch = document.getElementById('chart-wrap');
  const showingTable = !tv.classList.contains('hidden');
  tv.classList.toggle('hidden', showingTable);
  ch.classList.toggle('hidden', !showingTable);
  document.getElementById('tblBtn').textContent = showingTable ? 'View as table' : 'View as chart';
});
document.getElementById('resetBtn').addEventListener('click', () => {
  state.attempts = []; persist(); renderSummary();
  document.getElementById('sub1').textContent = 'Ready when you are';
  document.getElementById('sub2').textContent = 'Do Test 1 first, then rest';
});
document.getElementById('themeBtn').addEventListener('click', () => {
  const r = document.documentElement;
  const cur = r.getAttribute('data-theme');
  const osDark = window.matchMedia('(prefers-color-scheme: dark)').matches;
  const effectiveDark = cur === 'dark' || (cur !== 'light' && osDark);
  r.setAttribute('data-theme', effectiveDark ? 'light' : 'dark');
  renderSummary();
});
window.addEventListener('resize', () => { if (state.attempts.length) renderChart(); });

renderSummary();
