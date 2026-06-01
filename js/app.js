/**
 * app.js — Dashboard Logic
 * NorthCARD MBA 2025–27 · Data Science Assessment Leaderboard
 *
 * Depends on: data.js (must be loaded first)
 */

'use strict';

// ── CONSTANTS ────────────────────────────────────────────────
const MAX = 50;
const LOGO_URL = 'https://northcard.org/wp-content/uploads/2024/09/small-logo-north-card-1.jpg';
const INSTITUTION = 'NorthCARD';
const BATCH = 'MBA 2025–27';
const COURSE_TITLE = 'Data Science Assessment Leaderboard';

// ── THEME TOGGLE (runs immediately to avoid FOUC) ────────────
(function () {
  const saved = localStorage.getItem('lb-theme') || 'dark';
  if (saved === 'light') document.documentElement.setAttribute('data-theme', 'light');
})();

document.getElementById('theme-toggle').addEventListener('click', function () {
  const html = document.documentElement;
  const isLight = html.getAttribute('data-theme') === 'light';
  if (isLight) {
    html.removeAttribute('data-theme');
    localStorage.setItem('lb-theme', 'dark');
  } else {
    html.setAttribute('data-theme', 'light');
    localStorage.setItem('lb-theme', 'light');
  }
});

// ── HELPER FUNCTIONS ─────────────────────────────────────────
function calcAvg(r) {
  const v = [r.fds, r.ml].filter(x => x != null && !isNaN(x));
  return v.length ? +(v.reduce((a, b) => a + b, 0) / v.length).toFixed(1) : 0;
}

function calcIntegrity(r) {
  if (r.fds === 0 && r.ml === 0) return { cls: 'r', badge: 'ib-cr', label: 'Absent' };
  if (r.fds == null || r.ml == null) return { cls: 'y', badge: 'ib-mod', label: 'Incomplete' };
  const d = Math.abs(r.fds - r.ml);
  if (d <= 5)  return { cls: 'g', badge: 'ib-low', label: 'Consistent' };
  if (d <= 12) return { cls: 'y', badge: 'ib-mod', label: 'Minor gap' };
  if (d <= 20) return { cls: 'o', badge: 'ib-hi',  label: 'Notable gap' };
  return { cls: 'r', badge: 'ib-cr', label: 'Large gap' };
}

function sc(v) {
  if (!v || v === 0) return 's-zr';
  if (v < 25) return 's-lo';
  if (v < 35) return 's-av';
  if (v < 43) return 's-go';
  return 's-ex';
}

function fmtDatetime() {
  return new Date().toLocaleString('en-IN', {
    day: '2-digit', month: 'short', year: 'numeric',
    hour: '2-digit', minute: '2-digit', hour12: true
  });
}

// ── DATA INITIALISATION ──────────────────────────────────────
let DATA = [];
let groups = [];

async function initData() {
  const raw = await getStudentData(); // from data.js
  DATA = raw.map(r => ({ ...r, avg: calcAvg(r), integ: calcIntegrity(r) }));
  DATA.sort((a, b) => b.avg - a.avg || (a.name > b.name ? 1 : -1));
  let _dr = 1;
  DATA.forEach((r, i) => {
    if (i > 0 && r.avg < DATA[i - 1].avg) _dr++;
    r.rank = _dr;
  });

  groups = [...new Set(DATA.map(r => r.group))].sort();
  const gf = document.getElementById('groupFilter');
  groups.forEach(g => {
    const o = document.createElement('option');
    o.value = g; o.textContent = 'Group ' + g;
    gf.appendChild(o);
  });

  const valid = DATA.filter(r => r.avg > 0);
  document.getElementById('hTotal').textContent = DATA.length;
  document.getElementById('hAvg').textContent = (valid.reduce((a, r) => a + r.avg, 0) / valid.length).toFixed(1);
  document.getElementById('hTop').textContent = DATA[0].avg;
  document.getElementById('hGroups').textContent = groups.length;

  render();
}

// ── STATE ────────────────────────────────────────────────────
let view = 'overall', sortCol = 'rank', sortD = 1, page = 1, pp = 25, sq = '', gq = '';

// View mode flags
let vmPublic      = false; // public mode: hide analytics
let vmHideScores  = false; // hide scores below threshold
let vmScoreThresh = 25;    // threshold for hiding
let vmReadOnly    = false; // disable search (student view)

// ── EVENT LISTENERS ──────────────────────────────────────────
document.querySelectorAll('.tab-btn').forEach(b =>
  b.addEventListener('click', () => setView(b.dataset.view))
);
document.getElementById('searchInput').addEventListener('input', e => {
  sq = e.target.value.toLowerCase(); page = 1; render();
});
document.getElementById('groupFilter').addEventListener('change', e => {
  gq = e.target.value; page = 1; render();
});
document.getElementById('perPage').addEventListener('change', e => {
  pp = +e.target.value; page = 1; render();
});
document.querySelectorAll('th[data-col]').forEach(th =>
  th.addEventListener('click', () => {
    const c = th.dataset.col;
    if (sortCol === c) sortD *= -1; else { sortCol = c; sortD = 1; }
    document.querySelectorAll('th[data-col]').forEach(t => t.classList.remove('sorted'));
    th.classList.add('sorted');
    page = 1; render();
  })
);

