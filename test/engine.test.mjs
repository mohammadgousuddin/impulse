// Tests for the scoring engine at the heart of Impulse — score(), convene(),
// and admin.html's independent explain() — run against the real source files,
// not a reimplementation, so a change to the shipped formula is what gets
// tested. Uses only Node built-ins (node:test, node:vm): no dependencies,
// consistent with the project's own zero-dependency philosophy.
//
// Run with: node --test test/

import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import path from 'node:path';
import vm from 'node:vm';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const root = path.join(__dirname, '..');

function slice(src, startMarker, endMarker) {
  const s = src.indexOf(startMarker);
  if (s === -1) throw new Error('start marker not found: ' + startMarker);
  const e = src.indexOf(endMarker, s);
  if (e === -1) throw new Error('end marker not found: ' + endMarker);
  return src.slice(s, e);
}

// Pulls just the pure scoring logic out of index.html — the eight threads,
// the three-door formulas (score), and the Council (convene) — skipping the
// canvas/DOM-driven sections on either side of it entirely.
function loadGameEngine() {
  const html = readFileSync(path.join(root, 'index.html'), 'utf8');
  const chunk = slice(html, '/* ── 1. THE THREADS', '/* ── 5. RENDER');
  const sandbox = { document: { getElementById: () => null }, console };
  vm.createContext(sandbox);
  vm.runInContext(
    chunk + '\nvar __exp = { score, convene, S, clamp, DOOR, THREADS, failure, theAsk, Q, MIRROR, INSTRUMENT_VERSION, HIST_Q, HIST_SKIP, histClean };',
    sandbox,
    { filename: 'index.html (extracted engine)' }
  );
  return sandbox.__exp;
}

// Pulls admin.html's independent "explain()" — a deliberately separate,
// decomposed reimplementation of the same formula, used to show its
// arithmetic in the dashboard's drill-down view.
function loadAdminEngine() {
  const html = readFileSync(path.join(root, 'admin.html'), 'utf8');
  const chunk = slice(
    html,
    'const clamp=(v,a=0,b=100)=>Math.max(a,Math.min(b,v));',
    '/* ── storage ── */'
  );
  const sandbox = { console };
  vm.createContext(sandbox);
  vm.runInContext(
    chunk + '\nvar __exp = { explain, clamp, THREADS, DOORC, DOORN };',
    sandbox,
    { filename: 'admin.html (extracted engine)' }
  );
  return sandbox.__exp;
}

function freshTraits(overrides) {
  return Object.assign(
    { AUT: 50, KIN: 50, ANX: 40, AVO: 40, AMB: 50, REG: 50, PRS: 0, RDY: 50 },
    overrides
  );
}

test('score(): the three doors always normalise to ~100%', () => {
  const { score, S } = loadGameEngine();
  Object.assign(S.T, freshTraits({ AUT: 70, KIN: 30, AMB: 60, REG: 60 }));
  const r = score();
  const sum = r.pct.love + r.pct.arranged + r.pct.bridge;
  assert.ok(Math.abs(sum - 100) < 1e-6, `door shares should sum to 100, got ${sum}`);
});

test('score(): high self-authorship + low kinship leans toward the Chosen', () => {
  const { score, S } = loadGameEngine();
  Object.assign(S.T, freshTraits({ AUT: 90, KIN: 15, AMB: 70, REG: 70, PRS: 5 }));
  const r = score();
  assert.equal(r.rank[0], 'love');
});

test('score(): high kinship + low self-authorship leans toward the Given', () => {
  const { score, S } = loadGameEngine();
  Object.assign(S.T, freshTraits({ AUT: 15, KIN: 90, AMB: 20, REG: 20, PRS: 5 }));
  const r = score();
  assert.equal(r.rank[0], 'arranged');
});

test('score(): high self-authorship AND high kinship, held together, favors the Bridge', () => {
  const { score, S } = loadGameEngine();
  Object.assign(S.T, freshTraits({ AUT: 75, KIN: 75, AMB: 70, REG: 50, PRS: 5 }));
  const r = score();
  assert.equal(r.rank[0], 'bridge');
});

