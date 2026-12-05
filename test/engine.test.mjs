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
    chunk + '\nvar __exp = { score, convene, S, clamp, DOOR, THREADS, failure, theAsk, Q, MIRROR, INSTRUMENT_VERSION };',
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
  const ex = admin.explain(T);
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
  assert.equal(INSTRUMENT_VERSION, '2.0');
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