// View mode checkboxes
document.getElementById('vmPublic').addEventListener('change', e => {
  vmPublic = e.target.checked; render();
});
document.getElementById('vmHideScores').addEventListener('change', e => {
  vmHideScores = e.target.checked; render();
});
document.getElementById('vmScoreThreshold').addEventListener('input', e => {
  vmScoreThresh = +e.target.value || 25; render();
});
document.getElementById('vmReadOnly').addEventListener('change', e => {
  vmReadOnly = e.target.checked;
  const si = document.getElementById('searchInput');
  si.disabled = vmReadOnly;
  si.placeholder = vmReadOnly ? 'Search disabled (student view)' : 'Search name or roll number…';
  if (vmReadOnly) { sq = ''; si.value = ''; page = 1; render(); }
});

// Print button listeners (set up after DOM ready)
document.getElementById('printTableBtn').addEventListener('click', printCurrentPage);
document.getElementById('printAllBtn').addEventListener('click', printAllFiltered);
document.getElementById('printStudentBtn').addEventListener('click', printStudentReport);

// ── CORE RENDER FUNCTIONS ────────────────────────────────────
function setView(v) {
  view = v; page = 1;
  document.querySelectorAll('.tab-btn').forEach(b =>
    b.classList.toggle('active', b.dataset.view === v)
  );
  const isAn = v === 'analytics';

  // Hide analytics in public mode
  if (isAn && vmPublic) return;

  document.getElementById('analyticsSec').classList.toggle('visible', isAn);
  document.getElementById('podiumSec').classList.toggle('visible', !isAn);
  document.getElementById('tableSec').style.display = isAn ? 'none' : 'block';
  document.getElementById('pagBar').style.display = isAn ? 'none' : 'flex';
  if (isAn) renderAnalytics(); else render();
}

function getFiltered() {
  let d = [...DATA];
  if (sq) d = d.filter(r =>
    r.name.toLowerCase().includes(sq) ||
    r.roll.toLowerCase().includes(sq) ||
    ('group ' + r.group.toLowerCase()).includes(sq)
  );
  if (gq) d = d.filter(r => r.group === gq);

  // Hide scores below threshold
  if (vmHideScores) d = d.filter(r => r.avg >= vmScoreThresh);

  d.sort((a, b) => {
    if (sortCol === 'rank' || sortCol === 'avg') return (b.avg - a.avg) * sortD;
    if (sortCol === 'fds') return ((b.fds ?? -1) - (a.fds ?? -1)) * sortD;
    if (sortCol === 'ml')  return ((b.ml  ?? -1) - (a.ml  ?? -1)) * sortD;
    if (sortCol === 'name') return a.name.localeCompare(b.name) * sortD;
    if (sortCol === 'group') return a.group.localeCompare(b.group) * sortD;
    return 0;
  });
  return d;
}

function pendingOrScore(val, grad, isPending) {
  if (isPending) return "<span style='font-size:.7rem;color:var(--yellow);font-weight:600;letter-spacing:.06em;background:rgba(251,191,36,.1);border:1px solid rgba(251,191,36,.3);border-radius:4px;padding:2px 7px'>PENDING</span>";
  if (val == null) return "<span style='color:var(--muted)'>&#8212;</span>";
  return "<span class='" + sc(val) + "' style='font-family:DM Mono,monospace'>" + val + "</span>";
}

function render() {
  const filtered = getFiltered();
  const total = filtered.length;
  const pages = Math.max(1, Math.ceil(total / pp));
  if (page > pages) page = pages;
  const start = (page - 1) * pp;
  const slice = filtered.slice(start, start + pp);

  const podiumSec = document.getElementById('podiumSec');
  if (view === 'analytics') {
    podiumSec.classList.remove('visible');
  } else if (sq && sq.trim() !== '') {
    podiumSec.classList.remove('visible');
    if (filtered.length === 1 && !filtered[0].pending) {
      renderSpotlight(filtered[0]);
      podiumSec.classList.add('visible');
    }
  } else {
    podiumSec.classList.add('visible');
    document.querySelector('#podiumSec .section-label').textContent = 'Top Performers 🏆';
    renderPodium(DATA.slice(0, 3));
  }

  // Show/hide Print Student Report button
  const psBtn = document.getElementById('printStudentBtn');
  psBtn.style.display = (filtered.length === 1 && sq.trim() !== '') ? 'flex' : 'none';

  const tbody = document.getElementById('tbody');
  tbody.innerHTML = '';
  document.getElementById('noRes').style.display = total === 0 ? 'block' : 'none';

  slice.forEach(r => {
    const isPending = r.pending === true;
    const fp = isPending ? 0 : Math.min(100, ((r.fds ?? 0) / MAX) * 100);
    const mp = isPending ? 0 : Math.min(100, ((r.ml  ?? 0) / MAX) * 100);
    const rk = r.rank === 1 ? 'g1' : r.rank === 2 ? 'g2' : r.rank === 3 ? 'g3' : '';
    const medal = r.rank === 1 ? '🥇 ' : r.rank === 2 ? '🥈 ' : r.rank === 3 ? '🥉 ' : '';
    const hasTie = DATA.filter(d => d.rank === r.rank).length > 1;
    const rankLabel = (hasTie ? '=' : '#') + r.rank;
    const avgDisp = isPending
      ? '<span style="font-size:.7rem;color:var(--yellow);font-weight:600;letter-spacing:.06em;background:rgba(251,191,36,.1);border:1px solid rgba(251,191,36,.3);border-radius:4px;padding:2px 7px">PENDING</span>'
      : `<span class="avg-val ${sc(r.avg)}">${r.avg}</span>`;
    const intDisp = isPending
      ? '<div class="int-wrap"><span class="idot y"></span><span class="ibadge ib-mod">Pending</span></div>'
      : `<div class="int-wrap"><span class="idot ${r.integ.cls}"></span><span class="ibadge ${r.integ.badge}">${r.integ.label}</span></div>`;
    const tr = document.createElement('tr');
    if (isPending) tr.style.opacity = '0.65';
    tr.innerHTML = `
      <td><span class="rank-cell ${rk}">${medal}${rankLabel}</span></td>
      <td class="name-cell">${r.name}<div class="name-sub">${r.roll}</div></td>
      <td><span class="group-dot">${r.group}</span></td>
      <td><div class="score-wrap">${pendingOrScore(r.fds, 1, isPending)}<div class="bar-bg"><div class="bar-fill" style="width:${fp.toFixed(1)}%;background:linear-gradient(90deg,#6c8aff,#a78bfa)"></div></div></div></td>
      <td><div class="score-wrap">${pendingOrScore(r.ml, 2, isPending)}<div class="bar-bg"><div class="bar-fill" style="width:${mp.toFixed(1)}%;background:linear-gradient(90deg,#34d399,#6c8aff)"></div></div></div></td>
      <td>${avgDisp}</td>
      <td>${intDisp}</td>`;
    tbody.appendChild(tr);
  });

  document.getElementById('pageInfo').textContent = `${start + 1}–${Math.min(start + pp, total)} of ${total}`;
  const pb = document.getElementById('pageBtns');
  pb.innerHTML = '';
  const btn = (lbl, pg, dis, act) => {
    const b = document.createElement('button');
    b.className = 'pbtn' + (act ? ' active' : '');
    b.textContent = lbl; b.disabled = dis;
    if (!dis) b.onclick = () => { page = pg; render(); };
    pb.appendChild(b);
  };
  btn('‹', page - 1, page === 1);
  const rng = [];
  for (let p = 1; p <= pages; p++) {
    if (p === 1 || p === pages || Math.abs(p - page) <= 2) rng.push(p);
    else if (rng[rng.length - 1] !== '…') rng.push('…');
  }
  rng.forEach(p => {
    if (p === '…') {
      const s = document.createElement('span');
      s.className = 'pbtn'; s.textContent = '…'; s.style.cursor = 'default';
      pb.appendChild(s);
    } else btn(p, p, false, p === page);
  });
  btn('›', page + 1, page === pages);
}