test('score(): confidence label matches the documented gap thresholds (Clear >14, Leaning 6-14, Split <6)', () => {
  const { score, S } = loadGameEngine();
  Object.assign(S.T, freshTraits());
  const r = score();
  if (r.gap > 14) assert.equal(r.conf, 'Clear');
  else if (r.gap > 6) assert.equal(r.conf, 'Leaning');
  else assert.equal(r.conf, 'Split');
});

test('score(): inherited pressure taxes love and bridge but never arranged, so arranged\'s share rises as it climbs', () => {
  const { score, S } = loadGameEngine();
  Object.assign(S.T, freshTraits({ AUT: 60, KIN: 40, PRS: 0 }));
  const base = score();
  Object.assign(S.T, freshTraits({ AUT: 60, KIN: 40, PRS: 80 }));
  const taxed = score();
  // arranged's raw score is untouched by PRS while love's and bridge's both
  // fall, so — regardless of how the three shares interact — arranged's
  // normalised share must strictly increase.
  assert.ok(
    taxed.pct.arranged > base.pct.arranged,
    `arranged's share should rise as inherited pressure rises (untaxed door), got ${base.pct.arranged} -> ${taxed.pct.arranged}`
  );
});

test('convene(): Readiness vetoes the verdict below the 45 gate', () => {
  const { score, convene, S } = loadGameEngine();
  Object.assign(S.T, freshTraits({ AUT: 70, KIN: 30, AMB: 60, REG: 60, RDY: 30 }));
  const C = convene(score());
  assert.equal(C.vetoed, true);
  assert.equal(C.reports.find(a => a.id === 'readiness').veto, true);
});

test('convene(): readiness above the gate does not veto', () => {
  const { score, convene, S } = loadGameEngine();
  Object.assign(S.T, freshTraits({ AUT: 70, KIN: 30, AMB: 60, REG: 60, RDY: 80 }));
  const C = convene(score());
  assert.equal(C.vetoed, false);
});

test('convene(): every agent report carries a relevance, and readiness is always seated', () => {
  const { score, convene, S } = loadGameEngine();
  Object.assign(S.T, freshTraits({ AUT: 55, KIN: 45, RDY: 80 }));
  const C = convene(score());
  assert.equal(C.reports.length, 5);
  for (const a of C.reports) {
    assert.ok(Number.isFinite(a.rel), `${a.id} should report a numeric relevance`);
  }
  assert.equal(C.reports.find(a => a.id === 'readiness').seated, true);
});

test('engine parity: admin.html\'s explain() reproduces index.html\'s score() exactly', () => {
  const game = loadGameEngine();
  const admin = loadAdminEngine();
  const T = { AUT: 62, KIN: 41, ANX: 35, AVO: 48, AMB: 57, REG: 44, PRS: 22, RDY: 68 };
  Object.assign(game.S.T, T);
  const r = game.score();
  const ex = admin.explain(T, game.INSTRUMENT_VERSION);
  for (const door of ['love', 'arranged', 'bridge']) {
    assert.ok(
      Math.abs(r.pct[door] - ex.pct[door]) < 1e-9,
      `${door} share drifted between index.html and admin.html: game=${r.pct[door]} admin=${ex.pct[door]}`
    );
  }
});

// ── Calibration (instrument v2.0) ─────────────────────────────────────────
// These tests guard the item-to-trait table itself. An audit of v1 found
// regret fed by only four items, readiness moved by every item, and 18 of 20
// scenarios moving three or more traits at once. v2 fixed that; these keep
// it fixed.

const SCORED = ['AUT', 'KIN', 'ANX', 'AVO', 'AMB', 'REG', 'RDY'];
const START = { AUT: 50, KIN: 50, ANX: 40, AVO: 40, AMB: 50, REG: 50, RDY: 50 };

function traitsMovedBy(q) {
  const moved = new Set();
  for (const o of q.o) for (const k of Object.keys(o.w || {})) if (SCORED.includes(k)) moved.add(k);
  return moved;
}

test('calibration: no scenario moves more than two traits', () => {
  const { Q } = loadGameEngine();
  for (const q of Q) {
    const n = traitsMovedBy(q).size;
    assert.ok(n <= 2, `"${q.t.slice(0, 50)}…" moves ${n} traits`);
  }
});