// ── PODIUM ───────────────────────────────────────────────────
function renderPodium(top) {
  const grid = document.getElementById('podiumGrid');
  grid.innerHTML = '';
  document.querySelector('#podiumSec .section-label').textContent = 'Top Performers 🏆';

  const rankGroups = [];
  let prevAvg = null, rankNum = 0;
  for (const r of DATA) {
    if (r.avg !== prevAvg) { rankNum++; prevAvg = r.avg; rankGroups.push({ rank: rankNum, avg: r.avg, students: [] }); }
    rankGroups[rankGroups.length - 1].students.push(r);
    if (rankGroups.length === 3 && rankGroups[rankGroups.length - 1].students.length > 1) break;
    if (rankGroups.length === 3 && rankGroups[2].students.length === 1) break;
  }
  const slots = rankGroups.slice(0, 3);
  const hasTie = slots[1] && slots[1].students.length > 1;

  if (hasTie) {
    grid.style.cssText = 'display:flex;flex-direction:column;align-items:center;gap:1rem;max-width:720px;margin:0 auto;';
    if (slots[0]) { const row1 = document.createElement('div'); row1.style.cssText = 'width:100%;max-width:280px;'; row1.appendChild(makeCard(slots[0].students[0], 0, false)); grid.appendChild(row1); }
    if (slots[1]) {
      const row2 = document.createElement('div');
      row2.style.cssText = 'display:flex;gap:1rem;justify-content:center;width:100%;';
      slots[1].students.forEach(s => { const wrap = document.createElement('div'); wrap.style.cssText = 'flex:1;max-width:240px;'; wrap.appendChild(makeTiedCard(s, 1)); row2.appendChild(wrap); });
      grid.appendChild(row2);
    }
    if (slots[2]) { const row3 = document.createElement('div'); row3.style.cssText = 'width:100%;max-width:240px;'; row3.appendChild(makeCard(slots[2].students[0], 2, false)); grid.appendChild(row3); }
  } else {
    grid.style.cssText = '';
    const order = [1, 0, 2];
    order.forEach(i => { if (!slots[i]) return; grid.appendChild(makeCard(slots[i].students[0], i, i === 0)); });
  }
}

function makeCard(r, slotIdx, isWinner) {
  const medals = ['🥇', '🥈', '🥉'];
  const rcls   = ['rank-1', 'rank-2', 'rank-3'];
  const scol   = ['var(--gold)', 'var(--silver)', 'var(--bronze)'];
  const d = document.createElement('div');
  d.className = 'podium-card ' + rcls[slotIdx];
  d.innerHTML = (isWinner ? '<div class="crown">👑</div>' : '')
    + '<div class="podium-medal">' + medals[slotIdx] + '</div>'
    + '<div class="podium-name">' + r.name + '</div>'
    + '<div class="podium-roll">' + r.roll + '</div>'
    + '<div class="podium-score" style="color:' + scol[slotIdx] + '">' + r.avg + '<span class="podium-score-sub"> /50</span></div>'
    + '<div class="podium-group">Group ' + r.group + '</div>';
  return d;
}

function makeTiedCard(r, slotIdx) {
  const medals = ['🥇', '🥈', '🥉'];
  const rcls   = ['rank-1', 'rank-2', 'rank-3'];
  const scol   = ['var(--gold)', 'var(--silver)', 'var(--bronze)'];
  const d = document.createElement('div');
  d.className = 'podium-card ' + rcls[slotIdx];
  d.innerHTML = '<div class="podium-medal">' + medals[slotIdx] + '</div>'
    + '<div style="position:absolute;top:8px;right:10px;font-size:.6rem;font-family:DM Mono,monospace;color:' + scol[slotIdx] + ';letter-spacing:.08em;opacity:.8;background:rgba(0,0,0,.3);padding:2px 6px;border-radius:4px">TIE</div>'
    + '<div class="podium-name">' + r.name + '</div>'
    + '<div class="podium-roll">' + r.roll + '</div>'
    + '<div class="podium-score" style="color:' + scol[slotIdx] + '">' + r.avg + '<span class="podium-score-sub"> /50</span></div>'
    + '<div class="podium-group">Group ' + r.group + '</div>';
  d.style.position = 'relative';
  return d;
}

function renderSpotlight(r) {
  const grid = document.getElementById('podiumGrid');
  grid.innerHTML = '';
  document.querySelector('#podiumSec .section-label').textContent = 'Student Spotlight';
  const rankEmoji = r.rank === 1 ? '🥇' : r.rank === 2 ? '🥈' : r.rank === 3 ? '🥉' : '';
  const card = document.createElement('div');
  card.style.cssText = 'grid-column:1/-1;max-width:400px;margin:0 auto;width:100%;';
  const fvd = r.fds != null ? r.fds : '--';
  const mvd = r.ml  != null ? r.ml  : '--';
  card.innerHTML = '<div class="podium-card rank-1" style="padding:1.8rem 1.5rem;border-color:rgba(108,138,255,.35);">'
    + '<div style="font-size:1.8rem;margin-bottom:.6rem">' + (rankEmoji || '🔎') + '</div>'
    + '<div class="podium-name" style="font-size:1.05rem">' + r.name + '</div>'
    + '<div class="podium-roll">' + r.roll + ' · Group ' + r.group + '</div>'
    + '<div style="display:flex;justify-content:center;gap:1.5rem;margin:1rem 0 .6rem;flex-wrap:wrap;">'
      + '<div style="text-align:center"><div style="font-size:.63rem;font-family:DM Mono,monospace;letter-spacing:.1em;text-transform:uppercase;color:var(--muted);margin-bottom:.3rem">FDS</div>'
      + '<div class="' + sc(r.fds ?? 0) + '" style="font-family:Syne,sans-serif;font-size:1.5rem;font-weight:800">' + fvd + '</div></div>'
      + '<div style="width:1px;background:var(--border2)"></div>'
      + '<div style="text-align:center"><div style="font-size:.63rem;font-family:DM Mono,monospace;letter-spacing:.1em;text-transform:uppercase;color:var(--muted);margin-bottom:.3rem">ML &amp; EDA</div>'
      + '<div class="' + sc(r.ml ?? 0) + '" style="font-family:Syne,sans-serif;font-size:1.5rem;font-weight:800">' + mvd + '</div></div>'
      + '<div style="width:1px;background:var(--border2)"></div>'
      + '<div style="text-align:center"><div style="font-size:.63rem;font-family:DM Mono,monospace;letter-spacing:.1em;text-transform:uppercase;color:var(--muted);margin-bottom:.3rem">Average</div>'
      + '<div class="' + sc(r.avg) + '" style="font-family:Syne,sans-serif;font-size:1.5rem;font-weight:800">' + r.avg + '</div></div>'
    + '</div>'
    + '<div style="margin-top:.4rem;display:flex;align-items:center;justify-content:center;gap:.6rem;flex-wrap:wrap;">'
      + '<span class="ibadge ' + r.integ.badge + '">' + r.integ.label + '</span>'
      + '<span style="font-size:.72rem;color:var(--muted2)">Rank #' + r.rank + ' of ' + DATA.length + '</span>'
    + '</div></div>';
  grid.appendChild(card);
}