test('calibration: readiness is moved only by its own items in Chapter VI', () => {
  const { Q } = loadGameEngine();
  for (const q of Q) {
    if (traitsMovedBy(q).has('RDY')) {
      assert.equal(q.ch, 5, `"${q.t.slice(0, 50)}…" moves RDY outside Chapter VI`);
      assert.equal(traitsMovedBy(q).size, 1, 'a readiness item should move readiness only');
    }
  }
});

test('calibration: every scored trait is fed by at least four scenarios', () => {
  const { Q } = loadGameEngine();
  for (const k of SCORED) {
    const n = Q.filter(q => traitsMovedBy(q).has(k)).length;
    assert.ok(n >= 4, `${k} is fed by only ${n} scenarios`);
  }
});

test('calibration: each trait can reach both ends of the scale from its starting value', () => {
  const { Q } = loadGameEngine();
  for (const k of SCORED) {
    let up = 0, down = 0;
    for (const q of Q) {
      const vals = q.o.map(o => (o.w && o.w[k]) || 0);
      up += Math.max(0, ...vals);
      down += Math.min(0, ...vals);
    }
    assert.ok(START[k] + up >= 85, `${k} tops out at ${START[k] + up}`);
    assert.ok(START[k] + down <= 15, `${k} bottoms out at ${START[k] + down}`);
  }
});

test('calibration: the Mirror measures the gap only, and acceptance items carry no weights', () => {
  const { Q, MIRROR, INSTRUMENT_VERSION } = loadGameEngine();
  assert.equal(INSTRUMENT_VERSION, '3.1');
  assert.equal(MIRROR.length, 6);
  for (const m of MIRROR) assert.equal(m.w, undefined, 'a Mirror item should not move any trait directly');
  const acc = Q.filter(q => q.acc);
  assert.equal(acc.length, 2);
  for (const q of acc) {
    assert.equal(traitsMovedBy(q).size, 0, 'acceptance is recorded, never scored');
    for (const o of q.o) assert.ok(Number.isInteger(o.v) && o.v >= 0 && o.v <= 3);
  }
});


// ── The two views: the 3D world (default) and the classic questions ─────
// Both live in index.html and share one engine. The 3D world must answer,
// record the Mirror and save exactly as the classic view does, and a switch
// must resume the same reading at the first unanswered item.

const html = () => readFileSync(path.join(root, 'index.html'), 'utf8');