// ── ANALYTICS ────────────────────────────────────────────────
function renderAnalytics() {
  if (vmPublic) return; // blocked in public mode

  const valid2 = DATA.filter(r => r.avg > 0);
  const avgA = (valid2.reduce((a, r) => a + r.avg, 0) / valid2.length).toFixed(1);
  const fdsV = DATA.filter(r => r.fds != null && r.fds > 0);
  const mlV  = DATA.filter(r => r.ml  != null && r.ml  > 0);
  const avgF = (fdsV.reduce((a, r) => a + r.fds, 0) / fdsV.length).toFixed(1);
  const avgM = (mlV.reduce((a, r) => a + r.ml,  0) / mlV.length).toFixed(1);
  const top  = DATA[0];
  const pass = DATA.filter(r => r.avg >= 25).length;

  document.getElementById('analyticsGrid').innerHTML = `
    <div class="ac"><div class="ac-lbl">Batch Average</div><div class="ac-val" style="color:var(--accent)">${avgA}</div><div class="ac-sub">overall avg out of 50</div></div>
    <div class="ac"><div class="ac-lbl">FDS Average</div><div class="ac-val" style="color:var(--accent2)">${avgF}</div><div class="ac-sub">Foundations of Data Science</div></div>
    <div class="ac"><div class="ac-lbl">ML &amp; EDA Average</div><div class="ac-val" style="color:var(--green)">${avgM}</div><div class="ac-sub">ML &amp; Advanced EDA</div></div>
    <div class="ac"><div class="ac-lbl">Top Scorer</div><div class="ac-val" style="font-size:1rem;color:var(--gold);line-height:1.3">${top.name}</div><div class="ac-sub">${top.avg} avg · Group ${top.group}</div></div>
    <div class="ac"><div class="ac-lbl">Total Students</div><div class="ac-val">${DATA.length}</div><div class="ac-sub">${pass} students above 25 avg</div></div>
    <div class="ac"><div class="ac-lbl">Groups</div><div class="ac-val">${groups.length}</div><div class="ac-sub">A through K</div></div>`;

  const bands = [
    { l: 'Excellent (43–50)', min: 43, max: 50, c: 'var(--green)' },
    { l: 'Good (35–42)',       min: 35, max: 42, c: 'var(--accent)' },
    { l: 'Average (25–34)',    min: 25, max: 34, c: 'var(--yellow)' },
    { l: 'Low (10–24)',        min: 10, max: 24, c: 'var(--orange)' },
    { l: 'Zero / Absent',      min: -1, max: -1, c: 'var(--red)' },
  ];
  document.getElementById('distRows').innerHTML = bands.map(b => {
    const cnt = b.min === -1 ? DATA.filter(r => r.avg === 0).length : DATA.filter(r => r.avg >= b.min && r.avg <= b.max).length;
    const p = (cnt / DATA.length * 100).toFixed(0);
    return `<div class="drow"><span class="dlbl">${b.l}</span><div class="dbar"><div class="dfill" style="width:${p}%;background:${b.c}"></div></div><span class="dcnt">${cnt}</span></div>`;
  }).join('');

  const icnt = { Consistent: 0, 'Minor gap': 0, 'Notable gap': 0, 'Large gap': 0, 'Absent': 0, 'Incomplete': 0 };
  DATA.forEach(r => { const lbl = r.integ.label; if (icnt[lbl] !== undefined) icnt[lbl]++; });
  document.getElementById('intRows').innerHTML = `
    <div class="drow"><span class="dlbl">Consistent</span><div class="dbar"><div class="dfill" style="width:${(icnt['Consistent']/DATA.length*100).toFixed(0)}%;background:var(--green)"></div></div><span class="dcnt">${icnt['Consistent']}</span></div>
    <div class="drow"><span class="dlbl">Minor gap</span><div class="dbar"><div class="dfill" style="width:${(icnt['Minor gap']/DATA.length*100).toFixed(0)}%;background:var(--yellow)"></div></div><span class="dcnt">${icnt['Minor gap']}</span></div>
    <div class="drow"><span class="dlbl">Notable gap</span><div class="dbar"><div class="dfill" style="width:${(icnt['Notable gap']/DATA.length*100).toFixed(0)}%;background:var(--orange)"></div></div><span class="dcnt">${icnt['Notable gap']}</span></div>
    <div class="drow"><span class="dlbl">Large gap</span><div class="dbar"><div class="dfill" style="width:${(icnt['Large gap']/DATA.length*100).toFixed(0)}%;background:var(--red)"></div></div><span class="dcnt">${icnt['Large gap']}</span></div>
    <div class="drow"><span class="dlbl">Incomplete/Absent</span><div class="dbar"><div class="dfill" style="width:${(((icnt['Incomplete']||0)+(icnt['Absent']||0))/DATA.length*100).toFixed(0)}%;background:var(--red)"></div></div><span class="dcnt">${(icnt['Incomplete']||0)+(icnt['Absent']||0)}</span></div>`;

  const gb = document.getElementById('groupBody');
  gb.innerHTML = '';
  groups.forEach(g => {
    const gd   = DATA.filter(r => r.group === g);
    const gAvg = (gd.reduce((a, r) => a + r.avg, 0) / gd.length).toFixed(1);
    const gF   = gd.filter(r => r.fds != null);
    const gM   = gd.filter(r => r.ml  != null);
    const gFa  = gF.length ? (gF.reduce((a, r) => a + r.fds, 0) / gF.length).toFixed(1) : '—';
    const gMa  = gM.length ? (gM.reduce((a, r) => a + r.ml,  0) / gM.length).toFixed(1) : '—';
    const topG = gd.slice().sort((a, b) => b.avg - a.avg)[0];
    const tr = document.createElement('tr');
    tr.innerHTML = `<td><span class="group-dot">${g}</span></td>
      <td style="font-family:'DM Mono',monospace;color:var(--muted2)">${gd.length}</td>
      <td class="${sc(+gFa)}" style="font-family:'DM Mono',monospace">${gFa}</td>
      <td class="${sc(+gMa)}" style="font-family:'DM Mono',monospace">${gMa}</td>
      <td class="${sc(+gAvg)}" style="font-family:'DM Mono',monospace;font-weight:600">${gAvg}</td>
      <td style="font-size:.8rem">${topG.name} <span style="font-family:'DM Mono',monospace;color:var(--muted);font-size:.75rem">${topG.avg}</span></td>`;
    gb.appendChild(tr);
  });
}

// ═════════════════════════════════════════════════════════════
//  PRINT / EXPORT FEATURES
// ═════════════════════════════════════════════════════════════

/**
 * Build a filter description string for print headers.
 */
function buildFilterDesc() {
  const parts = [];
  if (sq)  parts.push(`Search: "${sq}"`);
  if (gq)  parts.push(`Group: ${gq}`);
  if (view !== 'overall') parts.push(`View: ${view.toUpperCase()}`);
  const colLabel = { rank: 'Rank', avg: 'Average', fds: 'FDS', ml: 'ML & EDA', name: 'Name', group: 'Group' };
  parts.push(`Sort: ${colLabel[sortCol] || sortCol} ${sortD === 1 ? '↓' : '↑'}`);
  return parts.length ? parts.join('   ·   ') : 'All students';
}

/**
 * Build a complete HTML table from a given array of student records.
 */
function buildPrintTable(rows) {
  const colFDS = (view === 'ml') ? 'display:none' : '';
  const colML  = (view === 'fds') ? 'display:none' : '';

  const tRows = rows.map(r => {
    const isPending = r.pending === true;
    const rk = r.rank === 1 ? 'g1' : r.rank === 2 ? 'g2' : r.rank === 3 ? 'g3' : '';
    const hasTie = DATA.filter(d => d.rank === r.rank).length > 1;
    const rankLabel = (hasTie ? '=' : '#') + r.rank;
    const fdsVal = isPending ? 'PENDING' : (r.fds ?? '—');
    const mlVal  = isPending ? 'PENDING' : (r.ml  ?? '—');
    const avgVal = isPending ? 'PENDING' : r.avg;
    return `<tr>
      <td class="rank-cell ${rk}" style="font-family:monospace">${rankLabel}</td>
      <td style="font-weight:500">${r.name}<br><small style="font-family:monospace;color:#666">${r.roll}</small></td>
      <td style="text-align:center">${r.group}</td>
      <td style="${colFDS};font-family:monospace" class="${sc(r.fds??0)}">${fdsVal}</td>
      <td style="${colML};font-family:monospace"  class="${sc(r.ml??0)}">${mlVal}</td>
      <td style="font-family:monospace;font-weight:700" class="${sc(r.avg)}">${avgVal}</td>
      <td><span class="ibadge ${r.integ.badge}">${r.integ.label}</span></td>
    </tr>`;
  }).join('');

  return `<table style="width:100%;border-collapse:collapse;font-size:9pt">
    <thead>
      <tr style="background:#eef0f8">
        <th style="padding:5pt 6pt;border:0.5pt solid #bbb;font-family:monospace;font-size:7pt">RANK</th>
        <th style="padding:5pt 6pt;border:0.5pt solid #bbb;font-size:7pt">STUDENT</th>
        <th style="padding:5pt 6pt;border:0.5pt solid #bbb;font-size:7pt">GRP</th>
        <th style="padding:5pt 6pt;border:0.5pt solid #bbb;font-family:monospace;font-size:7pt;${colFDS}">FDS /50</th>
        <th style="padding:5pt 6pt;border:0.5pt solid #bbb;font-family:monospace;font-size:7pt;${colML}">ML &amp; EDA /50</th>
        <th style="padding:5pt 6pt;border:0.5pt solid #bbb;font-family:monospace;font-size:7pt">AVG</th>
        <th style="padding:5pt 6pt;border:0.5pt solid #bbb;font-size:7pt">INTEGRITY</th>
      </tr>
    </thead>
    <tbody>${tRows}</tbody>
  </table>`;
}

/**
 * Print header HTML (logo + title + meta block).
 */
function buildPrintHeader(filterDesc, resultCount) {
  const dt = fmtDatetime();
  return `
  <div style="display:flex;align-items:center;gap:14pt;padding-bottom:10pt;border-bottom:2pt solid #333;margin-bottom:10pt">
    <img src="${LOGO_URL}" style="width:48pt;height:48pt;border-radius:8pt;object-fit:contain;border:1pt solid #ddd" />
    <div>
      <div style="font-family:'Syne',sans-serif;font-size:16pt;font-weight:800;color:#111">${COURSE_TITLE}</div>
      <div style="font-size:8.5pt;color:#555;margin-top:3pt">${INSTITUTION} · ${BATCH}</div>
    </div>
  </div>
  <div style="font-size:8pt;color:#555;margin-bottom:8pt;line-height:1.7;border-bottom:0.5pt solid #ddd;padding-bottom:7pt">
    <strong>Generated:</strong> ${dt} &nbsp;·&nbsp;
    <strong>Filters:</strong> ${filterDesc} &nbsp;·&nbsp;
    <strong>Results:</strong> ${resultCount} student${resultCount !== 1 ? 's' : ''}
  </div>`;
}

/**
 * Open a print window with given HTML content.
 */
function openPrintWindow(bodyContent, title) {
  const w = window.open('', '_blank', 'width=900,height=700');
  w.document.write(`<!DOCTYPE html>
<html>
<head>
<meta charset="UTF-8"/>
<title>${title}</title>
<link href="https://fonts.googleapis.com/css2?family=Syne:wght@700;800&family=DM+Mono:wght@400;500&family=DM+Sans:wght@300;400;500&display=swap" rel="stylesheet"/>
<style>
  *{box-sizing:border-box;margin:0;padding:0;}
  body{font-family:'DM Sans',sans-serif;color:#111;background:#fff;padding:18pt 20pt;font-size:9.5pt;-webkit-print-color-adjust:exact;print-color-adjust:exact;}
  table{width:100%;border-collapse:collapse;}
  th{background:#eef0f8!important;padding:5pt 6pt;border:0.5pt solid #bbb;text-align:left;font-size:7pt;font-family:'DM Mono',monospace;letter-spacing:.06em;text-transform:uppercase;}
  td{padding:5pt 6pt;border:0.5pt solid #ddd;vertical-align:middle;}
  tbody tr:nth-child(even) td{background:#f8f9fc;}
  .s-ex{color:#059669!important;} .s-go{color:#3b5fe0!important;} .s-av{color:#b45309!important;} .s-lo{color:#c2410c!important;} .s-zr{color:#dc2626!important;}
  .rank-cell.g1{color:#b07d10!important;} .rank-cell.g2{color:#64748b!important;} .rank-cell.g3{color:#9a5c20!important;}
  .ibadge{font-size:7pt;padding:1.5pt 5pt;border-radius:10pt;border:0.5pt solid #aaa;white-space:nowrap;}
  .ib-low{color:#059669;} .ib-mod{color:#b45309;} .ib-hi{color:#c2410c;} .ib-cr{color:#dc2626;}
  thead{display:table-header-group;}
  tr{page-break-inside:avoid;}
  @media print{body{padding:10pt 12pt;}}
</style>
</head>
<body>
${bodyContent}
<div style="margin-top:14pt;font-size:7.5pt;color:#aaa;text-align:center;border-top:0.5pt solid #ddd;padding-top:6pt">
  ${INSTITUTION} · ${BATCH} · Confidential — for internal use only
</div>
</body>
</html>`);
  w.document.close();
  w.focus();
  setTimeout(() => { w.print(); }, 600);
}