test('two views: the 3D world answers, records the Mirror and saves like the classic view', () => {
  const h = html();
  const world = slice(h, 'const W3D = (()=>{', '/* ═══════════════════════════════════════════════════════════════\n   THE SWITCH');
  const bare = s => s.replace(/\s+/g, '');
  for (const line of ['apply(o.w);', 'if(q.acc) S.acc[q.acc]=o.v;', 'S.answers.push({q:q.t, a:o.t});', 'answered++; progress();',
                      'S.T.PRS=clamp(avg*1.55);', 'S.coh=clamp(S.coh-S.T.PRS*0.28);', 'saveRecord(r,f,C)'])
    assert.ok(bare(world).includes(bare(line)), '3D world is missing: ' + line);
  assert.ok(bare(h).includes(bare('S.T.PRS = clamp(avg*1.55);')), 'classic Mirror formula changed');
  assert.ok(!/saveRecord3D|function saveRecord\(/.test(world), 'the 3D world must save through the shared saveRecord()');
  assert.ok(h.includes('v:INSTRUMENT_VERSION, src:PLAY_MODE, switched:SWITCHES,'), 'every reading records which view it finished in');
});

test('two views: a switch resumes at the first unanswered item', () => {
  const h = html();
  const chunk = slice(h, '/* ── 1. THE THREADS', '/* ── 5. RENDER') + slice(h, '/* ── MODE: progress position', '/* ── end MODE position');
  const sandbox = { document: { getElementById: () => null }, console };
  vm.createContext(sandbox);
  vm.runInContext(chunk + '\nvar __p = { S, Q, MIRROR, position };', sandbox);
  const { S, Q, MIRROR, position } = sandbox.__p;
  assert.deepEqual({ ...position() }, { ch: 0, idx: 0 });
  const ch = c => Q.filter(q => q.ch === c);
  ch(0).forEach(q => S.answers.push({ q: q.t, a: q.o[0].t }));
  ch(1).slice(0, 2).forEach(q => S.answers.push({ q: q.t, a: q.o[1].t }));
  assert.deepEqual({ ...position() }, { ch: 1, idx: 2 });
  ch(1).slice(2).forEach(q => S.answers.push({ q: q.t, a: q.o[0].t }));
  ch(2).forEach(q => S.answers.push({ q: q.t, a: q.o[0].t }));
  S.mirrors.push({ t: MIRROR[0].t, a: 10, b: 60, d: 50 });
  assert.deepEqual({ ...position() }, { ch: 3, idx: 1 });
  while (S.mirrors.length < 6) S.mirrors.push({ t: 'x', a: 0, b: 0, d: 0 });
  ch(4).forEach(q => S.answers.push({ q: q.t, a: q.o[0].t }));
  ch(5).forEach(q => S.answers.push({ q: q.t, a: q.o[0].t }));
  assert.deepEqual({ ...position() }, { ch: 6, idx: 0 });
});

test('two views: the 3D world is the default, the classic view is a fallback', () => {
  const h = html();
  assert.ok(h.includes("if(m!=='classic') m='3d';"), '3D must be the default view');
  assert.ok(h.includes("if(m==='3d' && !W3D.ensure()){ m='classic'; NO3D=true; }"), 'no WebGL must fall back to the classic view');
  assert.ok(h.includes('<script src="vendor/three.min.js"></script>'));
});

// ── Calibration v3.0 (6 December 2026) ────────────────────────────────────

test('v3 fairness: a neutral respondent gets all three doors within 1.5 points of a third', () => {
  const { score, S } = loadGameEngine();
  Object.assign(S.T, { AUT: 50, KIN: 50, ANX: 40, AVO: 40, AMB: 50, REG: 50, PRS: 0, RDY: 50 });
  const r = score();
  for (const d of ['love', 'arranged', 'bridge'])
    assert.ok(Math.abs(r.pct[d] - 100 / 3) < 1.5, `${d} at neutral is ${r.pct[d].toFixed(1)}%`);
  assert.equal(r.conf, 'Split', 'a neutral respondent carries no profile, so the honest result is Split');
});

test('v3 decoupling: no scenario ties Self-Authorship and Kinship in one direction', () => {
  const { Q } = loadGameEngine();
  // For each scenario, sum AUT×KIN over its options. A large negative sum means
  // the item can only move the two threads apart, which builds a correlation
  // into the instrument that no respondent put there.
  let total = 0;
  for (const q of Q) {
    if (!q.o) continue;
    const s = q.o.reduce((a, o) => a + (o.w && o.w.AUT || 0) * (o.w && o.w.KIN || 0), 0);
    assert.ok(Math.abs(s) <= 40, `scenario "${q.t.slice(0, 40)}…" has AUT×KIN sum ${s}`);
    total += s;
  }
  assert.ok(Math.abs(total) <= 40, `AUT×KIN summed over all scenarios is ${total}`);
});

test('legacy parity: admin.html explains a v2.0 reading with the v2.0 formula', () => {
  const admin = loadAdminEngine();
  const T = { AUT: 50, KIN: 50, ANX: 40, AVO: 40, AMB: 50, REG: 50, PRS: 0, RDY: 50 };
  const old = admin.explain(T, '2.0');
  assert.ok(Math.abs(old.pct.bridge - 38.6) < 0.1, `v2 neutral bridge should stay 38.6, got ${old.pct.bridge}`);
  const none = admin.explain(T);
  assert.ok(Math.abs(none.pct.bridge - 38.6) < 0.1, 'a reading with no version is v1/v2 and keeps the old formula');
});

// ── Delivery of readings and the admin dashboard (8 Dec 2026) ───────────
// Readings were reaching the database but not always the dashboard. These
// tests pin the fixes: send before local storage, an outbox with retry, the
// 3D reading saved on the last answer, and a dashboard that renews its
// session, pages correctly, escapes text and skips malformed documents.

test('delivery: a reading is sent before local storage is touched, and a failed send waits in an outbox', () => {
  const h = readFileSync(path.join(root, 'index.html'), 'utf8');
  const save = slice(h, 'function saveRecord(', '\nfunction councilPanel');
  assert.ok(save.indexOf('sendToCloud(rec)') > -1 && save.indexOf('sendToCloud(rec)') < save.indexOf('localStorage.setItem'),
    'sendToCloud must run before the local save, so a browser that blocks storage still delivers');
  for (const s of ["const OUTBOX_KEY='bridge_outbox_v1'", 'function flushOutbox(', "window.addEventListener('online',flushOutbox)",
                   'keepalive:true', 'r.status===409', 'setTimeout(flushOutbox,1500)'])
    assert.ok(h.includes(s), 'missing: ' + s);
  assert.ok(!/archived to the central database/.test(h), 'the reader must not be told a reading was archived before it was');
});

test('delivery: the 3D reading is saved as soon as the last item is answered', () => {
  const h = readFileSync(path.join(root, 'index.html'), 'utf8');
  assert.ok(h.includes('if(ci===5&&!RES) finalizeReading();'), 'nextStation must save the reading after the last answer');
  const doors = slice(h, 'function enterDoors(){', 'function openDoor(){');
  assert.ok(doors.includes('if(!RES) finalizeReading();') && !doors.includes('saveRecord('), 'entering the doors must not save a second time');
});

test('dashboard: renews its session, pages safely, escapes text and skips malformed documents', () => {
  const a = readFileSync(path.join(root, 'admin.html'), 'utf8');
  for (const s of ['securetoken.googleapis.com/v1/token', "'&pageToken='+encodeURIComponent(token)", 'if(out.length) cloudRecs=out;',
                   "showGate('Your session has expired. Please sign in again.')", 'const esc=v=>', 'const isDemo='])
    assert.ok(a.includes(s), 'admin.html is missing: ' + s);
  // the validator, run for real
  const chunk = slice(a, 'const esc=v=>', 'const viewOf=');
  const sb = {}; vm.createContext(sb);
  vm.runInContext(chunk + '\nvar __v={validRec,esc};', sb);
  const { validRec, esc } = sb.__v;
  const T = { AUT: 1, KIN: 2, ANX: 3, AVO: 4, AMB: 5, REG: 6, PRS: 7, RDY: 8 };
  const good = { id: 'rabc123', T, pct: { love: 30, arranged: 30, bridge: 40 }, rank: ['bridge', 'love', 'arranged'], ts: '2026-12-08T10:00:00Z' };
  assert.equal(validRec(good), true);
  assert.equal(validRec({ ...good, pct: { love: 'x', arranged: 30, bridge: 40 } }), false, 'non-numeric shares must be skipped');
  assert.equal(validRec({ ...good, id: "r'1" }), false, 'unsafe ids must be skipped');
  assert.equal(validRec({ ...good, rank: ['love', 'love', 'nope'] }), false);
  assert.equal(validRec(null), false);
  assert.equal(esc('Zama <3 & "co"'), 'Zama &lt;3 &amp; &quot;co&quot;');
  for (const raw of ['${rec.name} —', '${r.name||', '${a.q}', '${m.t}</span>'])
    assert.ok(!a.includes(raw), 'unescaped text still rendered: ' + raw);
});

// ── The PDF copy (8 Dec 2026) ───────────────────────────────────────────
// When a reading is complete, a PDF copy downloads by itself, in both views.

test('pdf: a complete reading downloads its PDF copy by itself, in both views', () => {
  const h = readFileSync(path.join(root, 'index.html'), 'utf8');
  const fin = slice(h, 'function finish(){', '\nfunction ');
  assert.ok(fin.includes('autoPDF({r,top,f,C,ask})'), 'the Questions view must start the PDF on finishing');
  const fr = slice(h, 'function finalizeReading(){', '\nfunction ');
  assert.ok(fr.includes('autoPDF(RES)'), 'the 3D world must start the PDF as soon as the last item is answered');
  assert.ok(!h.includes('onclick="window.print()"'), 'no manual save button is needed any more');
});

test('pdf: the file written is a valid PDF with one page per drawn page', () => {
  const h = readFileSync(path.join(root, 'index.html'), 'utf8');
  const code = slice(h, '/* ── 6b. THE PDF COPY', '/* ── end PDF COPY ── */');
  // a tiny real JPEG (1x1, white)
  const jpg = '/9j/4AAQSkZJRgABAQEASABIAAD/2wBDAP//////////////////////////////////////////////////////////////////////////////////////wgALCAABAAEBAREA/8QAFBABAAAAAAAAAAAAAAAAAAAAAP/aAAgBAQABPxA=';
  const fake = { width: 1240, height: 1754, toDataURL: () => 'data:image/jpeg;base64,' + jpg };
  const sb = { TextEncoder, Blob, atob, URL, document: { querySelectorAll: () => [] } };
  vm.createContext(sb);
  vm.runInContext(code + '\nvar __pdf = pdfFromCanvases;', sb);
  return sb.__pdf([fake, fake, fake]).arrayBuffer().then(buf => {
    const b = Buffer.from(buf), s = b.toString('latin1');
    assert.ok(s.startsWith('%PDF-1.4') && s.trimEnd().endsWith('%%EOF'));
    assert.equal((s.match(/\/Type \/Page /g) || []).length, 3);
    // every xref offset must point at the start of its object
    const start = +s.slice(s.lastIndexOf('startxref') + 9).trim().split('\n')[0];
    const rows = s.slice(start).split('\n').slice(3).filter(l => / 00000 n $/.test(l));
    rows.forEach((l, i) => assert.ok(s.startsWith((i + 1) + ' 0 obj', +l.slice(0, 10)), 'bad xref for object ' + (i + 1)));
    assert.equal(rows.length, 3 + 3 * 3 - 1);
  });
});


// ── v3.1: optional relationship history (17 December 2026) ──────────────
// Three optional questions on the Threshold, recorded for research only.
// They must never move a trait or a door, must always offer a way out,
// and must not ask anything about sexual history.

test('history: optional questions are recorded, never scored, and always skippable', () => {
  const { score, S, HIST_Q, HIST_SKIP, histClean } = loadGameEngine();
  assert.equal(HIST_Q.length, 3);
  for (const x of HIST_Q) assert.ok(x.o.includes(HIST_SKIP), x.k + ' must offer "Prefer not to say"');
  const words = JSON.stringify(HIST_Q).toLowerCase();
  for (const w of ['sex', 'sexual', 'partner count', 'virgin', 'physical']) assert.ok(!words.includes(w), 'history must not ask about: ' + w);
  // the reading is identical whatever is (or is not) answered
  S.T = freshTraits({ AUT: 66, KIN: 41, PRS: 22 });
  S.hist = { rel: '', len: '', love: '' };
  const a = JSON.stringify(score(S.T));
  S.hist = { rel: 'Four or more', len: 'Over 2 years', love: 'Yes' };
  const b = JSON.stringify(score(S.T));
  assert.equal(a, b, 'relationship history must not change any door');
  // only listed answers are kept
  assert.deepEqual({ ...histClean({ rel: 'One', len: '<b>x</b>', love: 'Yes', extra: 1 }) }, { rel: 'One', len: '', love: 'Yes' });
  assert.deepEqual({ ...histClean(null) }, { rel: '', len: '', love: '' });
});

test('history: both views ask it on the Threshold and the reading saves it', () => {
  const h = html();
  const world = slice(h, 'const W3D = (()=>{', '/* ═══════════════════════════════════════════════════════════════\n   THE SWITCH');
  assert.ok(world.includes('${histHTML(true)}') && world.includes('histWire('), 'the 3D Threshold must ask it');
  const classic = h.replace(world, '');
  assert.ok(classic.includes('${histHTML(false)}') && classic.includes('histWire();'), 'the classic Threshold must ask it');
  assert.ok(h.includes('hist:histClean(S.hist),'), 'saveRecord must store the cleaned answers');
  assert.equal((h.match(/S\.hist=\{rel:'',len:'',love:''\};/g) || []).length, 2, 'both Thresholds reset it');
  const admin = readFileSync(path.join(root, 'admin.html'), 'utf8');
  assert.ok(admin.includes('function histLine(rec)') && admin.includes('${histLine(rec)}'), 'the dashboard shows it');
});