// ── A. Print Current Page ────────────────────────────────────
function printCurrentPage() {
  const filtered = getFiltered();
  const total = filtered.length;
  const pages = Math.max(1, Math.ceil(total / pp));
  const clampedPage = Math.min(page, pages);
  const start = (clampedPage - 1) * pp;
  const slice = filtered.slice(start, start + pp);

  const filterDesc = buildFilterDesc() + `   ·   Page ${clampedPage} of ${pages}`;
  const header = buildPrintHeader(filterDesc, slice.length);
  const tbl = buildPrintTable(slice);

  openPrintWindow(header + tbl, `Leaderboard – Page ${clampedPage}`);
}

// ── B. Print All Filtered Results ───────────────────────────
function printAllFiltered() {
  const filtered = getFiltered();
  if (filtered.length === 0) { alert('No results to print with current filters.'); return; }

  const filterDesc = buildFilterDesc();
  const header = buildPrintHeader(filterDesc, filtered.length);
  const tbl = buildPrintTable(filtered);

  openPrintWindow(header + tbl, `Leaderboard – All Filtered Results`);
}

// ── C. Individual Student Report ────────────────────────────
function printStudentReport() {
  const filtered = getFiltered();
  if (filtered.length !== 1) return;
  const r = filtered[0];

  const rankEmoji = r.rank === 1 ? '🥇' : r.rank === 2 ? '🥈' : r.rank === 3 ? '🥉' : '';
  const rankLabel = rankEmoji ? rankEmoji + ' #' + r.rank : '#' + r.rank;
  const hasTie = DATA.filter(d => d.rank === r.rank).length > 1;
  const rankDisp = (hasTie ? 'Tied ' : '') + rankLabel + ' of ' + DATA.length;

  const fdsVal = r.fds != null ? r.fds : '—';
  const mlVal  = r.ml  != null ? r.ml  : '—';
  const dt = fmtDatetime();

  // Score band label
  const band = r.avg >= 43 ? 'Excellent' : r.avg >= 35 ? 'Good' : r.avg >= 25 ? 'Average' : r.avg > 0 ? 'Below Average' : 'Zero / Absent';
  const bandColor = r.avg >= 43 ? '#059669' : r.avg >= 35 ? '#3b5fe0' : r.avg >= 25 ? '#b45309' : '#dc2626';

  // Percentile
  const above = DATA.filter(d => d.avg < r.avg).length;
  const pct = Math.round((above / DATA.length) * 100);

  const content = `
  <!-- Header -->
  <div style="display:flex;align-items:center;gap:16pt;padding-bottom:10pt;border-bottom:2pt solid #333;margin-bottom:14pt">
    <img src="${LOGO_URL}" style="width:52pt;height:52pt;border-radius:8pt;object-fit:contain;border:1pt solid #ddd" />
    <div>
      <div style="font-size:8pt;color:#888;letter-spacing:.08em;text-transform:uppercase;font-family:'DM Mono',monospace;margin-bottom:3pt">Student Performance Report</div>
      <div style="font-family:'Syne',sans-serif;font-size:15pt;font-weight:800;color:#111">${COURSE_TITLE}</div>
      <div style="font-size:8.5pt;color:#555;margin-top:2pt">${INSTITUTION} · ${BATCH}</div>
    </div>
    <div style="margin-left:auto;text-align:right">
      <div style="font-size:7.5pt;color:#aaa">Generated</div>
      <div style="font-family:'DM Mono',monospace;font-size:8pt;color:#555">${dt}</div>
      <div style="margin-top:4pt;font-size:7.5pt;color:#aaa">Confidential</div>
    </div>
  </div>

  <!-- Student info -->
  <div style="display:grid;grid-template-columns:1fr 1fr;gap:12pt;margin-bottom:14pt">
    <div style="background:#f5f7fc;border-radius:8pt;padding:12pt;border:0.5pt solid #ddd">
      <div style="font-size:7pt;font-family:'DM Mono',monospace;letter-spacing:.1em;text-transform:uppercase;color:#888;margin-bottom:5pt">Student Information</div>
      <div style="font-family:'Syne',sans-serif;font-size:13pt;font-weight:800;color:#111;margin-bottom:4pt">${r.name}</div>
      <div style="font-family:'DM Mono',monospace;font-size:8.5pt;color:#555;margin-bottom:3pt">${r.roll}</div>
      <div style="font-size:8.5pt;color:#555">Group <strong>${r.group}</strong></div>
    </div>
    <div style="background:#f5f7fc;border-radius:8pt;padding:12pt;border:0.5pt solid #ddd">
      <div style="font-size:7pt;font-family:'DM Mono',monospace;letter-spacing:.1em;text-transform:uppercase;color:#888;margin-bottom:5pt">Overall Standing</div>
      <div style="font-family:'Syne',sans-serif;font-size:22pt;font-weight:800;color:${bandColor};margin-bottom:3pt">${r.avg} <span style="font-size:10pt;font-weight:400;color:#888">/ 50</span></div>
      <div style="font-size:8.5pt;color:#555;margin-bottom:3pt">Rank: <strong>${rankDisp}</strong></div>
      <div style="font-size:8pt;color:#888">Top ${100 - pct}% of batch &nbsp;·&nbsp; <span style="color:${bandColor}">${band}</span></div>
    </div>
  </div>

  <!-- Scores -->
  <div style="display:grid;grid-template-columns:1fr 1fr 1fr;gap:10pt;margin-bottom:14pt">
    <div style="background:#fff;border:0.5pt solid #ddd;border-radius:6pt;padding:10pt;text-align:center">
      <div style="font-size:7pt;font-family:'DM Mono',monospace;letter-spacing:.1em;text-transform:uppercase;color:#888;margin-bottom:6pt">FDS Score</div>
      <div style="font-family:'Syne',sans-serif;font-size:20pt;font-weight:800" class="${sc(r.fds??0)}" style="color:${r.fds>=43?'#059669':r.fds>=35?'#3b5fe0':r.fds>=25?'#b45309':'#dc2626'}">${fdsVal}</div>
      <div style="font-size:7.5pt;color:#aaa;margin-top:3pt">Foundations of Data Science</div>
      ${r.fds != null ? `<div style="margin-top:6pt;height:4pt;background:#eee;border-radius:2pt;overflow:hidden"><div style="height:100%;width:${(r.fds/50*100).toFixed(0)}%;background:#6c8aff;border-radius:2pt"></div></div>` : ''}
    </div>
    <div style="background:#fff;border:0.5pt solid #ddd;border-radius:6pt;padding:10pt;text-align:center">
      <div style="font-size:7pt;font-family:'DM Mono',monospace;letter-spacing:.1em;text-transform:uppercase;color:#888;margin-bottom:6pt">ML &amp; EDA Score</div>
      <div style="font-family:'Syne',sans-serif;font-size:20pt;font-weight:800;color:${r.ml>=43?'#059669':r.ml>=35?'#3b5fe0':r.ml>=25?'#b45309':'#dc2626'}">${mlVal}</div>
      <div style="font-size:7.5pt;color:#aaa;margin-top:3pt">ML &amp; Advanced EDA</div>
      ${r.ml != null ? `<div style="margin-top:6pt;height:4pt;background:#eee;border-radius:2pt;overflow:hidden"><div style="height:100%;width:${(r.ml/50*100).toFixed(0)}%;background:#34d399;border-radius:2pt"></div></div>` : ''}
    </div>
    <div style="background:#fff;border:0.5pt solid #ddd;border-radius:6pt;padding:10pt;text-align:center">
      <div style="font-size:7pt;font-family:'DM Mono',monospace;letter-spacing:.1em;text-transform:uppercase;color:#888;margin-bottom:6pt">Average Score</div>
      <div style="font-family:'Syne',sans-serif;font-size:20pt;font-weight:800;color:${bandColor}">${r.avg}</div>
      <div style="font-size:7.5pt;color:#aaa;margin-top:3pt">Combined Average</div>
      <div style="margin-top:6pt;height:4pt;background:#eee;border-radius:2pt;overflow:hidden"><div style="height:100%;width:${(r.avg/50*100).toFixed(0)}%;background:${bandColor};border-radius:2pt"></div></div>
    </div>
  </div>

  <!-- Integrity + Group context -->
  <div style="display:grid;grid-template-columns:1fr 1fr;gap:10pt;margin-bottom:14pt">
    <div style="background:#fff;border:0.5pt solid #ddd;border-radius:6pt;padding:10pt">
      <div style="font-size:7pt;font-family:'DM Mono',monospace;letter-spacing:.1em;text-transform:uppercase;color:#888;margin-bottom:8pt">Integrity Status</div>
      <div style="display:flex;align-items:center;gap:7pt">
        <span class="ibadge ${r.integ.badge}" style="font-size:9pt;padding:3pt 10pt">${r.integ.label}</span>
        <span style="font-size:8pt;color:#666">Score consistency indicator</span>
      </div>
      ${r.fds != null && r.ml != null ? `<div style="font-size:8pt;color:#888;margin-top:6pt">Score difference: ${Math.abs(r.fds - r.ml)} pts (FDS vs ML&amp;EDA)</div>` : ''}
    </div>
    <div style="background:#fff;border:0.5pt solid #ddd;border-radius:6pt;padding:10pt">
      <div style="font-size:7pt;font-family:'DM Mono',monospace;letter-spacing:.1em;text-transform:uppercase;color:#888;margin-bottom:8pt">Group Context (Group ${r.group})</div>
      ${(()=>{
        const gd = DATA.filter(x => x.group === r.group);
        const gAvg = (gd.reduce((a,x)=>a+x.avg,0)/gd.length).toFixed(1);
        const gRank = gd.slice().sort((a,b)=>b.avg-a.avg).findIndex(x=>x.roll===r.roll)+1;
        return `<div style="font-size:8pt;color:#555">Group avg: <strong>${gAvg}</strong> · Your rank in group: <strong>#${gRank} of ${gd.length}</strong></div>`;
      })()}
    </div>
  </div>

  <!-- Footer note -->
  <div style="border-top:0.5pt solid #ddd;padding-top:8pt;font-size:7.5pt;color:#aaa;line-height:1.6">
    This report is generated from the official ${INSTITUTION} ${BATCH} Data Science Assessment records.
    Scores are out of 50 for each assessment. The integrity indicator reflects score consistency across both assessments.
    For queries, please contact the Data Science faculty.
  </div>`;

  openPrintWindow(content, `Student Report – ${r.name}`);
}

// ── BOOT ─────────────────────────────────────────────────────
initData();
