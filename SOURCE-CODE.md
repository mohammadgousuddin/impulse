# IMPULSE · THE BRIDGE
## Complete Source Code

**Author** Mohammad Gousuddin
**Project** Impulse — an emotional-analysis engine for the love / arranged marriage question
**Slogan** *"If you have lost your path in love, Impulse shows you the direction — not the path."*
**Live** https://mohammadgousuddin.github.io/impulse/
**Repository** https://github.com/mohammadgousuddin/impulse
**Generated** 2026-12-17 (calibration v3.0 · instrument v3.1 with optional relationship history · one page, two views · delivery and dashboard fixes · PDF copy)
**Licence** MIT

---

## 1. Overview

Impulse is a browser-based psychological assessment that reads a person across eight
measured traits and shows them which of three marriage paths their own answers lean
toward, and **how they are most likely to fail inside it**. It is a tool for reflection.
It has not been validated against real marriages and it does not predict how any
marriage will turn out.

It is written entirely in vanilla HTML, CSS and JavaScript with no framework, no build
step and no bundler. Two self-contained pages are backed by a Cloud Firestore database
and Firebase Authentication. Everything runs from static hosting.

### Design constraints held throughout

- The system never claims one marriage path is better than another.
- No trait is ever assigned by gender; the player supplies their own expectation and the
  engine measures only the *gap*.
- Every result carries a cost ("the invoice"), because a reading that lists only benefits
  is flattery.
- Readiness is scored separately from path, and overrides it.

---

## 2. Technology stack

| Layer | Choice | Why |
|---|---|---|
| Markup / styling | HTML5, hand-written CSS | No build step; the whole project opens by double-clicking a file |
| Logic | Vanilla ES2017+ JavaScript | Zero dependencies, no supply chain, no bundler |
| Graphics | HTML5 Canvas 2D + inline SVG | Animated background threads; radar chart drawn from raw coordinates |
| 3D | three.js r128 (WebGL), served from `vendor/` | The first-person rooms of the 3D world, the default view; every object is built from simple shapes, no models are downloaded |
| Typography | Cormorant Garamond + Inter (Google Fonts) | Serif for emotional copy, sans for data; degrades to system fonts offline |
| Database | Cloud Firestore (REST API) | Serverless, free tier, works from static hosting without an SDK |
| Authentication | Firebase Authentication (Identity Toolkit REST) | Real server-side credential verification |
| Hosting | GitHub Pages | Free static hosting straight from the repository |

**The site uses no npm packages.** three.js is one vendored file. All network calls are plain `fetch()`
against documented Google REST endpoints. Node is needed only to run the tests and the sync script.

---

## 3. Repository structure

```
impulse/
├── index.html             the survey: 3D world (default) + Questions view   (3,460 lines)
├── admin.html             the dashboard                                     (809 lines)
├── world.html             redirect to index.html?mode=3d, for old links
├── vendor/three.min.js    three.js r128, MIT (third-party, not listed here)
├── test/engine.test.mjs   28 automated tests                                (429 lines)
├── firestore.rules        database security rules
├── design.md              the design document (§8 calibration, §11 the two views)
├── how-it-works.html      the illustrated walkthrough
├── report.html            the project report
├── project-tree-3d.html   the 3D project map
├── README.md              setup and deployment guide
├── package.json           npm test
├── coverpage.png          cover image
├── LICENSE                MIT
└── .nojekyll              tells GitHub Pages to serve files verbatim
```

| File | CSS | JavaScript | Total |
|---|---|---|---|
| `index.html` | 476 | 2,921 (classic + engine 1,587 · 3D world 1,267 · switch 68) | 3,460 |
| `admin.html` | 154 | 592 | 809 |
| `test/engine.test.mjs` | — | 393 | 393 |

---|---|---|---|
| `index.html` | 476 | 2,688 (classic 1,360 · 3D world 1,262 · switch 67) | 3,225 |
| `admin.html` | 154 | 480 | 695 |
| `test/engine.test.mjs` | — | 393 | 393 |

---

## 4. Architecture

```
        ┌──────────────────────────────────────────────┐
        │         index.html (survey instrument)       │
        │                                              │
        │  Canvas background ── two braiding threads    │
        │  Chapter engine   ── 30 scenarios, 6 chapters │
        │  Mirror mechanic  ── 6 dual-slider items      │
        │  Acceptance items ── 2, recorded, not scored  │
        │        ↓                                      │
        │  Scoring engine   ── 8 threads → 3 doors      │
        │        ↓                                      │
        │  Agent council    ── 5 agents + router        │
        │                      + synthesiser (advisory) │
        │        ↓                                      │
        │  Report render    ── verdict, failure mode,   │
        │                      ask, invoice, family     │
        │                      acceptance, readiness    │
        └───────────────┬──────────────────────────────┘
                        │  writes (anonymous, create-only, shape-checked)
                        ▼
        ┌──────────────────────────────────────────────┐
        │       Cloud Firestore · /readings            │
        │       guarded by firestore.rules             │
        └───────────────┬──────────────────────────────┘
                        │  reads (requires admin ID token)
                        ▼
        ┌──────────────────────────────────────────────┐
        │             admin.html (dashboard)           │
        │                                              │
        │  Login gate  ── Firebase Auth sign-in         │
        │  KPIs, donut, thread averages, histogram      │
        │  User table  ── sortable, filterable          │
        │  Drill-down  ── threads, doors, mirror gaps,  │
        │                 council breakdown, answers,   │
        │                 term-by-term score arithmetic │
        └──────────────────────────────────────────────┘
```

### Data flow, end to end

1. The respondent answers 30 multiple-choice scenarios across six chapters. Twenty-eight
   carry a weight vector of at most two threads; two (family acceptance) are stored only.
2. Six Mirror items capture two slider values each — *what I want* and *what is expected
   of me*. The mean absolute gap becomes the Inherited Pressure score, and nothing else.
3. The scoring engine converts eight threads into three normalised door percentages.
4. The council runs independently: five specialist agents each read their own domain,
   a router seats only the relevant ones, and a synthesiser resolves the outcome. It
   never changes the arithmetic.
5. The complete record — instrument version `v`, threads, doors, council, mirror gaps,
   `acc` (family acceptance) and every answer — is written to `localStorage` and POSTed
   to Firestore.
6. The dashboard signs in, pulls the collection with an ID token, merges cloud and local
   records, de-duplicates by id, and renders. The dashboard was not changed for v2.0: it
   does not yet display `v` or `acc`, though both are present in every export.

---

### Two views on one page

`index.html` holds two front ends on one engine. **The 3D world** (the default) is a first-person walk through six rooms built in three.js; **the Questions view** is the classic page. Their styles are scoped to `html.m3d` and `html.m2d`, and the 3D code lives inside one function scope (`W3D`). A small controller (`switchMode`) moves the same, half-finished reading between them: it reads from the saved answers where the reading has got to and resumes there. Every record carries `src` and `switched`.

---

## 5. Core algorithms

### 5.1 The eight threads

| Key | Name | Meaning |
|---|---|---|
| `AUT` | Self-Authorship | How much the meaning depends on having chosen it yourself |
| `KIN` | Kinship Pull | Embeddedness in the family system |
| `ANX` | Anxious Wiring | Fear of abandonment; reads silence as information |
| `AVO` | Avoidant Wiring | Deactivation under closeness |
| `AMB` | Ambiguity Tolerance | Capacity to hold an unresolved question |
| `REG` | Regret of Inaction | Whether action or inaction is regretted more |
| `PRS` | Inherited Pressure | Measured want-vs-expectation gap (from the Mirror) |
| `RDY` | Readiness | Emotional availability; scored only in Chapter VI, holds the veto |

All are initialised at 50 (40 for ANX/AVO, 0 for PRS) and clamped to 0–100.

**Calibration v2.0 rules, enforced by tests:** no scenario moves more than two threads;
readiness is moved only by Chapter VI; every scored thread is fed by at least four
scenarios; every scored thread can reach both ends of its scale; the Mirror moves only
PRS; the two family-acceptance items are recorded and never scored.

### 5.2 Door scoring

```
SEC   = clamp(100 − max(ANX, AVO) + 8)
SEC_L = clamp(100 − (0.65·AVO + 0.45·ANX))

love     = 0.30·AUT + 0.20·AMB + 0.20·REG + 0.15·(100−KIN) + 0.15·SEC_L − 0.14·PRS
arranged = 0.30·KIN + 0.20·(100−AMB) + 0.20·(100−REG) + 0.15·(100−AUT) + 0.15·SEC
bridge   = 0.45·min(AUT,KIN) + 0.25·(100−|AUT−KIN|) + 0.15·AMB + 0.15·SEC − 0.05·PRS
```

Normalised to percentages summing to 100. Confidence from the gap to the runner-up:
`>14` Clear, `6–14` Leaning, `<6` Split.

Two deliberate asymmetries:

- **Insecurity is priced per door.** Avoidance weighs heavier against the love path,
  anxiety heavier against the arranged path. A single flat security term would have
  pushed every insecure person toward love, which is wrong.
- **Inherited pressure taxes only the doors that require standing against the room.**
  The arranged path pays nothing, because it is the door the room already approves of.

### 5.3 The Mirror mechanic

Each of six scenarios is answered twice on two sliders — what the player wants, and what
they believe is expected of someone of their gender. Only the delta is scored:

```
PRS = mean(|A − B|) × 1.55,  clamped to 0–100
```

Nothing is gendered by the engine. The player supplies their own inherited script, and
the system measures the distance between it and their desire. In v2.0 the Mirror items
carry no other weights. A player whose two sliders
agree scores near zero and is told plainly that alignment is a strength.

### 5.4 The agent council

Five agents each return a relevance, a lean, a confidence, a finding and a concern. The
router seats agents scoring ≥45 relevance (Readiness is always seated); the rest are shown
as *consulted, not seated* with the reason stated. Seated agents vote with
`weight = relevance × confidence`. The synthesiser then resolves one of four outcomes,
in priority order: **veto** (readiness below gate), **dissent** (council disagrees with the
arithmetic), **split** (same door, different reasoning), or **no quorum** (nothing loud
enough to argue about).

The council never overrules the arithmetic. It is a second opinion permitted to be
uncomfortable.

---

### Delivery of readings (8 December 2026)

A finished reading is posted to Firestore before anything is written locally, with `keepalive`, and in the 3D world as soon as the last question is answered. A failed post waits in an outbox (`bridge_outbox_v1`) and is retried on the next visit and whenever the connection returns. The dashboard renews its one-hour sign-in token, reads every page of the archive, escapes all submitted text and skips malformed documents. See `design.md` §9.

---

## 6. Security model

| Actor | Create a reading | Read the archive | Edit / delete |
|---|---|---|---|
| Any visitor | ✅ | ❌ | ❌ |
| Signed-in admin | ✅ | ✅ | ❌ |

Enforcement is **server-side** in Firestore rules, not in page JavaScript. Reading the
archive requires a valid Firebase Auth ID token belonging to one specific admin UID.
Editing the page source, forging a token, or calling the database directly all fail.

Verified against the live deployment:

| Test | Result |
|---|---|
| Anonymous read of `/readings` | `403 PERMISSION_DENIED` — 0 records returned |
| Read with forged bearer token | `401 UNAUTHENTICATED` — 0 records returned |
| Sign-in with wrong password | `400 INVALID_LOGIN_CREDENTIALS` — no token issued |
| Anonymous reading submission | `200 OK` — accepted, as intended |

Since the August listing the create rule was tightened: a document is accepted only if
its id matches `^r[0-9a-z]{1,40}$` and it holds exactly two string fields, `json` (under
20,000 characters) and `ts`. The largest v2.0 record in simulation was 8,081 characters.

The Firebase Web API key appears in the page source. This is normal and expected for
Firebase web applications: the key identifies the project, it does not grant access.
The security rules are what protect the data.

---

## 7. Testing

`npm test` runs `node --test test/engine.test.mjs`. The file extracts the engine straight out of `index.html` (and the explanation routine out of `admin.html`) and runs it in a `node:vm` sandbox, so the tests exercise the shipped code. **28 tests, all passing on 17 December 2026:** 10 on the scoring engine, 5 on calibration, 3 on the two views, 3 on calibration v3.0 and its parity with older readings, 2 on delivery of readings, 1 on the dashboard, 2 on the PDF copy and 2 on the optional relationship-history questions (never scored, always skippable, no sexual-history wording, saved in both views, shown in the dashboard).

Scripted play-throughs in a simulated browser ran whole readings in each view, mixed readings that switched views, a reading with the network down (queued, then delivered), and a reading in a browser that blocks storage (still delivered). Every run saved exactly one complete record that matched a replay through the engine. A dashboard harness checked 17 and 652 cloud documents, an expired session, malformed documents and demo data. None of this is psychometric validation.

---

## 8. Source listings

Line numbers are for reference in discussion and are not part of the files. `vendor/three.min.js` is third-party code and is not listed.

---

### 8.1 · `firestore.rules` — database security rules (published 8 December 2026)

```
 1  rules_version = '2';
 2  
 3  // Impulse - The Bridge : Cloud Firestore security rules
 4  // Any visitor may submit a reading, but only a well-shaped one: a document id
 5  // like the survey makes (r + up to 40 lowercase letters or digits), exactly two
 6  // string fields (json, under 20,000 characters, and ts), nothing else.
 7  // Only the signed-in admin may read the archive. Nobody may edit or delete a
 8  // reading (delete test documents by hand in the Firebase console).
 9  // Deployed to project: impulse-e6a58
10  
11  service cloud.firestore {
12    match /databases/{database}/documents {
13      match /readings/{docId} {
14        allow create: if docId.matches('^r[0-9a-z]{1,40}$')
15                      && request.resource.data.keys().hasOnly(['json', 'ts'])
16                      && request.resource.data.json is string
17                      && request.resource.data.json.size() < 20000
18                      && request.resource.data.ts is string
19                      && request.resource.data.ts.size() < 40;
20        allow read: if request.auth != null
21                    && request.auth.uid == 'WyFgaQf3XKe7nmTTs4K2IIuLTm12';
22        allow update, delete: if false;
23      }
24    }
25  }
```

---

### 8.2 · `index.html` — stylesheet (both views, scoped)

```css
  1  
  2  /* ═══ Impulse · The Bridge — one page, two views. The 3D world is the default;
  3     the classic questions view is one click away. Each view's styles are scoped
  4     to html.m3d or html.m2d so they never meet. ═══ */
  5  
  6  /* ── the classic questions view ── */
  7  :root,[data-theme="light"]{--bg:#faf5f0; --bg2:#f2e9e1;
  8    --surface:#ffffff; --panel:rgba(255,255,255,.78);
  9    --ink:#2b1f2c;            
 10    --mut:#574455;            
 11    --dim:#6a5668;            
 12    --accent:#8c5612;         
 13    --accent-g:#c08a3e;       
 14    --rose-ink:#a32d52;  --rose:#d9496f;
 15    --ind-ink:#4b3a96;   --ind:#6a56a8;
 16    --teal-ink:#1f655e;  --teal:#3f8f88;
 17    --wine:#8c2a44;
 18    --line:rgba(140,86,18,.30);
 19    --border:rgba(43,31,44,.15);
 20    --track:rgba(43,31,44,.13);
 21    --shadow:0 10px 36px -22px rgba(60,35,45,.55);
 22    --serif:'Cormorant Garamond',Georgia,'Times New Roman',serif;
 23    --sans:'Inter',-apple-system,BlinkMacSystemFont,'Segoe UI',sans-serif;}
 24  [data-theme="dark"]{--bg:#0d0814; --bg2:#160e1f;
 25    --surface:rgba(255,255,255,.07); --panel:rgba(255,255,255,.06);
 26    --ink:#f6efe9;            
 27    --mut:#cbb8c6;            
 28    --dim:#ad99aa;            
 29  
 30    --accent:#eac17e;         
 31    --accent-g:#d9a860;
 32    --rose-ink:#f59bb0;  --rose:#e0577a;
 33    --ind-ink:#c3b4f3;   --ind:#9d86e8;
 34    --teal-ink:#7fcdc5;  --teal:#4f9c96;
 35    --wine:#7a2338;
 36    --line:rgba(234,193,126,.26);
 37    --border:rgba(255,255,255,.13);
 38    --track:rgba(255,255,255,.14);
 39    --shadow:0 18px 50px -30px rgba(0,0,0,.9);}
 40  html.m2d *{box-sizing:border-box;margin:0;padding:0}
 41  html.m2d,html.m2d body{height:100%}
 42  html.m2d{-webkit-text-size-adjust:100%}
 43  html.m2d body{background:var(--bg); color:var(--ink); font-family:var(--sans); font-weight:400;
 44    min-height:100%; overflow-x:hidden; -webkit-font-smoothing:antialiased;
 45    font-size:17px; line-height:1.6;
 46    transition:background .5s ease, color .5s ease;}
 47  html.m2d #bg{position:fixed;inset:0;z-index:0;display:block}
 48  html.m2d #tint{position:fixed;inset:0;z-index:1;pointer-events:none;transition:background 2.4s ease;
 49    background:radial-gradient(1200px 800px at 20% -10%, rgba(122,35,56,.22), transparent 60%),
 50               radial-gradient(900px 700px at 90% 110%, rgba(106,86,168,.2), transparent 60%)}
 51  html.m2d[data-theme="light"] #tint{opacity:.30}
 52  html.m2d #vig{position:fixed;inset:0;z-index:2;pointer-events:none;
 53    background:radial-gradient(120% 90% at 50% 45%, transparent 55%, rgba(4,2,8,.72) 100%);
 54    animation:breathe 7s ease-in-out infinite}
 55  html.m2d[data-theme="light"] #vig{background:radial-gradient(130% 95% at 50% 45%, transparent 62%, rgba(120,88,70,.10) 100%);
 56    animation:none}
 57  @keyframes breathe{0%,100%{opacity:.9}50%{opacity:1}}
 58  html.m2d body::after{content:''; position:fixed; inset:0; pointer-events:none; opacity:.04; z-index:98;
 59    background-image:url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='120' height='120'%3E%3Cfilter id='n'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='.85' numOctaves='3'/%3E%3C/filter%3E%3Crect width='120' height='120' filter='url(%23n)'/%3E%3C/svg%3E");}
 60  html.m2d[data-theme="light"] body::after{opacity:.018}
 61  html.m2d #themeBtn{position:fixed;top:14px;right:14px;z-index:60;
 62    display:inline-flex;align-items:center;gap:8px;
 63    min-height:44px;padding:10px 16px;cursor:pointer;
 64    background:var(--surface);color:var(--ink);
 65    border:1px solid var(--border);border-radius:40px;
 66    font-family:var(--sans);font-size:.8rem;font-weight:500;letter-spacing:.04em;
 67    box-shadow:var(--shadow);transition:.25s}
 68  html.m2d #themeBtn:hover{border-color:var(--accent);color:var(--accent)}
 69  html.m2d #themeBtn span{font-size:1rem;line-height:1}
 70  @media(max-width:600px){
 71  html.m2d #themeBtn{top:10px;right:10px;padding:10px 13px;font-size:.74rem}
 72  }
 73  html.m2d #rail{position:fixed;left:0;top:0;bottom:0;width:56px;display:flex;align-items:center;
 74    justify-content:center;gap:7px;z-index:20;opacity:0;transition:opacity 1.2s}
 75  html.m2d #rail.on{opacity:1}
 76  html.m2d .thread{width:3px;height:38vh;background:var(--track);border-radius:3px;position:relative;overflow:hidden}
 77  html.m2d .thread i{position:absolute;left:0;right:0;bottom:0;height:50%;border-radius:3px;
 78    transition:height 1.1s cubic-bezier(.2,.7,.2,1), background .8s}
 79  @media(max-width:980px){
 80  html.m2d #rail{display:none}
 81  }
 82  html.m2d #stage{max-width:720px;margin:0 auto;padding:6vh 28px 150px;position:relative;z-index:5}
 83  @media(max-width:600px){
 84  html.m2d #stage{padding:28px 20px 130px}
 85  }
 86  html.m2d .fade{animation:fade .85s cubic-bezier(.2,.7,.2,1) both}
 87  @keyframes fade{from{opacity:0;transform:translateY(16px)}to{opacity:1;transform:none}}
 88  html.m2d .slow{animation:fade 1.4s cubic-bezier(.2,.7,.2,1) both}
 89  html.m2d .rv{opacity:0;animation:fade 1s cubic-bezier(.2,.7,.2,1) forwards}
 90  html.m2d h1{font-family:var(--serif);font-weight:600;font-size:clamp(3rem,10vw,5.2rem);
 91    line-height:1;letter-spacing:-.015em;color:var(--ink)}
 92  html.m2d h2{font-family:var(--serif);font-weight:600;font-size:clamp(1.9rem,5.4vw,2.8rem);
 93    line-height:1.2;color:var(--ink)}
 94  html.m2d h3{font-family:var(--serif);font-weight:600;font-size:clamp(1.35rem,4vw,1.6rem);
 95    line-height:1.35;letter-spacing:.005em;color:var(--ink)}
 96  html.m2d .kicker{font-family:var(--sans);font-size:.76rem;font-weight:600;letter-spacing:.2em;
 97    text-transform:uppercase;color:var(--accent);margin-bottom:20px}
 98  html.m2d .lead{font-family:var(--serif);font-size:clamp(1.22rem,3.6vw,1.4rem);line-height:1.65;
 99    color:var(--ink);font-weight:400}
100  html.m2d .muted{color:var(--mut);font-size:1rem;line-height:1.75}
101  html.m2d em{font-style:italic;color:var(--accent);font-weight:500}
102  html.m2d .rule{height:1px;background:linear-gradient(90deg,var(--line),transparent);margin:30px 0}
103  html.m2d .scene{font-family:var(--serif);font-style:italic;font-weight:400;
104    font-size:clamp(1.05rem,3.2vw,1.14rem);
105    color:var(--mut);line-height:1.65;margin-bottom:20px;padding-left:16px;
106    border-left:3px solid var(--line)}
107  html.m2d .chnum{font-family:var(--serif);font-weight:600;font-size:clamp(5.5rem,20vw,11rem);line-height:.85;
108    color:transparent;-webkit-text-stroke:1.5px var(--line);
109    user-select:none;margin-bottom:-10px}
110  html.m2d .btn{display:inline-block;font-family:var(--sans);font-size:.86rem;font-weight:600;
111    letter-spacing:.12em;text-transform:uppercase;color:var(--bg);
112    background:var(--accent);border:1px solid var(--accent);
113    min-height:52px;padding:16px 34px;cursor:pointer;
114    transition:.28s;border-radius:4px;box-shadow:var(--shadow)}
115  html.m2d .btn:hover{filter:brightness(1.12);transform:translateY(-1px)}
116  html.m2d .btn:active{transform:translateY(0)}
117  html.m2d .btn.ghost{color:var(--ink);background:transparent;border-color:var(--border);box-shadow:none}
118  html.m2d .btn.ghost:hover{border-color:var(--accent);color:var(--accent);filter:none}
119  html.m2d .btn[disabled]{opacity:.4;cursor:not-allowed;filter:none;transform:none}
120  @media(max-width:600px){
121  html.m2d .btn{width:100%;text-align:center;padding:16px 20px}
122  }
123  html.m2d .opts{display:flex;flex-direction:column;gap:12px;margin-top:30px}
124  html.m2d .opt{position:relative;text-align:left;width:100%;
125    background:var(--surface);border:1.5px solid var(--border);
126    border-left:4px solid var(--line);color:var(--ink);font-family:var(--serif);
127    font-size:clamp(1.12rem,3.4vw,1.2rem);line-height:1.55;font-weight:400;
128    min-height:56px;padding:18px 20px 18px 22px;cursor:pointer;
129    transition:.22s cubic-bezier(.2,.7,.2,1);border-radius:6px;box-shadow:var(--shadow)}
130  @media(hover:hover){
131  html.m2d .opt:hover{border-color:var(--accent);border-left-color:var(--accent);
132      transform:translateX(5px)}
133  }
134  html.m2d .opt.sel{border-color:var(--accent);border-left-color:var(--accent);
135    background:color-mix(in srgb, var(--accent) 12%, var(--surface))}
136  html.m2d .mirror{margin-top:26px;background:var(--surface);border:1.5px solid var(--border);
137    padding:24px 22px;border-radius:8px;box-shadow:var(--shadow)}
138  @media(max-width:600px){
139  html.m2d .mirror{padding:20px 16px}
140  }
141  html.m2d .mrow{margin-bottom:26px}
142  html.m2d .mrow:last-of-type{margin-bottom:0}
143  html.m2d .mlab{font-size:.76rem;font-weight:600;letter-spacing:.14em;text-transform:uppercase;
144    margin-bottom:12px;display:flex;justify-content:space-between;
145    align-items:baseline;gap:10px;flex-wrap:wrap}
146  html.m2d .mlab .who{color:var(--accent)}
147  html.m2d .mrow.b .mlab .who{color:var(--ind-ink)}
148  html.m2d .mlab .val{font-family:var(--serif);font-size:1.08rem;font-weight:600;
149    letter-spacing:0;text-transform:none;color:var(--mut)}
150  html.m2d input[type=range]{-webkit-appearance:none;appearance:none;width:100%;height:30px;
151    background:transparent;outline:none;cursor:pointer;display:block;margin:0}
152  html.m2d input[type=range]::-webkit-slider-runnable-track{height:6px;border-radius:3px;background:var(--track)}
153  html.m2d input[type=range]::-webkit-slider-thumb{-webkit-appearance:none;width:28px;height:28px;
154    margin-top:-11px;border-radius:50%;background:var(--accent-g);
155    border:3px solid var(--bg);box-shadow:0 2px 10px rgba(0,0,0,.3);cursor:pointer;transition:.15s}
156  html.m2d input[type=range]::-webkit-slider-thumb:hover{transform:scale(1.1)}
157  html.m2d input[type=range]::-moz-range-track{height:6px;border-radius:3px;background:var(--track)}
158  html.m2d input[type=range]::-moz-range-thumb{width:28px;height:28px;border:3px solid var(--bg);
159    border-radius:50%;background:var(--accent-g);box-shadow:0 2px 10px rgba(0,0,0,.3);cursor:pointer}
160  html.m2d .mrow.b input[type=range]::-webkit-slider-thumb{background:var(--ind)}
161  html.m2d .mrow.b input[type=range]::-moz-range-thumb{background:var(--ind)}
162  html.m2d input[type=range]:focus-visible::-webkit-slider-thumb{outline:3px solid var(--accent);outline-offset:3px}
163  html.m2d .ends{display:flex;justify-content:space-between;gap:14px;margin-top:8px;
164    font-size:.84rem;font-weight:500;color:var(--mut);line-height:1.4}
165  html.m2d .gapviz{position:relative;height:50px;margin:26px 8px 6px}
166  html.m2d .gapviz .base{position:absolute;top:24px;left:0;right:0;height:3px;
167    border-radius:3px;background:var(--track)}
168  html.m2d .gapviz .span{position:absolute;top:22px;height:7px;border-radius:5px;
169    background:linear-gradient(90deg,var(--accent-g),var(--ind));
170    transition:left .25s,width .25s}
171  html.m2d .gapviz .dot{position:absolute;top:15px;width:19px;height:19px;border-radius:50%;
172    border:3px solid var(--bg);transition:left .25s}
173  html.m2d .gapviz .da{background:var(--accent-g)}
174  html.m2d .gapviz .db{background:var(--ind)}
175  html.m2d .delta{margin-top:18px;padding-top:16px;border-top:1px solid var(--border);
176    font-size:.92rem;color:var(--mut);line-height:1.6;
177    display:flex;justify-content:space-between;align-items:center;gap:16px;flex-wrap:nowrap}
178  html.m2d .delta span{flex:1 1 auto;min-width:0}
179  html.m2d .delta b{font-family:var(--serif);font-size:1.6rem;font-weight:700;color:var(--accent);
180    flex:0 0 auto;line-height:1;
181    min-width:46px;text-align:center;padding:6px 10px;border-radius:8px;
182    background:color-mix(in srgb, var(--accent-g) 16%, var(--surface));
183    border:1.5px solid var(--line)}
184  html.m2d #prog{position:fixed;left:0;bottom:0;width:100%;height:4px;background:var(--track);z-index:30}
185  html.m2d #prog i{display:block;height:100%;width:0;background:linear-gradient(90deg,var(--wine),var(--accent-g));
186    transition:width .8s cubic-bezier(.2,.7,.2,1)}
187  html.m2d #chapmark{position:fixed;right:16px;bottom:14px;font-size:.72rem;font-weight:600;
188    letter-spacing:.14em;text-transform:uppercase;color:var(--mut);z-index:30;
189    background:var(--surface);padding:5px 11px;border-radius:20px;border:1px solid var(--border)}
190  html.m2d .field{margin-bottom:26px}
191  html.m2d .field label{display:block;font-size:.78rem;font-weight:600;letter-spacing:.14em;
192    text-transform:uppercase;color:var(--accent);margin-bottom:10px}
193  html.m2d .field input[type=text]{width:100%;background:var(--surface);
194    border:1.5px solid var(--border);border-radius:6px;color:var(--ink);
195    font-family:var(--serif);font-size:1.3rem;font-weight:500;
196    min-height:54px;padding:12px 14px;outline:none;transition:.25s}
197  html.m2d .field input[type=text]:focus{border-color:var(--accent);
198    box-shadow:0 0 0 3px color-mix(in srgb, var(--accent) 22%, transparent)}
199  html.m2d .chips{display:flex;flex-wrap:wrap;gap:10px}
200  html.m2d .chip{background:var(--surface);border:1.5px solid var(--border);color:var(--ink);
201    font-family:var(--sans);font-size:.92rem;font-weight:500;
202    min-height:46px;padding:11px 20px;cursor:pointer;
203    transition:.25s;border-radius:40px;display:inline-flex;align-items:center}
204  html.m2d .chip:hover{border-color:var(--accent);color:var(--accent)}
205  html.m2d .chip.sel{background:var(--accent);border-color:var(--accent);color:var(--bg);font-weight:600}
206  html.m2d .card{background:var(--surface);border:1.5px solid var(--border);
207    padding:28px 26px;border-radius:8px;margin-bottom:16px;box-shadow:var(--shadow)}
208  @media(max-width:600px){
209  html.m2d .card{padding:22px 17px}
210  }
211  html.m2d .card .tag{font-size:.76rem;font-weight:700;letter-spacing:.16em;text-transform:uppercase;
212    color:var(--accent);margin-bottom:14px}
213  html.m2d .card p{font-family:var(--serif);font-size:clamp(1.1rem,3.3vw,1.18rem);
214    line-height:1.68;color:var(--ink);margin-bottom:14px}
215  html.m2d .card p:last-child{margin-bottom:0}
216  html.m2d .card.warn{border-color:var(--rose-ink);
217    background:color-mix(in srgb, var(--rose) 9%, var(--surface))}
218  html.m2d .card.warn .tag{color:var(--rose-ink)}
219  html.m2d .card.good{border-color:var(--teal-ink);
220    background:color-mix(in srgb, var(--teal) 9%, var(--surface))}
221  html.m2d .card.good .tag{color:var(--teal-ink)}
222  html.m2d .seal{width:120px;height:120px;margin:10px auto 24px;position:relative}
223  html.m2d .seal svg{width:100%;height:100%;overflow:visible}
224  html.m2d .seal .ring{fill:none;stroke:var(--accent);stroke-width:1.5;opacity:.9;
225    stroke-dasharray:360;stroke-dashoffset:360;animation:ring 2.6s ease forwards .4s}
226  @keyframes ring{to{stroke-dashoffset:0}}
227  html.m2d .seal .ring2{fill:none;stroke:var(--line);stroke-width:1}
228  html.m2d .seal text{font-family:var(--serif);font-size:44px;font-weight:600;fill:var(--accent)}
229  html.m2d .doors{margin:32px 0 10px}
230  html.m2d .door{margin-bottom:22px}
231  html.m2d .dhead{display:flex;justify-content:space-between;align-items:baseline;gap:10px;margin-bottom:8px}
232  html.m2d .dname{font-family:var(--serif);font-size:1.3rem;font-weight:600;color:var(--ink)}
233  html.m2d .dpct{font-family:var(--serif);font-size:1.55rem;font-weight:700;color:var(--accent)}
234  html.m2d .dbar{height:10px;background:var(--track);border-radius:6px;overflow:hidden}
235  html.m2d .dbar i{display:block;height:100%;width:0;border-radius:6px;
236    transition:width 1.5s cubic-bezier(.2,.7,.2,1)}
237  html.m2d .door.win .dname{color:var(--accent)}
238  html.m2d .dsub{font-size:.88rem;color:var(--mut);margin-top:7px;line-height:1.5}
239  html.m2d .tlist{margin-top:6px}
240  html.m2d .trow{display:flex;align-items:center;gap:14px;padding:10px 0;border-bottom:1px solid var(--border)}
241  html.m2d .trow:last-child{border:none}
242  html.m2d .tname{flex:0 0 150px;font-size:.92rem;font-weight:500;color:var(--ink)}
243  html.m2d .tbar{flex:1;height:8px;background:var(--track);border-radius:5px;overflow:hidden}
244  html.m2d .tbar i{display:block;height:100%;width:0;border-radius:5px;background:var(--accent-g);
245    transition:width 1.3s cubic-bezier(.2,.7,.2,1)}
246  html.m2d .tval{flex:0 0 38px;text-align:right;font-family:var(--serif);
247    font-size:1.14rem;font-weight:700;color:var(--ink)}
248  html.m2d .tnote{font-size:.86rem;color:var(--mut);margin-top:4px;line-height:1.55}
249  @media(max-width:600px){
250  html.m2d .trow{flex-wrap:wrap;gap:8px}
251  html.m2d .tname{flex:1 1 auto}
252  html.m2d .tbar{flex:1 1 100%;order:3}
253  }
254  html.m2d svg.radar{width:100%;max-width:420px;display:block;margin:8px auto 22px}
255  html.m2d svg.radar .shape{stroke-dasharray:1400;stroke-dashoffset:1400;animation:draw 2.4s ease forwards .6s}
256  @keyframes draw{to{stroke-dashoffset:0}}
257  html.m2d .foot{margin-top:44px;text-align:center;color:var(--mut);font-size:.9rem;line-height:1.8}
258  html.m2d .acts{display:flex;gap:12px;flex-wrap:wrap;justify-content:center;margin-top:30px}
259  html.m2d .council{margin:10px 0 6px}
260  html.m2d .agent{background:var(--surface);border:1.5px solid var(--border);
261    border-left:4px solid var(--accent-g);border-radius:8px;padding:20px 22px;margin-bottom:12px;
262    box-shadow:var(--shadow);transition:.3s}
263  @media(max-width:600px){
264  html.m2d .agent{padding:18px 16px}
265  }
266  html.m2d .agent.benched{opacity:.72;border-left-color:var(--border)}
267  html.m2d .agent .ahead{display:flex;justify-content:space-between;align-items:baseline;
268    gap:10px;flex-wrap:wrap;margin-bottom:4px}
269  html.m2d .agent .aname{font-family:var(--serif);font-size:1.28rem;font-weight:600}
270  html.m2d .agent .adom{font-size:.82rem;color:var(--mut);letter-spacing:.02em;margin-bottom:14px;line-height:1.5}
271  html.m2d .agent p{font-family:var(--serif);font-size:clamp(1.05rem,3.2vw,1.12rem);
272    line-height:1.66;color:var(--ink);margin-bottom:10px}
273  html.m2d .agent .aconcern{font-size:.94rem;color:var(--mut);font-family:var(--sans);line-height:1.7;
274    padding-top:12px;border-top:1px solid var(--border)}
275  html.m2d .aconcern b{color:var(--rose-ink);font-weight:700;letter-spacing:.12em;font-size:.74rem;
276    text-transform:uppercase;display:block;margin-bottom:6px}
277  html.m2d .lean{font-size:.76rem;font-weight:600;letter-spacing:.04em;padding:6px 13px;
278    border-radius:20px;white-space:nowrap;display:inline-block}
279  html.m2d .lean-love{background:color-mix(in srgb, var(--rose) 16%, var(--surface));
280    color:var(--rose-ink);border:1.5px solid var(--rose-ink)}
281  html.m2d .lean-arranged{background:color-mix(in srgb, var(--ind) 16%, var(--surface));
282    color:var(--ind-ink);border:1.5px solid var(--ind-ink)}
283  html.m2d .lean-bridge{background:color-mix(in srgb, var(--accent-g) 18%, var(--surface));
284    color:var(--accent);border:1.5px solid var(--accent)}
285  html.m2d .lean-none{background:var(--surface);color:var(--mut);border:1.5px solid var(--border)}
286  html.m2d .lean-veto{background:color-mix(in srgb, var(--rose) 26%, var(--surface));
287    color:var(--rose-ink);border:2px solid var(--rose-ink)}
288  html.m2d .wbar{height:8px;background:var(--track);border-radius:5px;overflow:hidden;margin:12px 0 10px}
289  html.m2d .wbar i{display:block;height:100%;width:0;border-radius:5px;
290    transition:width 1.3s cubic-bezier(.2,.7,.2,1)}
291  html.m2d .wmeta{display:flex;justify-content:space-between;gap:12px;font-size:.82rem;
292    font-weight:500;color:var(--mut);margin-top:0;margin-bottom:14px}
293  html.m2d .split{background:color-mix(in srgb, var(--rose) 8%, var(--surface));
294    border:1.5px solid var(--rose-ink);border-radius:8px;padding:16px 18px;margin-bottom:10px}
295  html.m2d .split .vs{display:flex;align-items:center;gap:10px;flex-wrap:wrap;margin-bottom:8px;
296    font-family:var(--serif);font-size:1.12rem;font-weight:600}
297  html.m2d .split .vs span{color:var(--mut);font-size:.78rem;font-weight:700;
298    font-family:var(--sans);letter-spacing:.12em}
299  html.m2d :focus-visible{outline:3px solid var(--accent);outline-offset:3px;border-radius:4px}
300  @media print{
301  html.m2d body{background:#fff;color:#000}
302  html.m2d #rail,html.m2d #prog,html.m2d .acts,html.m2d #chapmark,html.m2d #bg,html.m2d #tint,html.m2d #vig,html.m2d #themeBtn{display:none}
303  html.m2d .card,html.m2d .agent{box-shadow:none;border:1px solid #ccc;break-inside:avoid}
304  }
305  @media (prefers-reduced-motion:reduce){
306  html.m2d *{animation-duration:.01ms !important;animation-iteration-count:1 !important;
307      transition-duration:.01ms !important}
308  }
309  
310  /* ── the 3D world ── */
311  html.m3d{--ink:#fff4ec; --mut:#f6d6de; --dim:#e4b9c5;
312    --panel:rgba(40,10,27,.9); --panel2:rgba(58,16,38,.94);
313    --line:rgba(255,196,210,.34); --rose:#ff8fab; --gold:#ffd596; --violet:#cdbdff;
314    --btn:#ffe1e8; --btnink:#4a1026;
315    --serif:'Cormorant Garamond',Georgia,'Times New Roman',serif;
316    --sans:'Inter',system-ui,-apple-system,'Segoe UI',sans-serif;}
317  html.m3d *{box-sizing:border-box;margin:0;padding:0}
318  html.m3d,html.m3d body{height:100%;overflow:hidden;background:#1a0612;color:var(--ink);font-family:var(--sans);
319    -webkit-font-smoothing:antialiased;-webkit-tap-highlight-color:transparent}
320  html.m3d #gl{position:fixed;inset:0;width:100%;height:100%;display:block;touch-action:none;cursor:grab;outline:none}
321  html.m3d #gl.point{cursor:pointer}
322  html.m3d #fade{position:fixed;inset:0;background:radial-gradient(circle at 50% 45%,#ffe7ee,#f7b8c8 60%,#b9577a);
323    opacity:0;pointer-events:none;transition:opacity .75s ease;z-index:60}
324  html.m3d #fade.on{opacity:1}
325  html.m3d #hud{position:fixed;left:0;right:0;top:0;z-index:30;pointer-events:none;padding:10px 14px 0;
326    padding-top:max(10px,env(safe-area-inset-top));display:flex;align-items:center;gap:12px;opacity:0;transition:opacity .8s}
327  html.m3d #hud.on{opacity:1}
328  html.m3d #chapmark{font-family:var(--serif);font-size:1.08rem;font-weight:600;letter-spacing:.04em;color:var(--ink);
329    text-shadow:0 1px 10px rgba(30,5,20,.95);white-space:nowrap;overflow:hidden;text-overflow:ellipsis;max-width:40vw}
330  html.m3d #prog{flex:1;height:6px;border-radius:6px;background:rgba(255,255,255,.24);overflow:hidden;max-width:420px}
331  html.m3d #prog i{display:block;height:100%;width:0;border-radius:6px;background:linear-gradient(90deg,#ff8fab,#ffd596);transition:width .9s}
332  html.m3d #rail{display:flex;align-items:flex-end;gap:4px;height:30px}
333  html.m3d .thread{width:4px;height:30px;background:rgba(255,255,255,.22);border-radius:3px;position:relative;overflow:hidden}
334  html.m3d .thread i{position:absolute;left:0;right:0;bottom:0;height:50%;border-radius:3px;transition:height 1.1s cubic-bezier(.2,.7,.2,1)}
335  html.m3d #tools{display:flex;gap:8px;pointer-events:auto;margin-left:auto}
336  html.m3d .tool{width:42px;height:42px;border-radius:50%;border:1px solid var(--line);background:var(--panel);color:var(--ink);
337    font-size:1.08rem;cursor:pointer;font-family:var(--sans)}
338  html.m3d .tool[aria-pressed="true"]{background:var(--btn);color:var(--btnink)}
339  html.m3d .tool:focus-visible,html.m3d .btn:focus-visible,html.m3d .opt:focus-visible,html.m3d .chip:focus-visible,html.m3d input:focus-visible,html.m3d a:focus-visible{outline:3px solid var(--gold);outline-offset:2px}
340  html.m3d #cap{position:fixed;left:50%;top:66px;transform:translateX(-50%) translateY(-12px);width:min(760px,calc(100vw - 20px));
341    max-height:calc(100vh - 90px);overflow-y:auto;
342    background:var(--panel);border:1px solid var(--line);border-radius:16px;padding:14px 18px 16px;z-index:32;
343    opacity:0;pointer-events:none;transition:opacity .45s,transform .45s;backdrop-filter:blur(6px);
344    box-shadow:0 10px 40px rgba(20,2,12,.45)}
345  html.m3d #cap.on{opacity:1;transform:translateX(-50%);pointer-events:auto}
346  html.m3d #capK{font-size:.74rem;letter-spacing:.16em;text-transform:uppercase;color:var(--gold);margin-bottom:6px;font-weight:600}
347  html.m3d #capS{font-family:var(--serif);font-style:italic;font-size:1.06rem;line-height:1.4;color:var(--mut);margin-bottom:8px}
348  html.m3d #capT{font-family:var(--serif);font-weight:600;font-size:1.36rem;line-height:1.3;color:var(--ink)}
349  html.m3d #capList{display:none;margin-top:12px;gap:8px;flex-direction:column}
350  html.m3d #capList.on{display:flex}
351  html.m3d #capHow{font-size:.8rem;color:var(--mut);margin-top:8px}
352  html.m3d .opt{display:flex;gap:10px;align-items:flex-start;text-align:left;width:100%;background:#fff4ec;color:#3a1024;border:2px solid #f0a9bb;
353    border-radius:12px;padding:11px 12px;font-family:var(--serif);font-size:1.12rem;line-height:1.3;cursor:pointer}
354  html.m3d .opt b{flex:none;width:24px;height:24px;border-radius:50%;background:#c23b62;color:#fff;font:600 .8rem/24px var(--sans);text-align:center}
355  html.m3d .opt:hover{background:#ffe1e8}
356  html.m3d .opt.sel{background:#ffd596;border-color:#c98a2e}
357  html.m3d #mir{position:fixed;left:50%;bottom:12px;transform:translateX(-50%) translateY(14px);width:min(640px,calc(100vw - 20px));
358    background:var(--panel);border:1px solid var(--line);border-radius:16px;padding:12px 18px 14px;z-index:32;
359    padding-bottom:max(14px,env(safe-area-inset-bottom));
360    opacity:0;pointer-events:none;transition:opacity .45s,transform .45s;backdrop-filter:blur(6px)}
361  html.m3d #mir.on{opacity:1;transform:translateX(-50%);pointer-events:auto}
362  html.m3d .mrow{margin-bottom:6px}
363  html.m3d .mlab{display:flex;justify-content:space-between;gap:10px;font-size:.88rem;font-weight:600;margin-bottom:2px}
364  html.m3d .mrow.a .who{color:var(--rose)}
365  html.m3d .mrow.b .who{color:var(--violet)}
366  html.m3d .mlab .val{color:var(--mut);font-weight:400}
367  html.m3d .ends{display:flex;justify-content:space-between;font-size:.82rem;color:var(--mut)}
368  html.m3d input[type=range]{width:100%;height:30px;accent-color:#ff8fab;cursor:pointer}
369  html.m3d .mrow.b input[type=range]{accent-color:#b9a4ff}
370  html.m3d #dtxt{font-family:var(--serif);font-size:1.04rem;color:var(--ink);line-height:1.35;min-height:2.7em;margin:4px 0 8px}
371  html.m3d .mfoot{display:flex;justify-content:space-between;align-items:center;gap:12px}
372  html.m3d #hint{position:fixed;left:50%;bottom:22px;transform:translateX(-50%);z-index:31;max-width:calc(100vw - 300px);
373    background:var(--panel);border:1px solid var(--line);border-radius:999px;padding:9px 18px;font-size:.92rem;color:var(--ink);
374    text-align:center;opacity:0;transition:opacity .5s;pointer-events:none}
375  html.m3d #hint.on{opacity:1}
376  html.m3d #hint b{color:var(--gold)}
377  html.m3d #goBtn{position:fixed;right:14px;bottom:18px;z-index:33;display:none}
378  html.m3d #goBtn.on{display:inline-flex}
379  html.m3d #joy{position:fixed;left:18px;bottom:22px;width:116px;height:116px;border-radius:50%;z-index:33;display:none;
380    background:rgba(255,225,232,.16);border:2px solid rgba(255,225,232,.55);touch-action:none}
381  html.m3d #joy.on{display:block}
382  html.m3d #joy i{position:absolute;left:50%;top:50%;width:48px;height:48px;margin:-24px 0 0 -24px;border-radius:50%;background:rgba(255,225,232,.88)}
383  @media (max-width:760px){
384  html.m3d #hint{bottom:150px;max-width:calc(100vw - 28px);border-radius:14px;font-size:.86rem}
385  html.m3d #capS{font-size:.98rem}
386  html.m3d #capT{font-size:1.2rem}
387  html.m3d #rail{display:none}
388  html.m3d #chapmark{max-width:46vw;font-size:.98rem}
389  }
390  html.m3d .btn{display:inline-flex;align-items:center;justify-content:center;gap:8px;background:var(--btn);color:var(--btnink);
391    border:0;border-radius:999px;padding:13px 26px;font:600 1rem var(--sans);letter-spacing:.02em;cursor:pointer;
392    box-shadow:0 6px 22px rgba(255,120,160,.35);transition:transform .15s,box-shadow .15s}
393  html.m3d .btn:hover{transform:translateY(-1px);box-shadow:0 8px 28px rgba(255,120,160,.5)}
394  html.m3d .btn:disabled{opacity:.45;cursor:not-allowed;transform:none}
395  html.m3d .btn.ghost{background:transparent;color:var(--ink);border:1px solid var(--line);box-shadow:none}
396  html.m3d a.btn{text-decoration:none}
397  html.m3d #stage{position:fixed;inset:0;z-index:40;overflow-y:auto;display:none;
398    background:radial-gradient(ellipse at 50% 30%,rgba(60,14,40,.5),rgba(26,6,18,.86))}
399  html.m3d #stage.on{display:block}
400  html.m3d #stage.solid{background:linear-gradient(180deg,#2a0b1c,#1a0612)}
401  html.m3d .wrap{max-width:720px;margin:0 auto;padding:7vh 22px 60px}
402  html.m3d .kicker{font-size:.78rem;letter-spacing:.2em;text-transform:uppercase;color:var(--gold);font-weight:600;margin-bottom:14px}
403  html.m3d h1{font-family:var(--serif);font-weight:600;font-size:clamp(3rem,10vw,5.2rem);line-height:.95}
404  html.m3d h1 span{color:var(--rose)}
405  html.m3d h2.big{font-family:var(--serif);font-weight:600;font-size:clamp(2rem,6vw,3rem);line-height:1.1}
406  html.m3d h2.big span{color:var(--gold)}
407  html.m3d h3{font-family:var(--serif);font-weight:600;font-size:1.5rem;line-height:1.25}
408  html.m3d .rule{width:64px;height:2px;background:linear-gradient(90deg,var(--rose),var(--gold));margin:22px 0}
409  html.m3d .lead{font-family:var(--serif);font-size:1.42rem;line-height:1.5;color:var(--ink)}
410  html.m3d .muted{color:var(--mut);line-height:1.7;font-size:1rem}
411  html.m3d .slogan{font-family:var(--serif);font-style:italic;font-size:1.18rem;color:var(--mut);margin-top:16px}
412  html.m3d .chnum{font-family:var(--serif);font-size:5rem;line-height:1;color:var(--rose)}
413  html.m3d .field{margin:22px 0}
414  html.m3d .field label,html.m3d .flabel{display:block;font-size:.92rem;font-weight:600;color:var(--ink);margin-bottom:8px}
415  html.m3d input[type=text]{width:100%;background:rgba(255,255,255,.08);border:1px solid var(--line);border-radius:12px;padding:13px 14px;
416    color:var(--ink);font:400 1.05rem var(--sans)}
417  html.m3d input[type=text]::placeholder{color:var(--dim)}
418  html.m3d .chips{display:flex;flex-wrap:wrap;gap:8px}
419  html.m3d .chip{padding:10px 16px;border-radius:999px;border:1px solid var(--line);background:rgba(255,255,255,.06);cursor:pointer;font-size:.96rem;color:var(--ink)}
420  html.m3d .chip.sel{background:var(--btn);color:var(--btnink);border-color:var(--btn);font-weight:600}
421  html.m3d .tnote{font-size:.88rem;color:var(--mut);line-height:1.6}
422  html.m3d .keys{display:grid;grid-template-columns:auto 1fr;gap:8px 16px;font-size:.96rem;color:var(--mut)}
423  html.m3d .keys b{color:var(--ink);font-weight:600;white-space:nowrap}
424  html.m3d .card{background:var(--panel2);border:1px solid var(--line);border-radius:16px;padding:20px 20px 14px;margin-top:18px}
425  html.m3d .card.warn{border-color:rgba(255,143,171,.75)}
426  html.m3d .card.good{border-color:rgba(255,213,150,.75)}
427  html.m3d .card p{font-family:var(--serif);font-size:1.18rem;line-height:1.55;margin-bottom:12px;color:var(--ink)}
428  html.m3d .card p em,html.m3d .lead em{color:var(--gold);font-style:italic}
429  html.m3d .card h3{color:var(--rose);margin-bottom:12px}
430  html.m3d .tag{font-size:.74rem;letter-spacing:.16em;text-transform:uppercase;color:var(--gold);font-weight:600;margin-bottom:12px}
431  html.m3d .door{margin:12px 0}
432  html.m3d .dhead{display:flex;justify-content:space-between;font-family:var(--serif);font-size:1.26rem}
433  html.m3d .dbar,html.m3d .tbar{height:8px;border-radius:8px;background:rgba(255,255,255,.15);overflow:hidden;margin:6px 0 4px}
434  html.m3d .dbar i,html.m3d .tbar i{display:block;height:100%;border-radius:8px;width:0;transition:width 1.4s cubic-bezier(.2,.7,.2,1)}
435  html.m3d .dsub{font-size:.88rem;color:var(--mut)}
436  html.m3d .door.win .dname{color:var(--gold);font-weight:600}
437  html.m3d .trow{display:grid;grid-template-columns:150px 1fr 34px;gap:10px;align-items:center;font-size:.94rem;margin-top:10px}
438  html.m3d .trow .tval{text-align:right;font-weight:600}
439  html.m3d .agent{border-left:3px solid var(--line);padding:4px 0 4px 12px;margin:14px 0}
440  html.m3d .agent .ahead{font-weight:600;font-size:.98rem}
441  html.m3d .agent .ahead span{font-weight:400;color:var(--mut);margin-left:8px;font-size:.86rem}
442  html.m3d .agent p{font-size:1.06rem;margin:4px 0 0}
443  html.m3d .acts{display:flex;flex-wrap:wrap;gap:12px;margin-top:26px}
444  html.m3d .foot{font-size:.88rem;color:var(--mut);line-height:1.7;margin-top:26px}
445  html.m3d #help{position:fixed;inset:0;z-index:70;background:rgba(26,6,18,.82);display:none;align-items:center;justify-content:center;padding:18px}
446  html.m3d #help.on{display:flex}
447  html.m3d #help .box{background:var(--panel2);border:1px solid var(--line);border-radius:18px;padding:24px;max-width:500px;width:100%}
448  @media (max-width:520px){
449  html.m3d .trow{grid-template-columns:110px 1fr 30px;font-size:.86rem}
450  }
451  @media print{
452  html.m3d #gl,html.m3d #hud,html.m3d #cap,html.m3d #mir,html.m3d #hint,html.m3d #goBtn,html.m3d #joy,html.m3d #fade,html.m3d #help,html.m3d .acts{display:none!important}
453  html.m3d,html.m3d body{overflow:visible;height:auto;background:#fff;color:#222}
454  html.m3d #stage{position:static;display:block;background:#fff!important;overflow:visible}
455  html.m3d .card{background:#fff;border-color:#bbb;break-inside:avoid}
456  html.m3d .card p,html.m3d .lead,html.m3d h2.big,html.m3d h3,html.m3d .muted,html.m3d .tnote,html.m3d .dsub,html.m3d .foot,html.m3d .trow,html.m3d .dhead,html.m3d .agent p,html.m3d .agent .ahead{color:#222!important}
457  html.m3d .tag,html.m3d .kicker,html.m3d .card p em,html.m3d h2.big span{color:#8a2a4a!important}
458  }
459  
460  /* ── the switch between the two views ── */
461  html.m2d #gl,html.m2d #fade,html.m2d #cap,html.m2d #mir,html.m2d #hint,html.m2d #goBtn,html.m2d #joy,html.m2d #help,html.m2d #tools{display:none!important}
462  html.m2d #hud{display:contents}
463  html.m3d #bg,html.m3d #tint,html.m3d #vig,html.m3d #themeBtn,html.m3d #modeBtn2{display:none!important}
464  #modeBtn2{position:fixed;top:14px;right:128px;z-index:60;display:inline-flex;align-items:center;gap:8px;min-height:44px;padding:10px 16px;
465    cursor:pointer;background:var(--surface);color:var(--ink);border:1px solid var(--border);border-radius:40px;
466    font-family:var(--sans);font-size:.8rem;font-weight:600;letter-spacing:.04em;box-shadow:var(--shadow);transition:.25s}
467  #modeBtn2:hover{border-color:var(--accent);color:var(--accent)}
468  @media(max-width:600px){#modeBtn2{top:10px;right:104px;padding:10px 13px;font-size:.74rem}}
469  @media print{#modeBtn2{display:none!important}}
470  html.m3d .tool.wide{width:auto;padding:0 14px;border-radius:999px;font-size:.84rem;font-weight:600;white-space:nowrap}
471  @media(max-width:520px){html.m3d .tool.wide{padding:0 11px;font-size:.76rem}}
472  html.m2d .msw,html.m3d .msw{display:inline-flex;gap:4px;padding:4px;border-radius:999px;margin:0 0 26px;border:1px solid var(--line)}
473  html.m2d .msw button,html.m3d .msw button{border:0;background:transparent;color:var(--ink);font:600 .9rem var(--sans);padding:10px 18px;border-radius:999px;cursor:pointer;letter-spacing:.02em}
474  html.m2d .msw button.on{background:var(--rose-ink);color:#fff}
475  html.m3d .msw button.on{background:var(--btn);color:var(--btnink)}
476  .msw button:focus-visible{outline:3px solid var(--accent,#ffd596);outline-offset:2px}
477  html.m2d .mnote,html.m3d .mnote{font-size:.88rem;color:var(--mut);margin:0 0 22px}
478  
```

---

### 8.3 · `index.html` — view chosen before first paint

```js
1  /* choose the view before the first paint, so nothing flashes */
2  (function(){var m=null;try{m=new URLSearchParams(location.search).get('mode')||localStorage.getItem('impulse_mode');}catch(e){}document.documentElement.classList.add(m==='classic'?'m2d':'m3d');})();
```

---

### 8.4 · `index.html` — the Questions view, the shared engine, delivery and the PDF copy

```js
   1  
   2  /* ═══════════════════════════════════════════════════════════════
   3     THE BRIDGE — Impulse · v2 "the living cut"
   4     Two threads of light cross the screen for the whole game:
   5     the rose thread (the chosen) and the violet thread (the given).
   6     They begin far apart. As you answer, they braid closer.
   7     At the verdict they meet — or you see exactly why they can't.
   8     ═══════════════════════════════════════════════════════════════ */
   9  
  10  /* ── which view is showing: '3d' (the default) or 'classic' ─────
  11     Both views share one engine and one reading (S). Switching moves the
  12     same, half-finished reading from one view to the other. */
  13  let PLAY_MODE='3d', SWITCHES=0, STARTED=false, FINISHED=false;
  14  
  15  /* ── 0. THE LIVING BACKGROUND ────────────────────────────────── */
  16  /* ── theme ───────────────────────────────────────────────────────
  17     Light is the default: it reads in daylight and on a phone.
  18     The choice is remembered per browser. */
  19  let LIGHT = true;
  20  function applyTheme(t){
  21    LIGHT = (t !== 'dark');
  22    document.documentElement.setAttribute('data-theme', LIGHT ? 'light' : 'dark');
  23    const i=document.getElementById('themeIcon'), x=document.getElementById('themeTxt');
  24    if(i) i.textContent = LIGHT ? '\u263E' : '\u2600';
  25    if(x) x.textContent = LIGHT ? 'Dark' : 'Light';
  26    try{ localStorage.setItem('bridge_theme', LIGHT ? 'light' : 'dark'); }catch(e){}
  27    if(typeof buildRail==='function' && document.getElementById('r_AUT')) buildRail();
  28  }
  29  (function(){
  30    let saved=null;
  31    try{ saved=localStorage.getItem('bridge_theme'); }catch(e){}
  32    // Light always wins by default. Readability is the point; the dark
  33    // theme is an opt-in, not something a system setting imposes.
  34    applyTheme(saved === 'dark' ? 'dark' : 'light');
  35  })();
  36  document.getElementById('themeBtn').addEventListener('click',()=>applyTheme(LIGHT?'dark':'light'));
  37  
  38  const bg = document.getElementById('bg'), bx = bg.getContext('2d');
  39  let W=0,H=0,DPR=1;
  40  function sizeBG(){
  41    DPR=Math.min(2,window.devicePixelRatio||1);
  42    W=innerWidth;H=innerHeight;
  43    bg.width=W*DPR;bg.height=H*DPR;
  44    bg.style.width=W+'px';bg.style.height=H+'px';
  45    bx.setTransform(DPR,0,0,DPR,0,0);
  46  }
  47  sizeBG(); addEventListener('resize',sizeBG);
  48  
  49  /* moods — each chapter is a different room of the same night */
  50  const MOODS={
  51    intro:   {a:[224,87,122], b:[157,134,232], glow:[217,168,96], n:60, tint:'radial-gradient(1200px 800px at 20% -10%, rgba(122,35,56,.24), transparent 60%),radial-gradient(900px 700px at 90% 110%, rgba(106,86,168,.2), transparent 60%)'},
  52    house:   {a:[224,140,90],  b:[217,168,96],  glow:[224,140,90], n:55, tint:'radial-gradient(1100px 760px at 30% -10%, rgba(150,84,32,.22), transparent 60%),radial-gradient(800px 600px at 85% 110%, rgba(122,35,56,.18), transparent 60%)'},
  53    dark:    {a:[95,127,184],  b:[106,86,168],  glow:[120,140,220],n:32, tint:'radial-gradient(1100px 760px at 50% -20%, rgba(30,42,90,.3), transparent 60%),radial-gradient(800px 600px at 50% 120%, rgba(16,10,40,.45), transparent 60%)'},
  54    fork:    {a:[224,87,122],  b:[79,156,150],  glow:[217,168,96], n:55, tint:'radial-gradient(1000px 760px at 8% 50%, rgba(122,35,56,.26), transparent 55%),radial-gradient(1000px 760px at 92% 50%, rgba(28,84,80,.26), transparent 55%)'},
  55    mirror:  {a:[200,200,225], b:[157,134,232], glow:[190,180,230],n:45, tint:'radial-gradient(1100px 760px at 50% -10%, rgba(120,110,180,.2), transparent 60%),radial-gradient(800px 600px at 50% 115%, rgba(60,50,110,.28), transparent 60%)'},
  56    dawn:    {a:[240,180,130], b:[224,120,130], glow:[240,190,140],n:60, tint:'radial-gradient(1200px 800px at 50% 115%, rgba(180,110,60,.24), transparent 60%),radial-gradient(900px 700px at 50% -10%, rgba(122,35,56,.16), transparent 60%)'},
  57    verdict: {a:[217,168,96],  b:[224,87,122],  glow:[217,168,96], n:80, tint:'radial-gradient(1200px 900px at 50% 30%, rgba(150,105,40,.22), transparent 65%),radial-gradient(900px 700px at 50% 110%, rgba(122,35,56,.2), transparent 60%)'}
  58  };
  59  let mood = {...MOODS.intro}, target = MOODS.intro;
  60  function setMood(name){
  61    target = MOODS[name];
  62    document.getElementById('tint').style.background = target.tint;
  63  }
  64  const lerp=(a,b,t)=>a+(b-a)*t;
  65  const lerpC=(a,b,t)=>[lerp(a[0],b[0],t),lerp(a[1],b[1],t),lerp(a[2],b[2],t)];
  66  
  67  /* petals of light */
  68  const P=[];
  69  function spawn(i){
  70    return { x:Math.random()*W, y:Math.random()*H,
  71      r:1+Math.random()*2.6, s:.12+Math.random()*.5,
  72      ph:Math.random()*Math.PI*2, sw:.3+Math.random()*.9,
  73      which:Math.random()<.5?0:1, tw:Math.random()*Math.PI*2 };
  74  }
  75  for(let i=0;i<90;i++) P.push(spawn(i));
  76  
  77  let braid = 0;           // 0 = threads apart, 1 = woven (set by progress)
  78  let braidT = 0;          // eased
  79  let heart = 0;           // verdict flourish 0→1
  80  let t0 = performance.now();
  81  
  82  const reduceMotion = matchMedia('(prefers-reduced-motion: reduce)').matches;
  83  
  84  function threadY(base, x, t, phase, amp){
  85    return base
  86      + Math.sin(x*0.006 + t*0.00042 + phase)*amp
  87      + Math.sin(x*0.0021 - t*0.00027 + phase*1.7)*amp*0.6;
  88  }
  89  function drawThread(col, base, phase, t, alpha){
  90    bx.beginPath();
  91    const amp = lerp(H*0.16, H*0.05, braidT);
  92    for(let x=-20;x<=W+20;x+=14){
  93      const y=threadY(base,x,t,phase,amp);
  94      x===-20?bx.moveTo(x,y):bx.lineTo(x,y);
  95    }
  96    bx.strokeStyle=`rgba(${col[0]|0},${col[1]|0},${col[2]|0},${alpha})`;
  97    bx.lineWidth=1.1; bx.stroke();
  98  }
  99  
 100  function frame(now){
 101    if(PLAY_MODE==='3d'){ requestAnimationFrame(frame); return; }   // paused while the 3D world is showing
 102    const t=reduceMotion?0:now-t0; // frozen wave shape under reduced motion — no continuous crawl
 103    // ease colors + braid
 104    ['a','b','glow'].forEach(k=>{ mood[k]=lerpC(mood[k],target[k],.02); });
 105    mood.n = lerp(mood.n||60, target.n, .02);
 106    braidT = lerp(braidT, braid, .012);
 107    bx.clearRect(0,0,W,H);
 108    bx.globalCompositeOperation = LIGHT ? 'source-over' : 'lighter';
 109  
 110    // the two threads — far apart at first, braiding toward centre
 111    const mid=H*0.52;
 112    const sep = lerp(H*0.26, 0, braidT);
 113    const ph2 = lerp(Math.PI, Math.PI*2, braidT);   // phase difference closes → they weave
 114    for(let pass=0;pass<3;pass++){
 115      const a=(.05-pass*.013)*(1+heart*.8)*(LIGHT?3.1:1);
 116      bx.save(); bx.filter=`blur(${pass*2}px)`;
 117      drawThread(mood.a, mid-sep, 0,   t, a);
 118      drawThread(mood.b, mid+sep, ph2, t, a);
 119      bx.restore();
 120    }
 121  
 122    // petals
 123    const count=Math.round(mood.n);
 124    for(let i=0;i<count;i++){
 125      const p=P[i];
 126      p.tw+=0.03;
 127      if(!reduceMotion){ // spatial drift is skipped under reduced motion; the twinkle (opacity only) stays
 128        p.ph+=0.006*p.sw;
 129        p.y-=p.s;
 130        p.x+=Math.sin(p.ph)*.35;
 131        if(p.y<-10){Object.assign(p,spawn(i));p.y=H+8;}
 132      }
 133      const c=p.which? mood.a: mood.b;
 134      const twinkle=(.35+.3*Math.sin(p.tw))*(LIGHT?.5:1);
 135      const g=bx.createRadialGradient(p.x,p.y,0,p.x,p.y,p.r*4);
 136      g.addColorStop(0,`rgba(${c[0]|0},${c[1]|0},${c[2]|0},${twinkle})`);
 137      g.addColorStop(1,'rgba(0,0,0,0)');
 138      bx.fillStyle=g;
 139      bx.beginPath();bx.arc(p.x,p.y,p.r*4,0,7);bx.fill();
 140    }
 141  
 142    // verdict heart of light where the threads meet
 143    if(heart>0.01 && !LIGHT){
 144      const g=bx.createRadialGradient(W/2,mid,0,W/2,mid,220);
 145      const gl=mood.glow;
 146      g.addColorStop(0,`rgba(${gl[0]|0},${gl[1]|0},${gl[2]|0},${.14*heart})`);
 147      g.addColorStop(1,'rgba(0,0,0,0)');
 148      bx.fillStyle=g;bx.beginPath();bx.arc(W/2,mid,220,0,7);bx.fill();
 149    }
 150  
 151    bx.globalCompositeOperation='source-over';
 152    requestAnimationFrame(frame);
 153  }
 154  requestAnimationFrame(frame);
 155  
 156  /* ── 1. THE THREADS (the eight measures) ─────────────────────── */
 157  const THREADS = [
 158    {k:'AUT', name:'Self-Authorship',    c:'#d9a860', cl:'#8a5a12'},
 159    {k:'KIN', name:'Kinship Pull',       c:'#e0577a', cl:'#a32d52'},
 160    {k:'ANX', name:'Anxious Wiring',     c:'#c96f4a', cl:'#8f4521'},
 161    {k:'AVO', name:'Avoidant Wiring',    c:'#5f7fb8', cl:'#3c5a90'},
 162    {k:'AMB', name:'Ambiguity Tolerance',c:'#4f9c96', cl:'#1f655e'},
 163    {k:'REG', name:'Regret of Inaction', c:'#9d86e8', cl:'#4b3a96'},
 164    {k:'PRS', name:'Inherited Pressure', c:'#b8556e', cl:'#8d2b45'},
 165    {k:'RDY', name:'Readiness',          c:'#cbb27a', cl:'#7a6526'}
 166  ];
 167  
 168  const S = {
 169    name:'', gender:'', age:'', familyVolume:50,
 170    T:{AUT:50,KIN:50,ANX:40,AVO:40,AMB:50,REG:50,PRS:0,RDY:50},
 171    coh:100, mirrors:[], answers:[], external:false,
 172    acc:{expected:null, importance:null},  // family acceptance: recorded, never scored
 173    hist:{rel:'',len:'',love:''}           // optional relationship history (v3.1): recorded, never scored
 174  };
 175  // Stamped on every saved reading so that data collected under different
 176  // calibrations is never mixed by accident. Readings with no "v" are v1.
 177  const INSTRUMENT_VERSION='3.1';
 178  
 179  /* ── 1b. YOUR STORY SO FAR (optional, v3.1) ─────────────────────
 180     Three optional questions about past relationships, asked on the
 181     Threshold in both views. They are saved with the reading for research
 182     only (Dussault, Hojjat & Boone, 2013, found that relationship history
 183     changed how gender related to courtship behaviour). They are never
 184     scored and never change the reading. Nothing about sexual history is
 185     asked. Every question can be skipped or answered "Prefer not to say",
 186     and tapping a chosen answer again clears it. */
 187  const HIST_SKIP='Prefer not to say';
 188  const HIST_Q=[
 189    {k:'rel',  q:'Serious relationships before now', o:['None','One','Two or three','Four or more',HIST_SKIP]},
 190    {k:'len',  q:'The longest one lasted',           o:['Not applicable','Under 6 months','6 months to 2 years','Over 2 years',HIST_SKIP]},
 191    {k:'love', q:'Have you been in love before',     o:['Yes','Not sure','No',HIST_SKIP]}
 192  ];
 193  function histClean(h){
 194    const out={rel:'',len:'',love:''};
 195    HIST_Q.forEach(x=>{ const v=h&&h[x.k]; out[x.k]=x.o.includes(v)?v:''; });
 196    return out;
 197  }
 198  function histHTML(is3d){
 199    const lab=(id,t)=>is3d?`<span class="flabel" id="${id}">${t}</span>`:`<label id="${id}">${t}</label>`;
 200    return `<div class="field histbox">
 201        ${lab('lbl-hist','Your story so far <span style="font-weight:400;opacity:.75">(optional)</span>')}
 202        <p class="tnote" style="margin:0 0 12px">These three are optional and are not scored. They do not change your reading. They help the research see whether past experience changes which path fits. Skip any of them, or tap a chosen answer again to clear it.</p>
 203        ${HIST_Q.map(x=>`<div style="margin:0 0 12px">
 204          <div class="tnote" id="lbl-h${x.k}" style="margin:0 0 6px;color:inherit">${x.q}</div>
 205          <div class="chips" id="h${x.k}" role="group" aria-labelledby="lbl-h${x.k}">${x.o.map(v=>`<div class="chip" data-v="${v}" role="button" tabindex="0" aria-pressed="false">${v}</div>`).join('')}</div>
 206        </div>`).join('')}
 207      </div>`;
 208  }
 209  function histWire(onPick){
 210    HIST_Q.forEach(x=>{
 211      const box=document.getElementById('h'+x.k); if(!box) return;
 212      box.querySelectorAll('.chip').forEach(c=>{
 213        const pick=()=>{
 214          const was=c.classList.contains('sel');
 215          box.querySelectorAll('.chip').forEach(y=>{ y.classList.remove('sel'); y.setAttribute('aria-pressed','false'); });
 216          if(!was){ c.classList.add('sel'); c.setAttribute('aria-pressed','true'); }
 217          S.hist[x.k]=was?'':c.dataset.v;
 218          if(onPick) onPick();
 219        };
 220        c.onclick=pick;
 221        c.onkeydown=e=>{ if(e.key==='Enter'||e.key===' '){ e.preventDefault(); pick(); } };
 222      });
 223    });
 224  }
 225  
 226  /* ── 2. THE SCENARIOS ────────────────────────────────────────── */
 227  const CHAPTERS = [
 228    {n:'I', mood:'house', t:'The House You Grew Up In',
 229     b:'Before anyone asks who you will marry, someone already taught you what a marriage is. Usually without saying a word. Walk back through that house. The lights are still on.'},
 230    {n:'II', mood:'dark', t:'The Room With No Lights',
 231     b:'This chapter is not about romance. It is about what you do when the person you love goes quiet, and you cannot see their face, and the only voice left in the room is yours.'},
 232    {n:'III', mood:'fork', t:'The Fork',
 233     b:'Two doors. One you open. One is opened for you. The difference is not comfort — it is who holds the story afterwards, and who you get to blame when the story turns.'},
 234    {n:'IV', mood:'mirror', t:'The Mirror',
 235     b:'Here you answer everything twice. Once as yourself. Once as the person the world expects you to be. The distance between those two answers is the most honest number in this whole reading — and no one has ever measured yours.'},
 236    {n:'V', mood:'dawn', t:'Ten Years From Now',
 237     b:'You are older now. The choice is long made; the wedding photographs have started to look like photographs of other people. These are not questions about the future. They are questions about what you can forgive yourself for.'},
 238    {n:'VI', mood:'intro', t:'The Doorstep',
 239     b:'One last room, and it is not about which door. It is about whether you are standing in front of any door yet, and who is standing behind you when you knock.'}
 240  ];
 241  
 242  const Q = [
 243  /* Calibration v2.0 (16 Nov 2026). Rules this table now follows, and which
 244     test/engine.test.mjs enforces:
 245       - a scenario moves at most two traits;
 246       - Readiness is moved only by its own items in Chapter VI;
 247       - every scored trait is fed by at least four scenarios;
 248       - from its starting value each trait can reach both ends of the scale.
 249     The two acceptance items carry no weights: they are recorded for
 250     research and never change a door. */
 251  /* ── CHAPTER I · KINSHIP (with self-authorship) ────────────── */
 252  
 253  {ch:0, s:"Dinner. The good plates, which means something is being discussed. Your chair is the one you have sat in since you were seven.",
 254   t:"You are nineteen. You've made a decision your parents disagree with — nothing dramatic. A course. A city. Nobody shouts. Your mother just goes quiet.",
 255   o:[
 256    {t:"The silence works. I fold before dessert.",                  w:{KIN:6,AUT:-6}},
 257    {t:"I hold. But I carry that silence around for weeks.",         w:{KIN:6,AUT:5}},
 258    {t:"I hold, and I let her carry it.",                            w:{KIN:-4,AUT:8}},
 259    {t:"I never made the decision. I checked first.",                w:{AUT:-9}}]},
 260  
 261  {ch:0, s:"Every house has a weather. Some houses you could cry in. Some houses you learned to close the door first.",
 262   t:"Be honest about that house. When something went wrong for you, what did it become?",
 263   o:[
 264    {t:"A place that closed around me. Warm.",                       w:{KIN:8}},
 265    {t:"A place that had strong opinions about it.",                 w:{KIN:2}},
 266    {t:"A place I didn't tell.",                                     w:{KIN:-10}},
 267    {t:"A place that needed me to be fine.",                         w:{KIN:-3}}]},
 268  
 269  {ch:0, s:"A living room full of relatives. Sweets on a tray. Two families performing ease at each other, and in the middle of it, your cousin — smiling the smile you know is their public one.",
 270   t:"The match is good on paper. Everyone is pleased. Watching it happen — what actually moves in your chest?",
 271   o:[
 272    {t:"Relief. Somebody is holding the map.",                       w:{KIN:8}},
 273    {t:"Curiosity. It could work. It often does.",                   w:{KIN:2}},
 274    {t:"A small cold thing. It looks like a transaction.",           w:{KIN:-8}},
 275    {t:"Nothing about them. I'm calculating when it's my turn.",     w:{}}]},
 276  
 277  {ch:0, s:"Imagine the wedding happened anyway. Your side of the hall, half empty. The photographs are beautiful and everyone in them is doing arithmetic.",
 278   t:"You married someone your family never accepted. Never cruel — just never warm. How long before that costs you something real?",
 279   o:[
 280    {t:"Day one. It would cost me on day one.",                      w:{KIN:8}},
 281    {t:"Three or four years. Around the first child.",               w:{KIN:3}},
 282    {t:"It would cost them. Not me.",                                w:{KIN:-8}},
 283    {t:"I don't know. And that not-knowing is the frightening part.",w:{}}]},
 284  
 285  {ch:0, s:"You have the receipts, the dates, the screenshot. You are, for once, unambiguously right. The proof is warm in your pocket all through dinner.",
 286   t:"Your parents are wrong about something that matters, and you can prove it. What do you do with the proof?",
 287   o:[
 288    {t:"Keep it. Being right isn't worth the room.",                 w:{KIN:7,AUT:-4}},
 289    {t:"Show it gently, and let them keep their face.",              w:{KIN:4,AUT:5}},
 290    {t:"Put it on the table.",                                       w:{AUT:9}},
 291    {t:"Show it to everyone except them.",                           w:{KIN:-4,c:-8}}]},
 292  
 293  /* ── CHAPTER II · ATTACHMENT (anxious, avoidant) ───────────── */
 294  
 295  {ch:1, s:"The phone is face-down. You turned it face-down on purpose, which is how you know it has already won.",
 296   t:"Someone you love hasn't replied in nine hours. Nothing is wrong. Nine hours.",
 297   o:[
 298    {t:"I haven't checked. Genuinely.",                              w:{ANX:-6,AVO:4}},
 299    {t:"I've checked. I'm fine. I've checked again.",                w:{ANX:8}},
 300    {t:"I've built three explanations and two of them end with me alone.", w:{ANX:11}},
 301    {t:"I noticed. And I let it be nine hours.",                     w:{ANX:-12,AVO:-6}}]},
 302  
 303  {ch:1, s:"The kind of fight where afterwards you both stand very still, surprised at the size of what came out. And then — they move first.",
 304   t:"A real fight. Voices. Then they stop, and step toward you.",
 305   o:[
 306    {t:"I step toward them.",                                        w:{ANX:-8,AVO:-10}},
 307    {t:"I need the room first. Then I can.",                         w:{AVO:5}},
 308    {t:"I hold on, so they can't leave the room.",                   w:{ANX:11}},
 309    {t:"I go very calm and very far away — still standing there.",   w:{AVO:11}}]},
 310  
 311  {ch:1, s:"They call you before they call anyone else. For everything. The good news, the flat tire, the 2am spiral. You are the first number.",
 312   t:"What does it feel like when someone needs you a great deal?",
 313   o:[
 314    {t:"Like being chosen.",                                         w:{ANX:5,AVO:-6}},
 315    {t:"Like being useful — which I confuse with being loved.",      w:{ANX:9}},
 316    {t:"Like a weight I agreed to carry.",                           w:{AVO:10}},
 317    {t:"Like an ordinary Tuesday.",                                  w:{ANX:-10,AVO:-8}}]},
 318  
 319  {ch:1, s:"Sunday morning. Tea going cold. They are reading in the next room and you can hear the pages turn. Nothing is happening. Nothing has happened for months.",
 320   t:"The relationship is calm. Six months of calm. No drama, no crisis, no proving.",
 321   o:[
 322    {t:"That is the entire point.",                                  w:{ANX:-12,AVO:-8}},
 323    {t:"I keep waiting for the part where it turns.",                w:{ANX:9}},
 324    {t:"I get restless. I miss the electricity.",                    w:{ANX:7}},
 325    {t:"I start pulling back without deciding to.",                  w:{AVO:11}}]},
 326  
 327  {ch:1, s:"There is a door in you that certain conversations walk past. Everyone who loves you has stood outside it at some point, not knowing it was there.",
 328   t:"You have been hurt in a way you have never told anyone. Where does it live now?",
 329   o:[
 330    {t:"I told someone. It's smaller now.",                          w:{ANX:-10,AVO:-10}},
 331    {t:"It lives in how quickly I leave.",                           w:{AVO:11}},
 332    {t:"It lives in how hard I hold.",                               w:{ANX:11}},
 333    {t:"Still sealed. I'd rather not open it.",                      w:{AVO:6}}]},
 334  
 335  /* ── CHAPTER III · SELF-AUTHORSHIP & AMBIGUITY ─────────────── */
 336  
 337  {ch:2, s:"A thought experiment with teeth. Two whole lives, laid out side by side like coats. You may put on exactly one.",
 338   t:"In one life, you chose — and it is harder. In the other, it was chosen for you — and it is easier. Both end well. Both.",
 339   o:[
 340    {t:"The one I chose. Obviously.",                                w:{AUT:9}},
 341    {t:"The one I chose — and I'd need to say that out loud sometimes.", w:{AUT:4}},
 342    {t:"The easier one. I'm not performing anything for anyone.",    w:{AUT:-10}},
 343    {t:"I want to have chosen the easier one.",                      w:{AUT:2,c:-10}}]},
 344  
 345  {ch:2, s:"You know their coffee order and their mother's name and the exact sound of their key in the door. And still — the question sits with you at breakfast.",
 346   t:"Six months in, and you still do not know if this is it.",
 347   o:[
 348    {t:"Six months is nothing. Keep going.",                         w:{AMB:12}},
 349    {t:"Six months means something is already wrong.",               w:{AMB:-12}},
 350    {t:"I'd ask them where we are.",                                 w:{AMB:-3}},
 351    {t:"I'd stay, and quietly start locating the exit.",             w:{AMB:-5,c:-8}}]},
 352  
 353  {ch:2, s:"An aunt did the work. Photographs, professions, families known for two generations. It arrives folded, like a menu, like a blessing, like a trap — you can't decide which.",
 354   t:"Someone hands you a shortlist. Three people. All genuinely good, all vetted, all willing.",
 355   o:[
 356    {t:"Thank god. Let's start.",                                    w:{AUT:-9,KIN:2}},
 357    {t:"I'll meet them. My terms, my pace, my no.",                  w:{AUT:6,KIN:5}},
 358    {t:"A list of people is not a list of people.",                  w:{AUT:9,KIN:-3}},
 359    {t:"I'd meet all three, choose none, and do it again next year.",w:{c:-6}}]},
 360  
 361  {ch:2, s:"Years from now, someone young will ask you — half joking, entirely serious — how you knew. You will give them one sentence. This one.",
 362   t:"What actually makes a marriage <em>yours</em>?",
 363   o:[
 364    {t:"That I picked it.",                                          w:{AUT:9}},
 365    {t:"That I stayed in it.",                                       w:{AUT:-4,KIN:-2}},
 366    {t:"That both families are in the photograph.",                  w:{KIN:7}},
 367    {t:"That I could have left, and didn't.",                        w:{AUT:5,KIN:3}}]},
 368  
 369  {ch:2, s:"A sealed envelope on the left. An open horizon on the right. Whichever you touch, the other one turns to smoke — and you will remember the smoke.",
 370   t:"Certainty now, or the possibility of something better later. No take-backs either way.",
 371   o:[
 372    {t:"Certainty. I know what uncertainty does to me.",             w:{AMB:-12}},
 373    {t:"Possibility. I'd rather ache than settle.",                  w:{AMB:12}},
 374    {t:"Certainty — and I'd wonder about it for years.",             w:{AMB:-4,c:-6}},
 375    {t:"Depends entirely on the day you ask me.",                    w:{AMB:2,c:-12}}]},
 376  
 377  {ch:2, s:"A date is being discussed. Hall, guest list, the colour of things. And there is still one part of this person you have not worked out — nothing alarming, only unknown.",
 378   t:"The date is being set and there is something about them you still have not figured out. What do you do with that?",
 379   o:[
 380    {t:"Go ahead. Nobody is ever fully known.", w:{AMB:12}},
 381    {t:"Go ahead, though it keeps me up some nights.", w:{AMB:4}},
 382    {t:"Slow everything down until I know.", w:{AMB:-6}},
 383    {t:"I cannot sign anything with a question still open.", w:{AMB:-12}}]},
 384  
 385  {ch:2, s:"Which city. Whose work comes first. Where the money goes. Two months to the day, and none of it has been settled.",
 386   t:"Large parts of the future are still undecided this close to the wedding. How does that sit with you?",
 387   o:[
 388    {t:"Fine. We will work it out as we go.", w:{AMB:12}},
 389    {t:"A little tight, but I can carry it.", w:{AMB:4}},
 390    {t:"I need at least the main things fixed first.", w:{AMB:-6}},
 391    {t:"I cannot rest until there is a plan.", w:{AMB:-12}}]},
 392  
 393  /* ── CHAPTER V · REGRET ────────────────────────────────────── */
 394  
 395  {ch:4, s:"Rain on the windscreen. The groceries going warm in the back seat. You could go inside. You don't, not yet. This is the only room in your life that is entirely yours.",
 396   t:"Ten years from now. You are alone in a parked car, engine off. Which sentence arrives?",
 397   o:[
 398    {t:"“I should have tried.”",                            w:{REG:9}},
 399    {t:"“I shouldn't have blown up my life for that.”",     w:{REG:-9}},
 400    {t:"“I did it right, and I still don't know if it was mine.”", w:{REG:5}},
 401    {t:"No sentence arrives. I'm alright.",                          w:{REG:-3}}]},
 402  
 403  {ch:4, s:"They are sixteen and furious and standing in your kitchen, asking how you could possibly understand. And you realise you are about to hand them the sentence you built your life on.",
 404   t:"Which regret would you rather one day explain to a child of your own?",
 405   o:[
 406    {t:"“I chose someone, and it was hard.”",               w:{REG:8}},
 407    {t:"“I listened to people who loved me.”",              w:{REG:-8}},
 408    {t:"“I waited too long to be sure.”",                   w:{REG:4}},
 409    {t:"Neither. I want a third answer.",                            w:{}}]},
 410  
 411  {ch:4, s:"An anniversary dinner, the twentieth. The waiter assumes you're happy, and he is not wrong, exactly. Across the table: the most familiar face in the world.",
 412   t:"Twenty years in. The marriage is good. Not thrilling — steady, kind, unsurprising.",
 413   o:[
 414    {t:"That is the definition of success.",                         w:{REG:-8}},
 415    {t:"That's a slow death, and I'd feel it by year five.",         w:{REG:9}},
 416    {t:"Good. And I'd need one thing that is only mine.",            w:{REG:3}},
 417    {t:"I'd stay, and quietly stop being there.",                    w:{REG:4}}]},
 418  
 419  {ch:4, s:"A friend from years back married the person everyone warned them about. It lasted six years and ended badly. Over tea they tell you, quite calmly, that they would do it again.",
 420   t:"Your friend says the marriage that failed was still worth choosing. What do you feel as you hear it?",
 421   o:[
 422    {t:"I understand completely.", w:{REG:9}},
 423    {t:"I admire it, but I could not live it.", w:{REG:3}},
 424    {t:"That sounds like pride talking.", w:{REG:-5}},
 425    {t:"Six lost years are six lost years.", w:{REG:-9}}]},
 426  
 427  {ch:4, s:"You are clearing out an old phone. In the drafts there is a message you wrote to someone, years ago, and never sent.",
 428   t:"An unsent message to someone you never told. What is the feeling now?",
 429   o:[
 430    {t:"It still stings. I should have sent it.", w:{REG:9}},
 431    {t:"A small ache, and then it passes.", w:{REG:4}},
 432    {t:"Relief. Sending it would have complicated everything.", w:{REG:-6}},
 433    {t:"Nothing much. I rarely think about roads not taken.", w:{REG:-9}}]},
 434  
 435  {ch:4, s:"Two versions of you at sixty, on the same bench. One took the risk and paid for it. The other played safe and still wonders.",
 436   t:"Which of those two older versions of you would you rather sit beside?",
 437   o:[
 438    {t:"The one who took the risk, scars and all.", w:{REG:9}},
 439    {t:"The risk-taker, though I would want to know the cost first.", w:{REG:4}},
 440    {t:"The careful one. Wondering is cheaper than losing.", w:{REG:-6}},
 441    {t:"The careful one, without a second thought.", w:{REG:-9}}]},
 442  
 443  /* ── CHAPTER VI · ACCEPTANCE (recorded, not scored) & READINESS ──── */
 444  
 445  {ch:5, acc:'expected', s:"Picture bringing home someone you found entirely by yourself. No introduction, no aunt, no family hand in it at all.",
 446   t:"If you chose your own partner, how would your family most likely respond?",
 447   o:[
 448    {t:"They would welcome them.", v:3, w:{}},
 449    {t:"They would come round, given time.", v:2, w:{}},
 450    {t:"They would tolerate it, coldly.", v:1, w:{}},
 451    {t:"They would not accept it.", v:0, w:{}}]},
 452  
 453  {ch:5, acc:'importance', s:"Now move the picture forward some years. The marriage is real and ordinary, with their blessing or without it.",
 454   t:"How much does your family's acceptance of your partner matter to how the marriage would feel to you?",
 455   o:[
 456    {t:"It is essential. I could not be at peace without it.", v:3, w:{}},
 457    {t:"It matters a great deal, but I could live without it.", v:2, w:{}},
 458    {t:"It would be good to have. It would not change much.", v:1, w:{}},
 459    {t:"It does not matter to me.", v:0, w:{}}]},
 460  
 461  {ch:5, s:"Not the list you'd post. Not the list your friends would clap for. The real one — the one you'd only say with the lights off.",
 462   t:"Right now, honestly — could you name what you <em>need</em> from a partner? Not what you like. Need.",
 463   o:[
 464    {t:"Yes. Three things. I could say them out loud right now.",    w:{RDY:10}},
 465    {t:"Roughly. I'd fumble it.",                                    w:{RDY:3}},
 466    {t:"No. I'd describe a person instead of a need.",               w:{RDY:-6}},
 467    {t:"Nobody has ever asked me that.",                             w:{RDY:-8}}]},
 468  
 469  {ch:5, s:"Think of the last real disagreement you had with someone close to you. Not the subject. The part afterwards.",
 470   t:"When you turn out to be the one who was wrong, what usually happens next?",
 471   o:[
 472    {t:"I say so, usually the same day.", w:{RDY:10}},
 473    {t:"I say so in the end, once I have cooled down.", w:{RDY:4}},
 474    {t:"I show it by being kind. I do not say the words.", w:{RDY:-5}},
 475    {t:"I wait for it to be forgotten.", w:{RDY:-10}}]},
 476  
 477  {ch:5, s:"Your ordinary week exactly as it is now: the work, the sleep, the money, the people you already answer to.",
 478   t:"If a partner joined your life this month, how much room is there for them?",
 479   o:[
 480    {t:"Real room. I could change things without resenting it.", w:{RDY:10}},
 481    {t:"Some room, if they are patient with me.", w:{RDY:4}},
 482    {t:"Very little. My life is full, or not yet settled.", w:{RDY:-6}},
 483    {t:"None. I would be adding a person to a fire.", w:{RDY:-10}}]},
 484  
 485  {ch:5, s:"Much of a marriage is a list of dull things. Bills. Relatives. Illness. Whose turn it is.",
 486   t:"How do you honestly feel about the unromantic part of sharing a life?",
 487   o:[
 488    {t:"That is most of it, and I am ready for that.", w:{RDY:10}},
 489    {t:"I accept it. I do not look forward to it.", w:{RDY:4}},
 490    {t:"I would rather not think about it yet.", w:{RDY:-5}},
 491    {t:"If it comes to that, something has gone wrong.", w:{RDY:-10}}]},
 492  
 493  {ch:5, s:"Last one. Close your eyes if you need to. Empty hall. No audience, no aunties, no group chat, no God watching through anyone else's eyes. Just you and the choice.",
 494   t:"If no one — not one single person — would ever know or judge your choice, does the choice change?",
 495   o:[
 496    {t:"No. Same answer.",                                           w:{RDY:10,c:12}},
 497    {t:"Yes. Completely.",                                           w:{RDY:-8,c:-20,ext:1}},
 498    {t:"It gets easier. Not different.",                             w:{RDY:5,c:6}},
 499    {t:"I don't know who I'd be without the judging.",               w:{RDY:-10,c:-16,ext:1}}]}
 500  ];
 501  
 502  /* ── 3. THE MIRROR ───────────────────────────────────────────── */
 503  const MIRROR = [
 504   {s:"Two people at the edge of becoming something. One of them has to say it first, and saying it first is a kind of falling.",
 505    t:"Who moves first? Who says the thing that cannot be taken back?",
 506    L:"They should", R:"I should"},
 507   {s:"Two careers, one city between them. The boxes are flat-packed in the hallway, waiting to find out whose books go in them.",
 508    t:"One of you gives up a city for the other's work. Who packs?",
 509    L:"I do", R:"They do"},
 510   {s:"The bill arrives. One of you reaches faster, and both of you notice, and neither of you says anything about what it means.",
 511    t:"One of you earns significantly more. How much does that reshape the marriage?",
 512    L:"Not at all", R:"It defines it"},
 513   {s:"Mid-argument. Something true and hot is rising in your throat, and somewhere behind your eyes a voice says: careful — remember what you're supposed to be.",
 514    t:"In a fight, how much feeling is allowed to show on your face?",
 515    L:"None. Stay level.", R:"All of it."},
 516   {s:"Another birthday. The candles get counted twice — once by you, once by everyone who loves you and has opinions about your timeline.",
 517    t:"The clock. How much does age press on the decision?",
 518    L:"It doesn't", R:"It runs everything"},
 519   {s:"A phone call in the night, a parent's voice suddenly older than you remembered. Someone will rearrange their whole life now. The question is whose life bends.",
 520    t:"After the wedding — whose parents get cared for, and by whom?",
 521    L:"Each side carries its own", R:"It lands on me"}
 522  ];
 523  
 524  /* ── 4. ENGINE ───────────────────────────────────────────────── */
 525  const clamp=(v,a=0,b=100)=>Math.max(a,Math.min(b,v));
 526  const tc=t=>(LIGHT&&t.cl)?t.cl:t.c;   // theme-correct thread colour
 527  const agc=a=>(LIGHT&&a.cl)?a.cl:a.c;  // same, for council agents
 528  const el=id=>document.getElementById(id);
 529  const stage=el('stage');
 530  
 531  function apply(w){
 532    for(const k in w){
 533      if(k==='c'){ S.coh=clamp(S.coh+w.c); continue; }
 534      if(k==='ext'){ S.external=true; continue; }
 535      S.T[k]=clamp(S.T[k]+w[k]);
 536    }
 537    paintRail();
 538  }
 539  function buildRail(){
 540    el('rail').innerHTML = THREADS.map(t=>
 541      `<div class="thread"><i id="r_${t.k}" style="background:${tc(t)};height:${S.T[t.k]}%"></i></div>`).join('');
 542  }
 543  function paintRail(){
 544    THREADS.forEach(t=>{ const n=el('r_'+t.k); if(n) n.style.height=S.T[t.k]+'%'; });
 545  }
 546  
 547  const TOTAL = Q.length + MIRROR.length;
 548  let answered = 0;
 549  function progress(){
 550    el('prog').firstElementChild.style.width = (answered/TOTAL*100)+'%';
 551    braid = answered/TOTAL;          // the threads weave as you answer
 552  }
 553  
 554  function score(){
 555    const T=S.T, SEC = clamp(100 - Math.max(T.ANX,T.AVO) + 8);
 556    // insecurity costs every door, just in different currencies — avoidance weighs
 557    // heavier on the chosen path, anxiety heavier on the given one
 558    const SECL = clamp(100 - (0.65*T.AVO + 0.45*T.ANX) + 12);
 559    let love = .30*T.AUT + .20*T.AMB + .20*T.REG + .15*(100-T.KIN) + .15*SECL;
 560    let arr  = .30*T.KIN + .20*(100-T.AMB) + .20*(100-T.REG) + .15*(100-T.AUT) + .15*SEC;
 561    let bri  = .45*Math.min(T.AUT,T.KIN) + .25*(58-Math.abs(T.AUT-T.KIN)) + .15*T.AMB + .15*SEC;
 562  
 563    // inherited pressure taxes the doors that require standing against the room
 564    love -= T.PRS*0.14;
 565    bri  -= T.PRS*0.05;
 566  
 567    const sum=love+arr+bri;
 568    const pct={love:love/sum*100, arranged:arr/sum*100, bridge:bri/sum*100};
 569    const rank=Object.keys(pct).sort((a,b)=>pct[b]-pct[a]);
 570    const gap=pct[rank[0]]-pct[rank[1]];
 571    const conf = gap>14?'Clear' : gap>6?'Leaning' : 'Split';
 572    return {pct,rank,gap,conf,SEC};
 573  }
 574  
 575  const DOOR={
 576    love:{n:'The Chosen', s:'Love marriage', c:'linear-gradient(90deg,#7a2338,#e0577a)', g:'♥',
 577      line:'You need the decision to be yours. Not because you are stubborn — because a life handed to you would never quite feel like it happened to you.'},
 578    arranged:{n:'The Given', s:'Arranged marriage', c:'linear-gradient(90deg,#3b2f6b,#9d86e8)', g:'◈',
 579      line:'You draw strength from structure and from being held by something larger than yourself. Certainty first. Intimacy earned afterwards, slowly, on purpose.'},
 580    bridge:{n:'The Bridge', s:'Assisted — family opens the door, you walk through it', g:'⌒',
 581      c:'linear-gradient(90deg,#6b5220,#d9a860)',
 582      line:'You hold two needs at once: to belong, and to have chosen. You are not fence-sitting. You are asking for both, and both is a real architecture — with its own real cost.'}
 583  };
 584  
 585  function failure(top){
 586    const T=S.T;
 587    if(T.RDY<45) return {n:'Neither door yet',
 588      p:["Not a verdict against you — a verdict about timing. Your readiness reads at "+Math.round(T.RDY)+", and readiness is not the same thing as wanting it. Everything above this line describes the shape you'll have when you get there.",
 589         "Right now the honest instruction is: don't pick a door. Pick a year."]};
 590    if(S.coh<50) return {n:'The unnamed fight',
 591      p:["Your answers contradict each other in a specific, patterned way — that isn't carelessness, it's a person arguing with somebody who isn't in the room.",
 592         "You will bring that argument into a marriage and your partner will think it is about them. Name the other voice before you marry anyone. Say the name out loud."]};
 593    if(top==='love' && T.ANX>60) return {n:'Disillusionment through intensity',
 594      p:["You are wired to read intensity as proof. The chase feels like aliveness; the calm that comes after feels, quietly, like loss.",
 595         "The risk is not that you pick the wrong person. It's that you pick the right one and mistake peace for the end of love. Watch for the month it goes still. That month is the test, not the ending."]};
 596    if(top==='love' && T.PRS>35) return {n:'The price you did not read',
 597      p:["You'll win the fight. That part I'd bet on. The instalments are the part nobody warns you about — the ten years of small cold rooms and half-invitations afterwards.",
 598         "You can absolutely pay it. But price it out loud, with the actual person, before the wedding — not during the third year, in a kitchen, at midnight."]};
 599    if(top==='arranged' && T.AUT>60) return {n:'The quiet resignation',
 600      p:["Nothing will be wrong. That is precisely the problem. Your self-authorship reads at "+Math.round(T.AUT)+", which means a good life you didn't choose will eventually register as a life that happened near you.",
 601         "If you take this door, take it loudly. Insist on the veto. Insist on the meetings, the no, the second no. A door you walked through is survivable; a door you were carried through is not."]};
 602    if(top==='arranged' && T.AVO>60) return {n:'Two polite strangers',
 603      p:["This is the most deceptive failure in the whole system, because from the outside it looks like a successful marriage — for twenty years.",
 604         "Structure lets you be married without being known, and you are wired to accept that trade without noticing you made it. Build one deliberate ritual of disclosure. Something small and regular and non-negotiable."]};
 605    if(top==='bridge' && T.AMB<40) return {n:'Paralysis at the bridge',
 606      p:["Infinite optionality plus a permanent safety net means no choice ever has to become final — and you have a low tolerance for the unresolved, so this will grind you.",
 607         "Set a real limit. A number of meetings, a date on a calendar. The Bridge only works for people who are willing to eventually burn it."]};
 608    return {n:'The drift',
 609      p:["No single fault line dominates your profile, which is genuinely good news — but under stress, people don't stay at their strongest door. They drift to their second.",
 610         "Yours is "+DOOR[score().rank[1]].n+". Know that in advance, so that when you drift you can at least see yourself doing it."]};
 611  }
 612  
 613  function theAsk(top){
 614    const T=S.T, a=[];
 615    if(T.ANX>58) a.push("Someone whose reassurance is <em>boring</em> — steady, unprompted, unearned. You do not need a person who proves it. You need a person who doesn't make you ask.");
 616    if(T.AVO>58) a.push("Someone who can be near you without needing you to perform closeness on demand — and who will still, gently, refuse to let you disappear.");
 617    if(T.AUT>62) a.push("Someone who has their own life and does not require you to be the plot of theirs. Being needed too much will read to you as being spent.");
 618    if(T.KIN>62) a.push("Someone who is genuinely good with your family — not tolerant of them. Tolerance runs out around year four.");
 619    if(T.AMB<42) a.push("Someone who states things plainly. Ambiguity is not romance to you; it is a low-grade fever.");
 620    if(T.PRS>35) a.push("Someone who can hear the inherited script in your head and not take it personally when it speaks louder than you do.");
 621    if(T.REG>62) a.push("Someone worth the story. You will be telling yourself this story for fifty years — make sure it holds up in the retelling.");
 622    if(!a.length) a.push("Someone unremarkable in the best possible sense: consistent, curious about you after the novelty ends, and unbothered by silence.");
 623    return a.slice(0,4);
 624  }
 625  
 626  const INVOICE={
 627    love:"You will not be able to blame anyone. Every hard year is a year you signed for. That is the freedom and that is the bill — they are the same item.",
 628    arranged:"You are trading the peak for the floor. There will very likely never be a night you describe as the best of your life. In exchange, there will very likely never be a night you cannot get through.",
 629    bridge:"You are asking two systems to both approve of you — yourself and your family. When they disagree, and they will, no one can break the tie. You'll have to, and you'll have to do it alone."
 630  };
 631  
 632  /* ═══════════════════════════════════════════════════════════════
 633     THE COUNCIL — six specialists, a router, and a synthesiser.
 634     The arithmetic engine above produces a number. The council
 635     produces an argument. They are allowed to disagree, and when
 636     they do, the reader gets to watch.
 637     ═══════════════════════════════════════════════════════════════ */
 638  const dev=(v,mid)=>Math.abs(v-mid);
 639  
 640  const AGENTS=[
 641  { id:'attachment', name:'Attachment', domain:'Chapter II · the room with no lights', c:'#5f7fb8', cl:'#3c5a90',
 642    run(T){
 643      const rel=clamp(28+Math.max(dev(T.ANX,40),dev(T.AVO,40))*1.5);
 644      if(T.ANX>58&&T.AVO>58) return {rel:100,lean:null,conf:35,
 645        finding:"You reach for closeness and brace against it in the same breath. From where you stand every door looks like a trap — not because the doors are bad, but because your wiring reads arrival itself as risk.",
 646        concern:"This is the profile most likely to leave a good marriage for reasons it cannot name afterwards."};
 647      if(T.ANX>58) return {rel,lean:'bridge',conf:66,
 648        finding:"You read silence as information; it usually isn't. A door your family opened <em>and</em> you walked through hands you two guarantees instead of one — and you are someone who needs two.",
 649        concern:"Watch the month it goes calm. You are built to read peace as withdrawal."};
 650      if(T.AVO>58) return {rel,lean:'arranged',conf:62,
 651        finding:"Structure genuinely suits you. It lets a marriage run without requiring you to perform closeness on a schedule you did not set.",
 652        concern:"That is also the trap. Structure will let you stay married twenty years without ever being known inside it."};
 653      return {rel:Math.min(rel,42),lean:null,conf:24,
 654        finding:"Attachment is not what decides this for you. You move toward people under stress, which is the most protective thing in this entire reading.",
 655        concern:"None worth naming. You will survive either door."};
 656    }},
 657  
 658  { id:'kinship', name:'Kinship', domain:'Chapter I · the house you grew up in', c:'#e0577a', cl:'#a32d52',
 659    run(T){
 660      const rel=clamp(34+dev(T.KIN,50)*1.5);
 661      if(T.KIN>=65&&T.AUT>=58) return {rel,lean:'bridge',conf:78,
 662        finding:"You need the blessing and you need the choice. Read that again — not one softened by the other. Both, at full strength, which is why one door alone has never sounded right to you.",
 663        concern:"When the two disagree, nobody can break the tie for you."};
 664      if(T.KIN>=65) return {rel,lean:'arranged',conf:72,
 665        finding:"You marry into a net rather than a void. That net has weight, and weight is not the same thing as a cage — the pull you feel is a resource, not a failure of nerve.",
 666        concern:"A partner your family merely tolerates will not survive year four."};
 667      if(T.KIN<=38) return {rel,lean:'love',conf:70,
 668        finding:"You are unusually free of the room's opinion. Freedom of this shape is often the residue of a net that failed you once, which is worth knowing before you call it strength.",
 669        concern:"You may underestimate how much you will want that net back at thirty-five."};
 670      return {rel:Math.min(rel,55),lean:'bridge',conf:38,
 671        finding:"Family registers at a normal, negotiable volume. It will shape this decision without deciding it.",
 672        concern:"Nothing structural. Keep it that way by asking early rather than assuming."};
 673    }},
 674  
 675  { id:'mirror', name:'Mirror', domain:'Chapter IV · want versus expectation', c:'#b8556e', cl:'#8d2b45',
 676    run(T,ctx){
 677      const rel=clamp(12+T.PRS*1.2);
 678      const widest=(ctx.mirrors||[]).slice().sort((a,b)=>b.d-a.d)[0];
 679      const q=widest?`"${widest.t}"`:'the widest scenario';
 680      if(T.PRS<18) return {rel,lean:null,conf:20,
 681        finding:"Almost nothing to report, and that is the report. You want roughly what you were taught to want — genuinely low friction, and a strength rather than a lack of imagination.",
 682        concern:"None. This is the quietest result this agent can return."};
 683      if(T.PRS>=45&&T.AUT>58) return {rel,lean:'bridge',conf:74,
 684        finding:"You carry a loud inherited script and a strong will, and they do not agree. Your widest gap was "+q+". A door the room already sanctions costs you far less to walk through.",
 685        concern:"Love marriage is not wrong for you — it is <em>expensive</em> for you, and nobody prices it out loud beforehand."};
 686      if(T.PRS>=45) return {rel,lean:'arranged',conf:58,
 687        finding:"The gap between what you want and what is expected of you is wide, but your will is not pushing hard against it. Your widest gap was "+q+".",
 688        concern:"Compliance and agreement look identical from outside. Only one of them lasts."};
 689      return {rel,lean:'bridge',conf:40,
 690        finding:"A script exists and it is not running you. Your widest gap was "+q+" — the one place the room still speaks louder than you do.",
 691        concern:"Small gaps surface in small decisions, repeatedly, for years."};
 692    }},
 693  
 694  { id:'regret', name:'Regret', domain:'Chapter V · ten years from now', c:'#9d86e8', cl:'#4b3a96',
 695    run(T){
 696      const rel=clamp(30+dev(T.REG,50)*1.7);
 697      if(T.REG>62) return {rel,lean:'love',conf:76,
 698        finding:"The unchosen door is what will haunt you — not the wrong one. You forgive your own mistakes far more readily than your own hesitation.",
 699        concern:"You may choose <em>something</em> just to have chosen. That is a different mistake wearing the same coat."};
 700      if(T.REG<38) return {rel,lean:'arranged',conf:72,
 701        finding:"You regret action more than inaction. A decision you made alone and got wrong would sit in you for years; a decision you were guided into would not.",
 702        concern:"This is real self-knowledge, not timidity. Do not let anyone talk you out of it in the name of romance."};
 703      return {rel:Math.min(rel,48),lean:null,conf:26,
 704        finding:"Balanced. You will forgive yourself either way, eventually — which means regret should not be the thing that decides this.",
 705        concern:"None. Let the other agents carry this one."};
 706    }},
 707  
 708  { id:'readiness', name:'Readiness', domain:'Chapter VI · the doorstep · holds the veto', c:'#cbb27a', cl:'#7a6526',
 709    run(T,ctx){
 710      if(T.RDY<45) return {rel:100,lean:null,conf:95,veto:true,
 711        finding:"Readiness reads "+Math.round(T.RDY)+", below the gate. Wanting a marriage and being ready for one are different questions, and almost every tool in this space confuses them.",
 712        concern:"I am overriding the door. Everything the others found still holds — it describes the shape you will have when you arrive, not the shape you are in now."};
 713      if(ctx.coh<50) return {rel:100,lean:null,conf:80,veto:false,flag:'coherence',
 714        finding:"Ready enough, at "+Math.round(T.RDY)+". But your answers contradict each other in a patterned way, which is the signature of someone arguing with a person who is not in the room.",
 715        concern:"You will carry that argument into a marriage and your partner will think it is about them."};
 716      if(T.RDY>65) return {rel:70,lean:null,conf:85,veto:false,
 717        finding:"Readiness reads "+Math.round(T.RDY)+". You can name what you need, not just what you like — rarer at this stage than anyone admits.",
 718        concern:"None. The door below is safe to walk through this year."};
 719      return {rel:85,lean:null,conf:55,veto:false,
 720        finding:"Readiness reads "+Math.round(T.RDY)+" — roughly ready, with a few things still sealed.",
 721        concern:"Not disqualifying. But open the sealed thing before you promise anyone the whole of you."};
 722    }}
 723  ];
 724  
 725  const SEAT_THRESHOLD=45;
 726  
 727  function convene(r){
 728    const T=S.T, ctx={mirrors:S.mirrors, coh:S.coh, external:S.external};
 729    const reports=AGENTS.map(a=>{
 730      const out=a.run(T,ctx);
 731      return {id:a.id,name:a.name,domain:a.domain,c:a.c,
 732        rel:Math.round(out.rel),lean:out.lean,conf:out.conf,
 733        finding:out.finding,concern:out.concern,veto:!!out.veto,flag:out.flag||null,
 734        seated: a.id==='readiness' ? true : out.rel>=SEAT_THRESHOLD};
 735    });
 736  
 737    /* ── router ─────────────────────────────────────────────── */
 738    const seated=reports.filter(x=>x.seated), benched=reports.filter(x=>!x.seated);
 739    const routerNote = benched.length
 740      ? "Seated "+seated.length+" of "+reports.length+". "+
 741        benched.map(b=>b.name+" was consulted but not seated — "+
 742          (b.id==='mirror' ? "your want and your expectation barely diverge, so there is little for it to weigh"
 743          : b.id==='attachment' ? "your attachment is steady enough that it does not tilt the decision"
 744          : b.id==='regret' ? "you regret action and inaction about equally, so it has no thumb to put on the scale"
 745          : "its domain reads close to neutral for you")).join(" ")
 746      : "All "+reports.length+" agents seated — every domain reads strongly enough to matter for you.";
 747  
 748    /* ── weighted vote ──────────────────────────────────────── */
 749    const tally={love:0,arranged:0,bridge:0};
 750    seated.forEach(x=>{ if(x.lean) tally[x.lean]+= (x.rel/100)*(x.conf/100)*100; });
 751    const voted=Object.keys(tally).sort((a,b)=>tally[b]-tally[a]);
 752    const totalW=tally.love+tally.arranged+tally.bridge;
 753    const councilTop = totalW>0 ? voted[0] : null;
 754    const councilShare = totalW>0 ? Math.round(tally[councilTop]/totalW*100) : 0;
 755  
 756    /* ── disagreement ───────────────────────────────────────── */
 757    const voters=seated.filter(x=>x.lean&&x.conf>=55);
 758    const splits=[];
 759    for(let i=0;i<voters.length;i++)
 760      for(let j=i+1;j<voters.length;j++)
 761        if(voters[i].lean!==voters[j].lean)
 762          splits.push({a:voters[i],b:voters[j]});
 763    splits.sort((x,y)=>(y.a.conf+y.b.conf)-(x.a.conf+x.b.conf));
 764  
 765    /* ── does the council dissent from the arithmetic? ──────── */
 766    const engineTop=r.rank[0];
 767    const dissent = !!councilTop && councilTop!==engineTop;
 768  
 769    /* ── synthesiser ────────────────────────────────────────── */
 770    const readiness=reports.find(x=>x.id==='readiness');
 771    let verdict, note;
 772    if(readiness.veto){
 773      verdict=engineTop;
 774      note="The council reached a door and the Readiness agent held it shut. That is not a contradiction — the door is still yours, the year is not. Read everything above as a description of who you will be standing there, not who is standing there now.";
 775    }else if(dissent){
 776      verdict=engineTop;
 777      note="The arithmetic and the council disagree, and I am not going to hide that. The numbers put you at <em>"+DOOR[engineTop].n+"</em>; the agents, weighting what they each know best, lean <em>"+DOOR[councilTop].n+"</em>. The gap is usually one loud thread pulling the sum around while the specialists see a different shape. Take the arithmetic as your door and the council as your warning.";
 778    }else if(!councilTop){
 779      verdict=engineTop;
 780      note="The council abstained. Not one seated agent found its domain loud enough in you to argue for a door \u2014 no dominant attachment pattern, no strong family pull, no wide inherited script, no lopsided regret. That is a real result and a fairly enviable one: it means nothing in your wiring is fighting you. The arithmetic still points to <em>"+DOOR[engineTop].n+"</em>, but it does so by a narrow margin over an ordinary person, not by pulling you away from a fault line. Choose with less fear than most people get to.";
 781    }else if(splits.length){
 782      verdict=engineTop;
 783      note="The council reached <em>"+DOOR[engineTop].n+"</em>, but not quietly. "+splits[0].a.name+" and "+splits[0].b.name+" want different things for you, and neither is wrong — they are simply protecting different parts of you. That tension does not resolve when you pick a door. It comes with you.";
 784    }else{
 785      verdict=engineTop;
 786      note="Rare: every seated agent points the same way. The arithmetic and the council agree on <em>"+DOOR[engineTop].n+"</em>. When a reading is this consistent, the risk stops being <em>which door</em> and becomes <em>whether you'll actually walk through it</em>.";
 787    }
 788  
 789    return {reports,seated,benched,routerNote,tally,councilTop,councilShare,
 790            dissent,engineTop,splits:splits.slice(0,2),verdict,note,
 791            vetoed:readiness.veto};
 792  }
 793  
 794  /* ── 5. RENDER ───────────────────────────────────────────────── */
 795  function go(fn){ stage.innerHTML=''; fn(); window.scrollTo({top:0,behavior:'instant'}); }
 796  function reveal(){ // stagger every .rv child
 797    stage.querySelectorAll('.rv').forEach((n,i)=>{ n.style.animationDelay=(i*0.14)+'s'; });
 798  }
 799  
 800  function scrIntro(){
 801    setMood('intro');
 802    stage.innerHTML=`
 803    <div style="padding-top:8vh">
 804      <div class="rv">${modeSwitchHTML()}</div>
 805      <div class="kicker rv">Impulse</div>
 806      <h1 class="rv">The<br><span style="color:var(--accent)">Bridge</span></h1>
 807      <p class="rv" style="font-family:var(--serif);font-style:italic;font-weight:300;font-size:1.08rem;color:var(--mut);margin-top:18px;letter-spacing:.02em">If you have lost your path in love, Impulse shows you the direction — not the path.</p>
 808      <div class="rule rv"></div>
 809      <p class="lead rv">Both doors lead to a room where something breaks.<br>
 810      This asks which breakage you can live inside.</p>
 811      <div style="height:28px"></div>
 812      <p class="muted rv">Love marriage fails through <em>disillusionment</em> — you chose from a peak, and peaks flatten. Arranged marriage fails through <em>resignation</em> — you never had the peak, so nothing flattens, and a slow question builds instead.</p>
 813      <div style="height:16px"></div>
 814      <p class="muted rv">Neither failure is worse. They are different shapes of pain, and people are not equally built for both. Thirty-six questions. About twelve minutes. There are no right answers. This is a tool for reflection: it shows you a pattern in your own answers, and it cannot predict how any marriage will turn out.</p>
 815      <div style="height:16px"></div>
 816      <p class="muted rv" style="font-size:.82rem;opacity:.7">The two threads of light behind this page are the two doors. They begin apart. Watch what they do as you answer.</p>
 817      <div style="height:40px"></div>
 818      <button class="btn rv" onclick="go(scrThreshold)">Cross</button>
 819    </div>`;
 820    reveal();
 821  }
 822  
 823  function scrThreshold(){
 824    S.name=''; S.gender=''; S.age=''; S.familyVolume=50; S.hist={rel:'',len:'',love:''};
 825    stage.innerHTML=`
 826    <div class="fade">
 827      <div class="kicker">Chapter Zero — The Threshold</div>
 828      <h2>Before anything else.</h2>
 829      <div class="rule"></div>
 830      <div class="field">
 831        <label for="nm">What should this reading call you</label>
 832        <input type="text" id="nm" placeholder="a name, or anything" autocomplete="off" maxlength="60">
 833      </div>
 834      <div class="field">
 835        <label id="lbl-gd">You are</label>
 836        <div class="chips" id="gd" role="group" aria-labelledby="lbl-gd">
 837          ${['A man','A woman','Neither / other'].map(g=>`<div class="chip" data-v="${g}" role="button" tabindex="0" aria-pressed="false">${g}</div>`).join('')}
 838        </div>
 839        <p class="tnote" style="margin-top:10px">Nothing in this engine is scored by gender. This only decides whose expectation you are reading against in Chapter IV.</p>
 840      </div>
 841      <div class="field">
 842        <label id="lbl-ag">Roughly</label>
 843        <div class="chips" id="ag" role="group" aria-labelledby="lbl-ag">
 844          ${['Under 22','22–26','27–31','32–37','38+'].map(g=>`<div class="chip" data-v="${g}" role="button" tabindex="0" aria-pressed="false">${g}</div>`).join('')}
 845        </div>
 846      </div>
 847      <div class="field">
 848        <label for="fv">How loudly does your family's opinion live in your head</label>
 849        <input type="range" id="fv" min="0" max="100" value="50" aria-label="How loudly does your family's opinion live in your head, from a distant radio to a voice in the room">
 850        <div class="ends"><span>a distant radio</span><span>a voice in the room</span></div>
 851      </div>
 852      ${histHTML(false)}
 853      <p class="tnote">A note before you begin: this reading — including whatever you type above — is saved to this browser, and, if cloud sync is enabled, to a shared archive only the admin can read. Nobody, including you, can edit or delete it afterwards. If you'd rather not be remembered, answer as anything but yourself.</p>
 854      <div style="height:26px"></div>
 855      <button class="btn" id="goB" disabled onclick="startPlay()">Begin</button>
 856    </div>`;
 857    const check=()=>{ el('goB').disabled = !(S.name && S.gender && S.age); };
 858    el('nm').oninput = e=>{ S.name=e.target.value.trim(); check(); };
 859    ['gd','ag'].forEach(id=>{
 860      el(id).querySelectorAll('.chip').forEach(c=>{
 861        const select=()=>{
 862          el(id).querySelectorAll('.chip').forEach(x=>{ x.classList.remove('sel'); x.setAttribute('aria-pressed','false'); });
 863          c.classList.add('sel'); c.setAttribute('aria-pressed','true');
 864          if(id==='gd') S.gender=c.dataset.v; else S.age=c.dataset.v;
 865          check();
 866        };
 867        c.onclick=select;
 868        c.onkeydown=e=>{ if(e.key==='Enter'||e.key===' '){ e.preventDefault(); select(); } };
 869      });
 870    });
 871    el('fv').oninput = e=>{ S.familyVolume=+e.target.value; };
 872    histWire();
 873  }
 874  
 875  function startPlay(){
 876    STARTED=true;
 877    S.T.KIN = clamp(S.T.KIN + (S.familyVolume-50)*0.20);
 878    buildRail(); el('rail').classList.add('on');
 879    chapterCard(0);
 880  }
 881  
 882  function chapterCard(ci){
 883    const c=CHAPTERS[ci];
 884    setMood(c.mood);
 885    el('chapmark').textContent='Chapter '+c.n;
 886    stage.innerHTML=`
 887    <div style="padding-top:10vh">
 888      <div class="chnum rv">${c.n}</div>
 889      <div class="kicker rv">Chapter ${c.n}</div>
 890      <h2 class="rv">${c.t}</h2>
 891      <div class="rule rv"></div>
 892      <p class="lead rv">${c.b}</p>
 893      <div style="height:40px"></div>
 894      <button class="btn rv" onclick="enterChapter(${ci})">Continue</button>
 895    </div>`;
 896    reveal();
 897  }
 898  
 899  let queue=[], qi=0, curChapter=0;
 900  function enterChapter(ci){
 901    curChapter=ci;
 902    if(ci===3){ mi=0; return go(mirrorScreen); }
 903    queue = Q.filter(q=>q.ch===ci); qi=0;
 904    go(qScreen);
 905  }
 906  
 907  function qScreen(){
 908    const q=queue[qi];
 909    stage.innerHTML=`
 910    <div style="padding-top:8vh">
 911      <div class="kicker rv">Chapter ${CHAPTERS[curChapter].n} · ${qi+1} of ${queue.length}</div>
 912      <p class="scene rv">${q.s}</p>
 913      <h3 class="rv" style="font-size:1.7rem;line-height:1.35;font-weight:300">${q.t}</h3>
 914      <div class="opts">
 915        ${q.o.map((o,i)=>`<button class="opt rv" onclick="pick(${i})">${o.t}</button>`).join('')}
 916      </div>
 917    </div>`;
 918    reveal();
 919  }
 920  
 921  function pick(i){
 922    const q=queue[qi];
 923    document.querySelectorAll('.opt')[i].classList.add('sel');
 924    apply(q.o[i].w);
 925    if(q.acc) S.acc[q.acc]=q.o[i].v;
 926    S.answers.push({q:q.t, a:q.o[i].t});
 927    answered++; progress();
 928    setTimeout(()=>{
 929      if(PLAY_MODE!=='classic') return;     // the reader switched to the 3D world meanwhile
 930      qi++;
 931      if(qi<queue.length) go(qScreen);
 932      else nextChapter();
 933    },360);
 934  }
 935  
 936  function nextChapter(){
 937    const order=[0,1,2,3,4,5];
 938    const pos=order.indexOf(curChapter);
 939    if(pos<order.length-1) chapterCard(order[pos+1]);
 940    else finish();
 941  }
 942  
 943  /* ── the mirror screen ───────────────────────────────────────── */
 944  let mi=0;
 945  function mirrorScreen(){
 946    const m=MIRROR[mi];
 947    el('chapmark').textContent='Chapter IV';
 948    stage.innerHTML=`
 949    <div style="padding-top:6vh">
 950      <div class="kicker rv">Chapter IV · The Mirror · ${mi+1} of ${MIRROR.length}</div>
 951      <p class="scene rv">${m.s}</p>
 952      <h3 class="rv" style="font-size:1.6rem;line-height:1.35;font-weight:300">${m.t}</h3>
 953      <div class="mirror rv">
 954        <div class="mrow a">
 955          <div class="mlab"><span class="who">What I actually want</span><span class="val" id="va"></span></div>
 956          <input type="range" id="sa" min="0" max="100" value="50" aria-label="What I actually want, from ${m.L} to ${m.R}">
 957          <div class="ends"><span>${m.L}</span><span>${m.R}</span></div>
 958        </div>
 959        <div class="mrow b">
 960          <div class="mlab"><span class="who">What's expected of ${expectedOf()}</span><span class="val" id="vb"></span></div>
 961          <input type="range" id="sb" min="0" max="100" value="50" aria-label="What's expected of ${expectedOf()}, from ${m.L} to ${m.R}">
 962          <div class="ends"><span>${m.L}</span><span>${m.R}</span></div>
 963        </div>
 964        <div class="gapviz">
 965          <div class="base"></div>
 966          <div class="span" id="gspan"></div>
 967          <div class="dot da" id="gda"></div>
 968          <div class="dot db" id="gdb"></div>
 969        </div>
 970        <div class="delta"><span id="dtxt">Move both. The gap between the two lights is the measurement.</span><b id="dval">—</b></div>
 971      </div>
 972      <div style="height:28px"></div>
 973      <button class="btn rv" onclick="mirrorNext()">Set</button>
 974    </div>`;
 975    reveal();
 976  
 977    const upd=()=>{
 978      const a=+el('sa').value, b=+el('sb').value, d=Math.abs(a-b);
 979      el('va').textContent=word(a); el('vb').textContent=word(b);
 980      el('dval').textContent=d;
 981      const lo=Math.min(a,b), hi=Math.max(a,b);
 982      el('gda').style.left=`calc(${a}% - 7px)`;
 983      el('gdb').style.left=`calc(${b}% - 7px)`;
 984      el('gspan').style.left=lo+'%';
 985      el('gspan').style.width=(hi-lo)+'%';
 986      el('gspan').style.opacity = d<6? .15 : 1;
 987      el('dtxt').textContent = d<8 ? 'Aligned. You want what you were taught to want — that is low friction, and it is a strength.'
 988        : d<25 ? 'A small gap. Manageable, but it will show up in the small decisions.'
 989        : d<45 ? 'A real gap. You are carrying a script that is not yours.'
 990        : 'A wide gap. Every decision here will be a negotiation with a room that is not present.';
 991    };
 992    el('sa').oninput=upd; el('sb').oninput=upd; upd();
 993  }
 994  const word=v=> v<15?'strongly left':v<38?'leaning left':v<62?'in the middle':v<85?'leaning right':'strongly right';
 995  // The Mirror, item by item (v3.0). Shown to every reader, not only to readers
 996  // with a wide gap: an aligned reading is a finding too, and the reader should
 997  // see where their own want and the expectation they carry sit, side by side.
 998  function mirrorCard(){
 999    if(!S.mirrors||!S.mirrors.length) return '';
1000    const who=expectedOf(), gap=Math.round(S.T.PRS/1.55);
1001    const bar=(v,c)=>`<span style="display:block;height:6px;border-radius:3px;background:rgba(128,128,128,.18);margin:3px 0"><i style="display:block;height:100%;width:${Math.round(v)}%;border-radius:3px;background:${c}"></i></span>`;
1002    const rows=S.mirrors.map(m=>`<div style="margin:12px 0 4px">
1003        <div style="font-size:.92em;line-height:1.35">${m.t} <b style="float:right;margin-left:8px">${Math.round(m.d)}</b></div>
1004        ${bar(m.a,'#e0577a')}${bar(m.b,'#9d86e8')}</div>`).join('');
1005    const lead = S.T.PRS>40
1006      ? `<p>Across six mirrors, the average distance between <em>what you want</em> and <em>what you believe is expected of ${who}</em> was <em>${gap} points</em>. That gap is not an opinion about gender. It is a measurement of how much of your marriage decision is being made by someone who will not be at the wedding.</p>
1007         <p>The widest gap you carried: <em>"${S.mirrors.slice().sort((a,b)=>b.d-a.d)[0].t}"</em></p>`
1008      : `<p>Across six mirrors, what you want and what you believe is expected of ${who} sat an average of <em>${gap} points</em> apart. That is close. Whatever the content of the expectation, you are not carrying much distance from it, and that is a real source of calm.</p>`;
1009    return `<div class="card"><div class="tag">The mirror — what it caught</div>${lead}
1010      <p style="font-size:.85em;opacity:.8;margin-top:10px"><span style="color:#e0577a">■</span> what you want &nbsp; <span style="color:#9d86e8">■</span> what is expected of ${who} &nbsp; · number = the gap</p>
1011      ${rows}</div>`;
1012  }
1013  function expectedOf(){
1014    return S.gender==='A man'?'a man':S.gender==='A woman'?'a woman':'someone like you';
1015  }
1016  function mirrorNext(){
1017    const m=MIRROR[mi], a=+el('sa').value, b=+el('sb').value;
1018    S.mirrors.push({t:m.t,a,b,d:Math.abs(a-b)});
1019    answered++; progress();
1020    mi++;
1021    if(mi<MIRROR.length) go(mirrorScreen);
1022    else{
1023      const avg = S.mirrors.reduce((s,x)=>s+x.d,0)/S.mirrors.length;
1024      S.T.PRS = clamp(avg*1.55);
1025      S.coh = clamp(S.coh - S.T.PRS*0.28);
1026      paintRail();
1027      nextChapter();
1028    }
1029  }
1030  
1031  /* ── 6. THE VERDICT ──────────────────────────────────────────── */
1032  function radar(){
1033    const cx=210,cy=190,R=140,n=THREADS.length;
1034    const grid = LIGHT ? 'rgba(43,31,44,.16)' : 'rgba(255,255,255,.10)';
1035    const pt=(i,r)=>{const a=-Math.PI/2+i*2*Math.PI/n;return[cx+Math.cos(a)*r,cy+Math.sin(a)*r];};
1036    let g='';
1037    [.25,.5,.75,1].forEach(f=>{
1038      g+=`<polygon points="${THREADS.map((_,i)=>pt(i,R*f).join(',')).join(' ')}" fill="none" stroke="${grid}"/>`;
1039    });
1040    THREADS.forEach((t,i)=>{
1041      const[x,y]=pt(i,R);
1042      g+=`<line x1="${cx}" y1="${cy}" x2="${x}" y2="${y}" stroke="${grid}"/>`;
1043      const[lx,ly]=pt(i,R+26);
1044      g+=`<text x="${lx}" y="${ly}" fill="${tc(t)}" font-size="11.5" font-weight="600" font-family="Inter,sans-serif"
1045          text-anchor="${lx>cx+6?'start':lx<cx-6?'end':'middle'}">${t.name.split(' ')[0]}</text>`;
1046    });
1047    const poly=THREADS.map((t,i)=>pt(i,R*S.T[t.k]/100).join(',')).join(' ');
1048    g+=`<polygon class="shape" points="${poly}" fill="${LIGHT?'rgba(192,138,62,.20)':'rgba(217,168,96,.16)'}" stroke="var(--accent)" stroke-width="2"/>`;
1049    THREADS.forEach((t,i)=>{const[x,y]=pt(i,R*S.T[t.k]/100);
1050      g+=`<circle cx="${x}" cy="${y}" r="3.6" fill="${tc(t)}"/>`;});
1051    const summary=THREADS.map(t=>t.name+' '+Math.round(S.T[t.k])).join(', ');
1052    return `<svg class="radar" viewBox="-34 -6 488 396" role="img" aria-label="Radar chart of your eight threads: ${summary}">${g}</svg>`;
1053  }
1054  
1055  const NOTE={
1056    AUT:v=>v>65?'A life handed to you would never feel like it happened to you.':v<38?'You are not diminished by guidance — you are steadied by it.':'You want a say. You do not need the whole vote.',
1057    KIN:v=>v>65?'You marry into a net, not a void. That net has weight, and weight is not the same as a cage.':v<38?'You are unusually free, and freedom of this kind is often the residue of a net that failed.':'Family matters to you at a normal, negotiable volume.',
1058    ANX:v=>v>60?'You read silence as information. It usually is not.':v<35?'Silence does not frighten you. This is rarer than you think.':'Ordinary vigilance. Nothing to manage.',
1059    AVO:v=>v>60?'Closeness registers as demand. You will need to consciously choose to stay in rooms.':v<35?'You move toward people under stress. This is the single most protective trait in this whole reading.':'You need some distance. Most people do.',
1060    AMB:v=>v>65?'You can hold an open question without needing to close it. This is a real advantage in the long middle.':v<38?'The unresolved costs you something physical. Do not choose a path with a long undefined phase.':'You can sit with not-knowing, up to a point.',
1061    REG:v=>v>62?'The unchosen door will haunt you. You have to choose.':v<38?'The wrong choice will haunt you more than the unmade one. You should be guided.':'Balanced. You will forgive yourself either way, eventually.',
1062    PRS:v=>v>45?'You are carrying a loud inherited script. This is the cost line on your invoice.':v<18?'You want what you were taught to want, or you were taught very little. Low friction either way.':'A script exists. It is not running you.',
1063    RDY:v=>v>65?'You are actually ready. Most people at this stage are not.':v<45?'Readiness is not desire. This number overrides everything above it.':'Roughly ready. A few things unsealed.'
1064  };
1065  
1066  /* ── storage: every completed reading is archived ────────────── */
1067  const STORE_KEY='bridge_records_v1';
1068  
1069  /* ── cloud database (Firebase Firestore, REST — no SDK needed) ──
1070     Fill in projectId + apiKey from your Firebase project to enable
1071     central storage. Leave empty and the game still works, local-only. */
1072  const CLOUD={projectId:'impulse-e6a58',apiKey:'AIzaSyDAc0qT3UBcOvzQbSNbyg79wpRiTTTfldU'};
1073  const cloudOn=()=>!!(CLOUD.projectId&&CLOUD.apiKey);
1074  /* ── reliable delivery ──
1075     A finished reading is posted to the archive at once (keepalive, so it still
1076     goes if the tab is closing). If the post fails, the reading waits in an
1077     outbox in this browser and is sent again on the next visit or as soon as the
1078     connection returns. The reader is told plainly which of these happened. */
1079  const OUTBOX_KEY='bridge_outbox_v1';
1080  let SEND_STATE='';
1081  const ARCH_TEXT={
1082    sending:'Sending this reading to the central archive\u2026',
1083    sent:'This reading was saved to the central archive.',
1084    queued:'This reading is saved on this device and will be sent to the archive automatically the next time this page is opened with a connection.',
1085    failed:'This reading could not be sent to the archive. Please check your connection and keep this page open for a moment.',
1086    local:'This reading was saved on this device.'
1087  };
1088  function archNote(){ return ARCH_TEXT[SEND_STATE]||''; }
1089  function noteSend(st){ SEND_STATE=st; document.querySelectorAll('.archnote').forEach(n=>{ n.textContent=archNote(); }); }
1090  function outboxGet(){ try{ const a=JSON.parse(localStorage.getItem(OUTBOX_KEY)||'[]'); return Array.isArray(a)?a:[]; }catch(e){ return []; } }
1091  function outboxSet(a){ try{ if(a.length) localStorage.setItem(OUTBOX_KEY,JSON.stringify(a)); else localStorage.removeItem(OUTBOX_KEY); return true; }catch(e){ return false; } }
1092  function postRecord(rec){
1093    return fetch('https://firestore.googleapis.com/v1/projects/'+CLOUD.projectId+
1094          '/databases/(default)/documents/readings?documentId='+rec.id+'&key='+CLOUD.apiKey,{
1095      method:'POST',headers:{'Content-Type':'application/json'},keepalive:true,
1096      body:JSON.stringify({fields:{json:{stringValue:JSON.stringify(rec)},ts:{stringValue:rec.ts}}})
1097    }).then(r=>{ if(r.ok||r.status===409) return true; throw new Error('HTTP '+r.status); });   // 409 = already in the archive
1098  }
1099  function sendToCloud(rec){
1100    if(!cloudOn()){ noteSend('local'); return Promise.resolve(false); }
1101    noteSend('sending');
1102    return postRecord(rec)
1103      .then(()=>{ outboxSet(outboxGet().filter(x=>x&&x.id!==rec.id)); noteSend('sent'); return true; })
1104      .catch(()=>{ const ob=outboxGet().filter(x=>x&&x.id!==rec.id); ob.push(rec);
1105                   noteSend(outboxSet(ob.slice(-50))?'queued':'failed'); return false; });
1106  }
1107  let flushing=false;
1108  function flushOutbox(){
1109    if(flushing||!cloudOn()) return;
1110    const ob=outboxGet(); if(!ob.length) return;
1111    flushing=true;
1112    Promise.all(ob.map(rec=>postRecord(rec).then(()=>rec&&rec.id,()=>null))).then(ids=>{
1113      const done=new Set(ids.filter(Boolean));
1114      outboxSet(outboxGet().filter(x=>x&&!done.has(x.id)));
1115      flushing=false;
1116    });
1117  }
1118  window.addEventListener('online',flushOutbox);
1119  function saveRecord(r,f,C){
1120    try{
1121      const rec={
1122        id:'r'+Date.now().toString(36)+Math.random().toString(36).slice(2,6),
1123        v:INSTRUMENT_VERSION, src:PLAY_MODE, switched:SWITCHES,
1124        ts:new Date().toISOString(),
1125        name:String(S.name||'').slice(0,60), gender:S.gender, age:S.age, familyVolume:S.familyVolume,   // capped: the database accepts readings under 20,000 characters
1126        hist:histClean(S.hist),   // optional, never scored (v3.1)
1127        T:{...S.T}, coh:Math.round(S.coh), external:S.external,
1128        pct:{love:+r.pct.love.toFixed(2),arranged:+r.pct.arranged.toFixed(2),bridge:+r.pct.bridge.toFixed(2)},
1129        rank:r.rank, gap:+r.gap.toFixed(2), conf:r.conf, fail:f.n,
1130        mirrors:S.mirrors.map(m=>({t:m.t,a:m.a,b:m.b,d:m.d})),
1131        answers:S.answers,
1132        acc:S.acc,
1133        council: C?{
1134          routerNote:C.routerNote,
1135          councilTop:C.councilTop, councilShare:C.councilShare,
1136          dissent:C.dissent, vetoed:C.vetoed, note:C.note,
1137          agents:C.reports.map(a=>({id:a.id,name:a.name,seated:a.seated,rel:a.rel,
1138                                    lean:a.lean,conf:a.conf,veto:a.veto,
1139                                    finding:a.finding,concern:a.concern})),
1140          splits:C.splits.map(sp=>({a:sp.a.name,aLean:sp.a.lean,b:sp.b.name,bLean:sp.b.lean}))
1141        }:null
1142      };
1143      // send first: a browser that blocks or fills its storage must still reach the archive
1144      sendToCloud(rec);
1145      try{ const all=JSON.parse(localStorage.getItem(STORE_KEY)||'[]'); all.push(rec); localStorage.setItem(STORE_KEY,JSON.stringify(all)); }catch(e){}
1146      return true;
1147    }catch(e){ return false; }
1148  }
1149  
1150  
1151  function councilPanel(C){
1152    const chip=a=>a.veto?'<span class="lean lean-veto">VETO</span>'
1153      :a.lean?`<span class="lean lean-${a.lean}">leans ${DOOR[a.lean].n}</span>`
1154      :'<span class="lean lean-none">abstains</span>';
1155    const card=a=>`
1156      <div class="agent ${a.seated?'':'benched'}" style="border-left-color:${a.seated?agc(a):'var(--border)'}">
1157        <div class="ahead"><span class="aname" style="color:${agc(a)}">${a.name} agent</span>${chip(a)}</div>
1158        <div class="adom">${a.domain}${a.seated?'':' · consulted, not seated'}</div>
1159        <div class="wbar"><i data-w="${a.rel}" style="background:${agc(a)}"></i></div>
1160        <div class="wmeta"><span>relevance to you ${a.rel}</span><span>confidence ${a.conf}</span></div>
1161        <p>${a.finding}</p>
1162        <div class="aconcern"><b>What it is watching for</b>${a.concern}</div>
1163      </div>`;
1164    return `
1165    <div class="card">
1166      <div class="tag">The council · how the reading was decided</div>
1167      <p class="muted" style="font-family:var(--sans);font-size:.9rem;line-height:1.7;margin-bottom:20px">
1168        Five specialists read you separately, then a router and a synthesiser decide what to do with them. Each one only knows its own domain, so each is allowed to
1169        reach a different conclusion — and the router decides which of them your particular answers
1170        actually give something to weigh.</p>
1171      <div class="aconcern" style="border-top:none;padding-top:0;margin-bottom:22px">
1172        <b>Router</b>${C.routerNote}</div>
1173      <div class="council">${C.reports.map(card).join('')}</div>
1174    </div>
1175  
1176    ${C.splits.length?`<div class="card warn">
1177      <div class="tag">Where they disagreed</div>
1178      ${C.splits.map(sp=>`<div class="split">
1179        <div class="vs">${sp.a.name}
1180          <span>WANTS</span> <em>${sp.a.lean?DOOR[sp.a.lean].n:'—'}</em>
1181          <span>·</span> ${sp.b.name}
1182          <span>WANTS</span> <em>${sp.b.lean?DOOR[sp.b.lean].n:'—'}</em></div>
1183        <p class="muted" style="font-size:.88rem;line-height:1.7">Neither is wrong. They are protecting
1184        different parts of you — ${sp.a.name.toLowerCase()} guards ${sp.a.id==='kinship'?'your place in the room':sp.a.id==='attachment'?'how safe you feel up close':sp.a.id==='mirror'?'the cost of the script you carry':sp.a.id==='regret'?'the sentence you will say at fifty':'your footing'}, ${sp.b.name.toLowerCase()} guards ${sp.b.id==='kinship'?'your place in the room':sp.b.id==='attachment'?'how safe you feel up close':sp.b.id==='mirror'?'the cost of the script you carry':sp.b.id==='regret'?'the sentence you will say at fifty':'your footing'}.</p>
1185      </div>`).join('')}
1186    </div>`:''}
1187  
1188    <div class="card ${C.dissent||C.vetoed?'warn':'good'}">
1189      <div class="tag">The synthesiser</div>
1190      ${C.councilTop?`<p class="muted" style="font-family:var(--sans);font-size:.86rem;margin-bottom:14px">
1191        Weighted vote of the seated agents: <em>${DOOR[C.councilTop].n} ${C.councilShare}%</em>
1192        &nbsp;·&nbsp; arithmetic engine: <em>${DOOR[C.engineTop].n}</em>
1193        &nbsp;·&nbsp; ${C.dissent?'<span style="color:var(--rose)">they disagree</span>':'they agree'}</p>`:''}
1194      <p>${C.note}</p>
1195    </div>`;
1196  }
1197  
1198  const ACC_EXPECT=['would not accept','would only tolerate','would come round to','would welcome'];
1199  const ACC_MATTER=['does not matter to you','would be good to have but would not change much','matters a great deal, though you could live without it','is essential to your peace'];
1200  function acceptanceCard(){
1201    const e=S.acc.expected, m=S.acc.importance;
1202    if(e===null||m===null) return '';
1203    const tension = e<=1 && m>=2;
1204    return `<div class="card ${tension?'warn':''}">
1205        <div class="tag">Family acceptance \u2014 recorded, not scored</div>
1206        <p>You expect that your family <em>${ACC_EXPECT[e]}</em> a partner you chose yourself, and you said their acceptance <em>${ACC_MATTER[m]}</em>.</p>
1207        ${tension?`<p>That is the pairing to talk through before any door: you expect little acceptance, and you need a lot of it.</p>`:''}
1208        <p class="muted" style="font-family:var(--sans);font-size:.9rem">These two answers do not change your door. They are kept because some research suggests that whether a family accepts a chosen partner matters to how the marriage feels afterwards.</p>
1209      </div>`;
1210  }
1211  
1212  function finish(){
1213    FINISHED=true;
1214    el('chapmark').textContent='';
1215    el('prog').firstElementChild.style.width='100%';
1216    setMood('verdict'); braid=1; heart=1;
1217    const r=score(), top=r.rank[0], second=r.rank[1], f=failure(top), ask=theAsk(top);
1218    const T=S.T;
1219    const C=convene(r);
1220    const archived=saveRecord(r,f,C);
1221  
1222    const drivers=THREADS.filter(t=>['AUT','KIN','AMB','REG','PRS'].includes(t.k))
1223      .map(t=>({...t,v:T[t.k],dev:Math.abs(T[t.k]-50)}))
1224      .sort((a,b)=>b.dev-a.dev).slice(0,3);
1225  
1226    stage.innerHTML=`
1227    <div class="slow" style="padding-top:5vh">
1228      <div class="kicker" style="text-align:center">The Reading · ${S.name}</div>
1229      <div class="seal">
1230        <svg viewBox="0 0 120 120">
1231          <circle class="ring2" cx="60" cy="60" r="52"/>
1232          <circle class="ring" cx="60" cy="60" r="57"/>
1233          <text x="60" y="76" text-anchor="middle">${DOOR[top].g}</text>
1234        </svg>
1235      </div>
1236      <h2 style="text-align:center">Your door is<br><span style="color:var(--accent)">${DOOR[top].n}</span></h2>
1237      <p class="muted" style="margin-top:12px;text-align:center">${DOOR[top].s} &nbsp;·&nbsp; confidence: <em>${r.conf}</em></p>
1238      <div class="rule"></div>
1239      <p class="lead">${DOOR[top].line}</p>
1240  
1241      <div class="doors">
1242        ${r.rank.map(k=>`
1243          <div class="door ${k===top?'win':''}">
1244            <div class="dhead"><span class="dname">${DOOR[k].n}</span><span class="dpct">${Math.round(r.pct[k])}%</span></div>
1245            <div class="dbar"><i data-w="${r.pct[k]*1.9}" style="background:${DOOR[k].c}"></i></div>
1246            <div class="dsub">${DOOR[k].s}</div>
1247          </div>`).join('')}
1248      </div>
1249      ${r.conf==='Split'?`<div class="card warn"><div class="tag">Split result</div>
1250        <p>Your top two doors are within ${r.gap.toFixed(1)} points. That is not a measurement failure — it is the finding. You are genuinely two people on this question, and whichever door you take, the other one stays in the house with you. Read the failure mode below twice.</p></div>`:''}
1251  
1252      ${radar()}
1253  
1254      <div class="card">
1255        <div class="tag">The eight threads</div>
1256        <div class="tlist">
1257          ${THREADS.map(t=>`
1258            <div>
1259              <div class="trow">
1260                <span class="tname">${t.name}</span>
1261                <span class="tbar"><i data-w="${T[t.k]}" style="background:${tc(t)}"></i></span>
1262                <span class="tval">${Math.round(T[t.k])}</span>
1263              </div>
1264              <div class="tnote" style="margin:-4px 0 8px">${NOTE[t.k](T[t.k])}</div>
1265            </div>`).join('')}
1266        </div>
1267      </div>
1268  
1269      <div class="card">
1270        <div class="tag">Why</div>
1271        <p>Three threads decided this, in this order:</p>
1272        ${drivers.map(d=>`<p><em>${d.name} — ${Math.round(d.v)}.</em> ${NOTE[d.k](d.v)}</p>`).join('')}
1273        <p>Your runner-up is <em>${DOOR[second].n}</em>. That matters: under stress, people do not stay at their strongest door. They drift to their second.</p>
1274      </div>
1275  
1276      ${councilPanel(C)}
1277  
1278      <div class="card warn">
1279        <div class="tag">Your failure mode</div>
1280        <h3 style="margin-bottom:14px;color:var(--rose)">${f.n}</h3>
1281        ${f.p.map(p=>`<p>${p}</p>`).join('')}
1282      </div>
1283  
1284      <div class="card good">
1285        <div class="tag">Your ask — what to actually look for</div>
1286        ${ask.map(a=>`<p>${a}</p>`).join('')}
1287      </div>
1288  
1289      <div class="card">
1290        <div class="tag">The invoice</div>
1291        <p>Every door has a price. Yours:</p>
1292        <p><em>${INVOICE[top]}</em></p>
1293        <p class="muted" style="font-family:var(--sans);font-size:.88rem">A reading that only lists benefits is flattery. This one isn't.</p>
1294      </div>
1295  
1296      ${acceptanceCard()}
1297  
1298      <div class="card ${T.RDY<45?'warn':'good'}">
1299        <div class="tag">Readiness — asked separately, on purpose</div>
1300        <p><em>${Math.round(T.RDY)} / 100.</em> ${NOTE.RDY(T.RDY)}</p>
1301        ${T.RDY<45?`<p>Readiness and path are different questions, and almost every tool in this space confuses them. You can be a textbook ${DOOR[top].n} temperament and be completely unready to marry anyone. That is where you are. It is not a flaw. It is a date on a calendar you have not reached.</p>`
1302        :`<p>Path tells you which door. Readiness tells you whether to walk through it this year. Yours says you can.</p>`}
1303      </div>
1304  
1305      ${mirrorCard()}
1306  
1307      ${S.external?`<div class="card warn"><div class="tag">One more thing</div>
1308        <p>You said the choice would change if nobody were watching. Everything in this reading still holds — but read it knowing that the person who answered these questions was not entirely alone in the room.</p></div>`:''}
1309  
1310      <div class="foot">
1311        The two threads behind this page met tonight because you finished.<br>
1312        This is not a prediction. It is a structured mirror — it told you what you already told it,<br>
1313        arranged so you could finally see the shape.<br><br>
1314        <span class="archnote" style="opacity:.75">${archNote()}</span><br>
1315        <span class="pdfnote" style="opacity:.75">${PDF_NOTE||'Making a PDF copy of your reading\u2026'}</span><br>
1316        <span style="opacity:.6">Impulse · The Bridge · ${new Date().getFullYear()}</span>
1317      </div>
1318  
1319      <div class="acts">
1320        <button class="btn" onclick="shareCard()" id="shareBtn">Share your result</button>
1321        <button class="btn" onclick="downloadReadingPDF()">Download the PDF again</button>
1322        <button class="btn ghost" onclick="location.reload()">Begin again</button>
1323      </div>
1324      <div style="height:60px"></div>
1325    </div>`;
1326  
1327    autoPDF({r,top,f,C,ask});        // the PDF copy downloads by itself
1328    setTimeout(()=>{
1329      document.querySelectorAll('.dbar i, .tbar i, .wbar i').forEach(n=>{
1330        n.style.width=Math.min(100,+n.dataset.w)+'%';
1331      });
1332    },260);
1333  }
1334  
1335  /* ── 6b. THE PDF COPY─────────────────────────────────────────────
1336     When a reading is complete, a PDF copy is made in the reader's own
1337     browser and downloaded straight away: no button to press, nothing sent
1338     anywhere. Each page is drawn on a canvas, so a name in any script prints
1339     correctly, and the pages are wrapped in a small PDF written by hand. */
1340  let PDF_URL=null, PDF_NAME='', PDF_DONE=false, PDF_NOTE='';
1341  const PDF_W=1240, PDF_H=1754, PDF_M=110;
1342  const PDF_COL={ink:'#2b1f2c',mut:'#574455',dim:'#6a5668',rose:'#a32d52',gold:'#8c5612',line:'#e6d6cf',track:'#efe4de',
1343    love:'#d9496f',arranged:'#6a56a8',bridge:'#c08a3e'};
1344  const PDF_SERIF="'Cormorant Garamond', Georgia, 'Times New Roman', serif", PDF_SANS="Inter, 'Segoe UI', Arial, sans-serif";
1345  const plainText=s=>String(s==null?'':s).replace(/<br\s*\/?>/gi,' ').replace(/<[^>]+>/g,'')
1346    .replace(/&nbsp;/g,' ').replace(/&lt;/g,'<').replace(/&gt;/g,'>').replace(/&quot;/g,'"').replace(/&#39;/g,"'").replace(/&amp;/g,'&')
1347    .replace(/\s+/g,' ').trim();
1348  
1349  /* the reading, laid out on A4 pages (150 dpi) */
1350  function readingPages(res,mk){
1351    mk=mk||((w,h)=>{ const c=document.createElement('canvas'); c.width=w; c.height=h; return c; });
1352    const r=res.r, top=res.top, f=res.f, C=res.C, ask=res.ask||[], T=S.T, pages=[], CW=PDF_W-2*PDF_M, maxY=PDF_H-PDF_M-40;
1353    let g=null, y=0;
1354    function page(){
1355      const c=mk(PDF_W,PDF_H); g=c.getContext('2d');
1356      g.fillStyle='#fffaf6'; g.fillRect(0,0,PDF_W,PDF_H);
1357      g.fillStyle=PDF_COL.rose; g.fillRect(0,0,PDF_W,14);
1358      g.textAlign='left'; g.textBaseline='alphabetic'; y=PDF_M; pages.push(c);
1359    }
1360    const need=h=>{ if(!g||y+h>maxY) page(); };
1361    function wrap(t,font,w){
1362      g.font=font; const out=[];
1363      let cur='';
1364      for(const word of t.split(' ')){
1365        const test=cur?cur+' '+word:word;
1366        if(g.measureText(test).width>w&&cur){ out.push(cur); cur=word; } else cur=test;
1367      }
1368      if(cur) out.push(cur);
1369      return out;
1370    }
1371    function text(t,o){
1372      o=o||{}; t=plainText(t); if(!t) return;
1373      const size=o.size||26, lh=size*(o.lh||1.45), indent=o.indent||0, color=o.color||PDF_COL.ink;
1374      const font=((o.style||'')+' '+(o.weight||'400')+' '+size+'px '+(o.font||PDF_SERIF)).trim();
1375      if(!g) page();
1376      for(const ln of wrap(t,font,CW-indent)){ need(lh); g.font=font; g.fillStyle=color; g.fillText(ln,PDF_M+indent,y+size); y+=lh; }
1377      y+=(o.after===undefined?14:o.after);
1378    }
1379    function kicker(t){
1380      need(120); y+=20;
1381      g.font='600 18px '+PDF_SANS; g.fillStyle=PDF_COL.gold; g.fillText(t.toUpperCase(),PDF_M,y+18); y+=32;
1382      g.fillStyle=PDF_COL.line; g.fillRect(PDF_M,y,CW,2); y+=22;
1383    }
1384    function bar(label,val,color,right,note){
1385      need(60);
1386      g.font='500 21px '+PDF_SANS; g.fillStyle=PDF_COL.ink; g.fillText(label,PDF_M,y+21);
1387      g.textAlign='right'; g.fillText(right,PDF_M+CW,y+21); g.textAlign='left';
1388      y+=32; g.fillStyle=PDF_COL.track; g.fillRect(PDF_M,y,CW,12);
1389      g.fillStyle=color; g.fillRect(PDF_M,y,Math.max(0,Math.min(1,(+val||0)/100))*CW,12); y+=24;
1390      if(note) text(note,{size:19,font:PDF_SANS,color:PDF_COL.mut,after:10});
1391    }
1392  
1393    page();
1394    g.font='600 18px '+PDF_SANS; g.fillStyle=PDF_COL.gold; g.fillText('IMPULSE · THE BRIDGE — YOUR READING',PDF_M,y+18); y+=44;
1395    text(S.name||'Your reading',{size:46,weight:'600',lh:1.2,after:2});
1396    text(new Date().toLocaleDateString(undefined,{day:'numeric',month:'long',year:'numeric'})+' · '+
1397         (PLAY_MODE==='3d'?'3D world':'Questions view')+' · instrument v'+INSTRUMENT_VERSION,{size:20,font:PDF_SANS,color:PDF_COL.dim,after:30});
1398    text('Your door is',{size:30,color:PDF_COL.mut,after:0});
1399    text(DOOR[top].n,{size:66,weight:'600',color:PDF_COL.rose,lh:1.15,after:6});
1400    text(DOOR[top].s+' · confidence: '+r.conf,{size:21,font:PDF_SANS,color:PDF_COL.mut,after:18});
1401    text(DOOR[top].line,{size:27,style:'italic',after:8});
1402  
1403    kicker('The three doors');
1404    r.rank.forEach(k=>bar(DOOR[k].n+' — '+DOOR[k].s,r.pct[k],PDF_COL[k],Math.round(r.pct[k])+'%'));
1405    if(r.conf==='Split') text('Your top two doors are within '+r.gap.toFixed(1)+' points. That is not a measurement failure — it is the finding: whichever door you take, the other one stays in the house with you.',{size:22,color:PDF_COL.mut});
1406  
1407    kicker('The eight threads');
1408    THREADS.forEach(t=>bar(t.name,T[t.k],t.cl||t.c,String(Math.round(T[t.k])),NOTE[t.k](T[t.k])));
1409  
1410    kicker('Why');
1411    THREADS.filter(t=>['AUT','KIN','AMB','REG','PRS'].includes(t.k)).map(t=>({...t,v:T[t.k],dev:Math.abs(T[t.k]-50)}))
1412      .sort((a,b)=>b.dev-a.dev).slice(0,3).forEach(d=>text(d.name+' — '+Math.round(d.v)+'. '+NOTE[d.k](d.v)));
1413    text('Your runner-up is '+DOOR[r.rank[1]].n+'. Under stress, people do not stay at their strongest door. They drift to their second.');
1414  
1415    kicker('Your failure mode');
1416    text(f.n,{size:32,weight:'600',color:PDF_COL.rose,after:6});
1417    (f.p||[]).forEach(p=>text(p));
1418  
1419    kicker('Your ask — what to actually look for');
1420    ask.forEach(a=>text('•  '+plainText(a)));
1421  
1422    kicker('The invoice');
1423    text(INVOICE[top],{style:'italic'});
1424  
1425    if(S.acc&&S.acc.expected!=null&&S.acc.importance!=null){
1426      kicker('Family acceptance — recorded, not scored');
1427      text('You expect that your family '+ACC_EXPECT[S.acc.expected]+' a partner you chose yourself, and you said their acceptance '+ACC_MATTER[S.acc.importance]+'.');
1428    }
1429  
1430    kicker('Readiness — asked separately, on purpose');
1431    text(Math.round(T.RDY)+' / 100. '+NOTE.RDY(T.RDY));
1432  
1433    if(S.mirrors&&S.mirrors.length){
1434      kicker('The mirror — what you want, and what is expected of '+expectedOf());
1435      S.mirrors.forEach(m=>{
1436        need(150);
1437        text(m.t,{size:22,font:PDF_SERIF,weight:'600',after:4});
1438        bar('What you want',m.a,PDF_COL.love,String(m.a));
1439        bar('What is expected',m.b,PDF_COL.arranged,m.b+'  ·  gap '+m.d);
1440        y+=8;
1441      });
1442    }
1443  
1444    if(C&&C.note){ kicker('The council'); text(C.note,{size:23}); }
1445  
1446    need(120); y+=24;
1447    text('This is a tool for reflection. It shows a pattern in your own answers; it cannot predict how any marriage will turn out.',{size:20,font:PDF_SANS,color:PDF_COL.dim});
1448  
1449    pages.forEach((c,i)=>{
1450      const x=c.getContext('2d');
1451      x.font='400 17px '+PDF_SANS; x.fillStyle=PDF_COL.dim; x.textAlign='center';
1452      x.fillText('Impulse · The Bridge · mohammadgousuddin.github.io/impulse · page '+(i+1)+' of '+pages.length,PDF_W/2,PDF_H-62);
1453      x.textAlign='left';
1454    });
1455    return pages;
1456  }
1457  
1458  /* a minimal PDF: one full-page JPEG per page */
1459  function pdfFromCanvases(pages){
1460    const enc=new TextEncoder(), parts=[], offs=[]; let len=0;
1461    const push=x=>{ const b=typeof x==='string'?enc.encode(x):x; parts.push(b); len+=b.length; };
1462    const obj=(n,body)=>{ offs[n]=len; push(n+' 0 obj\n'); body(); push('\nendobj\n'); };
1463    push('%PDF-1.4\n%âãÏÓ\n');
1464    const n=pages.length, kids=[];
1465    for(let i=0;i<n;i++) kids.push((3+i*3)+' 0 R');
1466    obj(1,()=>push('<< /Type /Catalog /Pages 2 0 R >>'));
1467    obj(2,()=>push('<< /Type /Pages /Kids ['+kids.join(' ')+'] /Count '+n+' >>'));
1468    pages.forEach((c,i)=>{
1469      const pn=3+i*3, im=pn+1, cs=pn+2;
1470      const bin=atob(c.toDataURL('image/jpeg',0.86).split(',')[1]), jpg=new Uint8Array(bin.length);
1471      for(let k=0;k<bin.length;k++) jpg[k]=bin.charCodeAt(k);
1472      const content='q 595.28 0 0 841.89 0 0 cm /Im'+i+' Do Q';
1473      obj(pn,()=>push('<< /Type /Page /Parent 2 0 R /MediaBox [0 0 595.28 841.89] /Resources << /XObject << /Im'+i+' '+im+' 0 R >> >> /Contents '+cs+' 0 R >>'));
1474      obj(im,()=>{ push('<< /Type /XObject /Subtype /Image /Width '+c.width+' /Height '+c.height+' /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode /Length '+jpg.length+' >>\nstream\n'); push(jpg); push('\nendstream'); });
1475      obj(cs,()=>push('<< /Length '+content.length+' >>\nstream\n'+content+'\nendstream'));
1476    });
1477    const total=3+n*3, xref=len;
1478    let x='xref\n0 '+total+'\n0000000000 65535 f \n';
1479    for(let k=1;k<total;k++) x+=String(offs[k]).padStart(10,'0')+' 00000 n \n';
1480    push(x+'trailer\n<< /Size '+total+' /Root 1 0 R /Info << /Title (Impulse - Your Reading) /Producer (Impulse) >> >>\nstartxref\n'+xref+'\n%%EOF\n');
1481    return new Blob(parts,{type:'application/pdf'});
1482  }
1483  
1484  function notePDF(t){ PDF_NOTE=t; document.querySelectorAll('.pdfnote').forEach(n=>{ n.textContent=t; }); }
1485  function downloadReadingPDF(){
1486    if(!PDF_URL) return;
1487    const a=document.createElement('a'); a.href=PDF_URL; a.download=PDF_NAME; a.rel='noopener';
1488    document.body.appendChild(a); a.click(); a.remove();
1489  }
1490  /* called once, when the reading is complete */
1491  function autoPDF(res){
1492    if(PDF_DONE) return; PDF_DONE=true;
1493    const make=()=>{
1494      try{
1495        const blob=pdfFromCanvases(readingPages(res));
1496        if(PDF_URL) URL.revokeObjectURL(PDF_URL);
1497        PDF_URL=URL.createObjectURL(blob);
1498        const safe=String(S.name||'').replace(/[^\p{L}\p{N}]+/gu,'-').replace(/^-+|-+$/g,'').slice(0,40)||'reading';
1499        PDF_NAME='Impulse-reading-'+safe+'-'+new Date().toISOString().slice(0,10)+'.pdf';
1500        downloadReadingPDF();
1501        notePDF('A PDF copy of your reading has been saved to your downloads.');
1502      }catch(e){
1503        notePDF('A PDF copy could not be made on this device. You can still print this page to save it.');
1504      }
1505    };
1506    const ready=document.fonts&&document.fonts.ready?document.fonts.ready:Promise.resolve();
1507    ready.then(make,make);
1508  }
1509  /* ── end PDF COPY ── */
1510  
1511  /* ── 7. SHARE CARD ───────────────────────────────────────────── */
1512  const DOOR_SOLID={love:'#e0577a',arranged:'#9d86e8',bridge:'#d9a860'};
1513  
1514  function roundRect(ctx,x,y,w,h,r){
1515    ctx.beginPath();
1516    ctx.moveTo(x+r,y);
1517    ctx.arcTo(x+w,y,x+w,y+h,r);
1518    ctx.arcTo(x+w,y+h,x,y+h,r);
1519    ctx.arcTo(x,y+h,x,y,r);
1520    ctx.arcTo(x,y,x+w,y,r);
1521    ctx.closePath();
1522  }
1523  function drawSpaced(ctx,text,cx,y,font,color,spacing){
1524    ctx.font=font; ctx.fillStyle=color; ctx.textAlign='left';
1525    const chars=[...text];
1526    const widths=chars.map(ch=>ctx.measureText(ch).width);
1527    const total=widths.reduce((a,b)=>a+b,0)+spacing*(chars.length-1);
1528    let x=cx-total/2;
1529    chars.forEach((ch,i)=>{ ctx.fillText(ch,x,y); x+=widths[i]+spacing; });
1530  }
1531  
1532  async function buildShareCanvas(){
1533    const r=score(), top=r.rank[0], T=S.T;
1534    const W=1080,H=1350;
1535    const cv=document.createElement('canvas');
1536    cv.width=W; cv.height=H;
1537    const c=cv.getContext('2d');
1538  
1539    const bgGrad=c.createLinearGradient(0,0,0,H);
1540    bgGrad.addColorStop(0,'#0d0716'); bgGrad.addColorStop(1,'#08040e');
1541    c.fillStyle=bgGrad; c.fillRect(0,0,W,H);
1542    const glow=(x,y,rad,col,a)=>{
1543      const g=c.createRadialGradient(x,y,0,x,y,rad);
1544      g.addColorStop(0,`rgba(${col},${a})`); g.addColorStop(1,'rgba(0,0,0,0)');
1545      c.fillStyle=g; c.fillRect(0,0,W,H);
1546    };
1547    glow(W*0.12,H*0.04,700,'122,35,56',.35);
1548    glow(W*0.92,H*0.97,650,'106,86,168',.3);
1549  
1550    try{ await document.fonts.ready; }catch(e){}
1551  
1552    const gold='#d9a860', ink='#f4ece6', mut='#cbb8c6', dim='#ad99aa';
1553  
1554    drawSpaced(c,'IMPULSE · THE BRIDGE',W/2,120,'500 22px Inter, sans-serif',gold,6);
1555  
1556    c.textAlign='center';
1557    c.fillStyle=mut; c.font='italic 300 32px "Cormorant Garamond", serif';
1558    c.fillText('Your door is',W/2,220);
1559  
1560    c.fillStyle=gold; c.font='300 118px "Cormorant Garamond", serif';
1561    c.fillText(DOOR[top].n,W/2,340);
1562  
1563    c.fillStyle=mut; c.font='300 30px Inter, sans-serif';
1564    c.fillText(DOOR[top].s+'  ·  confidence: '+r.conf,W/2,392);
1565  
1566    let y=490;
1567    r.rank.forEach(k=>{
1568      c.textAlign='left';
1569      c.fillStyle= k===top? gold: mut;
1570      c.font='300 36px "Cormorant Garamond", serif';
1571      c.fillText(DOOR[k].n,90,y);
1572      c.textAlign='right';
1573      c.fillStyle=gold; c.font='300 36px "Cormorant Garamond", serif';
1574      c.fillText(Math.round(r.pct[k])+'%',W-90,y);
1575  
1576      const barY=y+22, barW=W-180;
1577      c.fillStyle='rgba(255,255,255,.08)';
1578      roundRect(c,90,barY,barW,10,5); c.fill();
1579      const frac=Math.min(1,(r.pct[k]*1.9)/100);
1580      c.fillStyle=DOOR_SOLID[k];
1581      roundRect(c,90,barY,barW*frac,10,5); c.fill();
1582      y+=115;
1583    });
1584  
1585    const drivers=THREADS.filter(t=>['AUT','KIN','AMB','REG','PRS'].includes(t.k))
1586      .map(t=>({...t,v:T[t.k],dev:Math.abs(T[t.k]-50)}))
1587      .sort((a,b)=>b.dev-a.dev).slice(0,3);
1588  
1589    y+=30;
1590    c.textAlign='left';
1591    c.fillStyle=gold; c.font='500 22px Inter, sans-serif';
1592    c.fillText('WHY',90,y);
1593    y+=54;
1594    drivers.forEach(d=>{
1595      c.fillStyle=ink; c.font='300 32px "Cormorant Garamond", serif';
1596      c.fillText(d.name,90,y);
1597      c.textAlign='right';
1598      c.fillStyle=dim; c.font='300 32px "Cormorant Garamond", serif';
1599      c.fillText(Math.round(d.v),W-90,y);
1600      c.textAlign='left';
1601      y+=58;
1602    });
1603  
1604    c.textAlign='center';
1605    c.fillStyle=dim; c.font='300 22px Inter, sans-serif';
1606    c.fillText('A structured mirror for the love / arranged marriage question.',W/2,H-88);
1607    c.fillStyle=gold; c.font='300 24px Inter, sans-serif';
1608    c.fillText(location.hostname||'Impulse · The Bridge',W/2,H-50);
1609  
1610    return cv;
1611  }
1612  
1613  async function shareCard(){
1614    const btn=el('shareBtn');
1615    const prevText=btn.textContent;
1616    btn.disabled=true; btn.textContent='Preparing…';
1617    try{
1618      const cv=await buildShareCanvas();
1619      await new Promise(resolve=>{
1620        cv.toBlob(async blob=>{
1621          const file=new File([blob],'impulse-the-bridge-result.png',{type:'image/png'});
1622          if(navigator.canShare && navigator.canShare({files:[file]})){
1623            try{ await navigator.share({files:[file],title:'Impulse — The Bridge',text:'My door: '+DOOR[score().rank[0]].n}); return resolve(); }
1624            catch(e){ /* share cancelled or unsupported — fall through to download */ }
1625          }
1626          const url=URL.createObjectURL(blob);
1627          const a=document.createElement('a');
1628          a.href=url; a.download='impulse-the-bridge-result.png';
1629          document.body.appendChild(a); a.click(); a.remove();
1630          setTimeout(()=>URL.revokeObjectURL(url),4000);
1631          resolve();
1632        },'image/png');
1633      });
1634    } finally {
1635      btn.disabled=false; btn.textContent=prevText;
1636    }
1637  }
1638  
1639  
```

---

### 8.5 · `index.html` — the 3D world

```js
   1  /* ═══════════════════════════════════════════════════════════════
   2     THE 3D WORLD — the default view
   3     The same reading, walked through in first person: six rooms, one per
   4     chapter, then three doors. It uses the engine above unchanged and
   5     saves through the same saveRecord(). Everything here lives inside one
   6     function scope, so none of its names can collide with the classic view.
   7     ═══════════════════════════════════════════════════════════════ */
   8  const W3D = (()=>{
   9  // timers only fire while the 3D world is showing, so a switch can never leave a half-run step behind
  10  const setTimeout=(fn,ms)=>window.setTimeout(()=>{ if(PLAY_MODE==='3d') fn(); },ms);
  11  
  12  
  13  const IS_TOUCH = matchMedia('(pointer:coarse)').matches || ('ontouchstart' in window);
  14  const CALM = matchMedia('(prefers-reduced-motion: reduce)').matches;
  15  const TAU = Math.PI*2;
  16  const mix = (a,b,k)=>a+(b-a)*k;
  17  const ease = k=>k<.5?4*k*k*k:1-Math.pow(-2*k+2,3)/2;
  18  const rnd = (a,b)=>b===undefined?Math.random()*a:a+Math.random()*(b-a);
  19  const angDiff = (a,b)=>{ let d=(a-b)%TAU; if(d>Math.PI) d-=TAU; if(d<-Math.PI) d+=TAU; return d; };
  20  const DOOR_HEX = {love:0xe0577a, arranged:0x9d86e8, bridge:0xd9a860};
  21  const DOOR_CSS = {love:'#ff8fab', arranged:'#cdbdff', bridge:'#ffd08a'};
  22  
  23  let renderer, scene, camera, raycaster, GLOW, PETAL, HEART_GEO, hoverGlow;
  24  let sky=null, room=null, mode='menu', tNow=0;
  25  const P = {x:0, z:0, yaw:0, pitch:0, bob:0};     // the player
  26  const EYE = 1.62;
  27  
  28  /* ── small canvas-texture helpers ────────────────────────────── */
  29  function cTex(w,h,draw){
  30    const c=document.createElement('canvas'); c.width=w; c.height=h;
  31    draw(c.getContext('2d'),w,h);
  32    const t=new THREE.CanvasTexture(c); t.anisotropy=4; return t;
  33  }
  34  function rr(g,x,y,w,h,r){
  35    g.beginPath(); g.moveTo(x+r,y); g.arcTo(x+w,y,x+w,y+h,r); g.arcTo(x+w,y+h,x,y+h,r);
  36    g.arcTo(x,y+h,x,y,r); g.arcTo(x,y,x+w,y,r); g.closePath();
  37  }
  38  function wrapLines(g,text,maxW){
  39    const words=String(text).split(' '), lines=[]; let cur='';
  40    for(const w of words){
  41      const tst=cur?cur+' '+w:w;
  42      if(g.measureText(tst).width>maxW && cur){ lines.push(cur); cur=w; } else cur=tst;
  43    }
  44    if(cur) lines.push(cur);
  45    return lines;
  46  }
  47  const lam  = (c,o)=>new THREE.MeshLambertMaterial(Object.assign({color:c},o||{}));
  48  const flat = (c,o)=>new THREE.MeshPhongMaterial(Object.assign({color:c,flatShading:true,shininess:6},o||{}));
  49  const lit  = (c,o)=>new THREE.MeshBasicMaterial(Object.assign({color:c},o||{}));
  50  const addv = (c,op)=>new THREE.MeshBasicMaterial({color:c,transparent:true,opacity:op,blending:THREE.AdditiveBlending,depthWrite:false,side:THREE.DoubleSide});
  51  const ghost= ()=>new THREE.MeshBasicMaterial({colorWrite:false,depthWrite:false});   // invisible, but clickable
  52  
  53  function glowSprite(color,size,op,fog){
  54    const s=new THREE.Sprite(new THREE.SpriteMaterial({map:GLOW,color,transparent:true,opacity:op===undefined?.8:op,
  55      blending:THREE.AdditiveBlending,depthWrite:false,fog:fog!==false}));
  56    s.scale.set(size,size,1); return s;
  57  }
  58  function labelSprite(text,color,h){
  59    const font='600 96px Georgia, "Times New Roman", serif';
  60    const m=document.createElement('canvas').getContext('2d'); let tw=text.length*48;
  61    if(m){ m.font=font; tw=m.measureText(text).width; }
  62    const W=Math.min(2048,Math.ceil(tw+80)), H=140;
  63    const t=cTex(W,H,(g,w,hh)=>{
  64      g.font=font; g.textAlign='center'; g.textBaseline='middle';
  65      g.shadowColor='rgba(20,2,12,.95)'; g.shadowBlur=18; g.fillStyle=color; g.fillText(text,w/2,hh/2);
  66    });
  67    const s=new THREE.Sprite(new THREE.SpriteMaterial({map:t,transparent:true,depthWrite:false,fog:false}));
  68    s.scale.set(h*W/H,h,1); return s;
  69  }
  70  
  71  /* ── a room is a group plus the facts the walk needs ─────────── */
  72  function newRoom(){ return {g:new THREE.Group(), solids:[], ticks:[], curios:[], stations:[], bounds:null, round:0,
  73    spawn:{x:0,z:0,yaw:0}, exit:null, trig:2.3}; }
  74  function kit(R){
  75    const g=R.g, k={
  76      m(geo,mat,x,y,z,ry){ const o=new THREE.Mesh(geo,mat); o.position.set(x||0,y||0,z||0); if(ry) o.rotation.y=ry; g.add(o); return o; },
  77      box(w,h,d,mat,x,y,z,ry){ return k.m(new THREE.BoxGeometry(w,h,d),mat,x,y,z,ry); },
  78      cyl(rt,rb,h,mat,x,y,z,seg){ return k.m(new THREE.CylinderGeometry(rt,rb,h,seg||10),mat,x,y,z); },
  79      sph(r,mat,x,y,z,seg){ return k.m(new THREE.SphereGeometry(r,seg||10,Math.max(6,(seg||10)-2)),mat,x,y,z); },
  80      ico(r,mat,x,y,z){ return k.m(new THREE.IcosahedronGeometry(r,0),mat,x,y,z); },
  81      wall(w,h,mat,x,y,z,ry){ return k.m(new THREE.PlaneGeometry(w,h),mat,x,y,z,ry); },
  82      floor(w,d,mat,x,z,y){ const o=k.m(new THREE.PlaneGeometry(w,d),mat,x||0,y||0,z||0); o.rotation.x=-Math.PI/2; return o; },
  83      ceil(w,d,mat,x,z,y){ const o=k.m(new THREE.PlaneGeometry(w,d),mat,x||0,y,z||0); o.rotation.x=Math.PI/2; return o; },
  84      glow(x,y,z,color,size,op,fog){ const s=glowSprite(color,size,op,fog); s.position.set(x,y,z); g.add(s); return s; },
  85      light(color,int,dist,x,y,z){ const l=new THREE.PointLight(color,int,dist,1.5); l.position.set(x,y,z); g.add(l); return l; },
  86      solid(x,z,r){ R.solids.push({x,z,r}); },
  87      curio(o,color){ R.curios.push({o,color:color||0xff9db8}); return o; },
  88      stars(n,r,color,size){
  89        const pos=new Float32Array(n*3);
  90        for(let i=0;i<n;i++){ const a=rnd(TAU), e=Math.acos(rnd(.02,1)); pos[i*3]=Math.sin(e)*Math.cos(a)*r; pos[i*3+1]=Math.cos(e)*r; pos[i*3+2]=Math.sin(e)*Math.sin(a)*r; }
  91        const geo=new THREE.BufferGeometry(); geo.setAttribute('position',new THREE.BufferAttribute(pos,3));
  92        const p=new THREE.Points(geo,new THREE.PointsMaterial({map:GLOW,color:color||0xffeef4,size:size||2.4,transparent:true,opacity:.9,
  93          blending:THREE.AdditiveBlending,depthWrite:false,fog:false}));
  94        p.raycast=()=>{}; g.add(p); return p;
  95      },
  96      dots(list,color,size,op){            // glowing points: fairy lights, far candles, flowers
  97        const pos=new Float32Array(list.length*3); list.forEach((v,i)=>{pos[i*3]=v[0];pos[i*3+1]=v[1];pos[i*3+2]=v[2];});
  98        const geo=new THREE.BufferGeometry(); geo.setAttribute('position',new THREE.BufferAttribute(pos,3));
  99        const p=new THREE.Points(geo,new THREE.PointsMaterial({map:GLOW,color,size,transparent:true,opacity:op===undefined?.95:op,
 100          blending:THREE.AdditiveBlending,depthWrite:false}));
 101        p.raycast=()=>{}; g.add(p); return p;
 102      }
 103    };
 104    return k;
 105  }
 106  function disposeRoom(){
 107    if(!room) return;
 108    scene.remove(room.g);
 109    room.g.traverse(o=>{
 110      if(o.geometry && !o.geometry._keep) o.geometry.dispose();
 111      const m=o.material;
 112      if(m) (Array.isArray(m)?m:[m]).forEach(x=>{ if(x.map && !x.map._keep) x.map.dispose(); x.dispose(); });
 113    });
 114    room=null;
 115  }
 116  function setSky(stops,fogColor,fogDensity){
 117    if(sky){ scene.remove(sky); sky.geometry.dispose(); sky.material.map.dispose(); sky.material.dispose(); }
 118    const tex=cTex(8,512,(g,w,h)=>{ const gr=g.createLinearGradient(0,0,0,h); stops.forEach(s=>gr.addColorStop(s[0],s[1])); g.fillStyle=gr; g.fillRect(0,0,w,h); });
 119    sky=new THREE.Mesh(new THREE.SphereGeometry(330,24,16),new THREE.MeshBasicMaterial({map:tex,side:THREE.BackSide,fog:false,depthWrite:false}));
 120    sky.renderOrder=-10; sky.raycast=()=>{}; scene.add(sky);
 121    scene.fog=new THREE.FogExp2(fogColor,fogDensity);
 122    renderer.setClearColor(fogColor);
 123  }
 124  
 125  /* ── petals / motes / fireflies: one drifting field around you ── */
 126  let petals=null;
 127  function setPetals(color,count,size,fall,glow){
 128    if(petals){ scene.remove(petals.o); petals.o.geometry.dispose(); petals.o.material.dispose(); petals=null; }
 129    if(CALM) count=Math.round(count*.3); else if(IS_TOUCH) count=Math.round(count*.6);
 130    if(!count) return;
 131    const R=13, H=9, pos=new Float32Array(count*3), ph=new Float32Array(count);
 132    for(let i=0;i<count;i++){ pos[i*3]=P.x+rnd(-R,R); pos[i*3+1]=rnd(0,H); pos[i*3+2]=P.z+rnd(-R,R); ph[i]=Math.random(); }
 133    const geo=new THREE.BufferGeometry(); geo.setAttribute('position',new THREE.BufferAttribute(pos,3));
 134    const mat=new THREE.PointsMaterial({map:glow?GLOW:PETAL,color,size,transparent:true,opacity:glow?.9:.95,depthWrite:false,
 135      blending:glow?THREE.AdditiveBlending:THREE.NormalBlending});
 136    const o=new THREE.Points(geo,mat); o.frustumCulled=false; o.raycast=()=>{}; scene.add(o);
 137    petals={o,pos,ph,count,R,H,fall};
 138  }
 139  function tickPetals(t,dt){
 140    if(!petals) return;
 141    const {pos,ph,count,R,H,fall}=petals;
 142    for(let i=0;i<count;i++){
 143      const j=i*3, p=ph[i];
 144      pos[j+1]-=fall*dt*(.55+p);
 145      pos[j]  +=Math.sin(t*.7+p*40)*dt*.42;
 146      pos[j+2]+=Math.cos(t*.5+p*31)*dt*.34;
 147      if(pos[j+1]<0) pos[j+1]+=H; else if(pos[j+1]>H) pos[j+1]-=H;
 148      if(pos[j]-P.x>R) pos[j]-=2*R; else if(pos[j]-P.x<-R) pos[j]+=2*R;
 149      if(pos[j+2]-P.z>R) pos[j+2]-=2*R; else if(pos[j+2]-P.z<-R) pos[j+2]+=2*R;
 150    }
 151    petals.o.geometry.attributes.position.needsUpdate=true;
 152  }
 153  
 154  /* ── the two threads: a rose light and a gold light that lead you
 155        to the next heart and draw closer together as you answer ──── */
 156  const wisps=[];
 157  let focus=null;                                   // {x,y,z} what the threads are circling
 158  function makeWisps(){
 159    [0xff6f91,0xffd08a].forEach(c=>{
 160      const core=glowSprite(c,.42,.9,false); scene.add(core);
 161      const trail=[]; for(let i=0;i<12;i++){ const s=glowSprite(c,.32*(1-i/13),.4*(1-i/12),false); scene.add(s); trail.push(s); }
 162      wisps.push({core,trail,p:new THREE.Vector3(0,2,-3)});
 163    });
 164  }
 165  function tickWisps(t,dt){
 166    const fx=focus?focus.x:P.x-Math.sin(P.yaw)*4, fz=focus?focus.z:P.z-Math.cos(P.yaw)*4, fy=focus?focus.y+.55:2.4;
 167    const r=mix(.95,.22,braid), k=1-Math.exp(-dt*2.4);
 168    wisps.forEach((w,i)=>{
 169      const a=t*1.5+i*Math.PI;
 170      w.p.x+=(fx+Math.cos(a)*r-w.p.x)*k; w.p.z+=(fz+Math.sin(a)*r-w.p.z)*k;
 171      w.p.y+=(fy+Math.sin(t*2.1+i*2)*.22-w.p.y)*k;
 172      for(let j=w.trail.length-1;j>0;j--) w.trail[j].position.copy(w.trail[j-1].position);
 173      w.trail[0].position.copy(w.core.position);
 174      w.core.position.copy(w.p);
 175    });
 176  }
 177  
 178  /* ── the heart you walk to, and the way out of each room ─────── */
 179  const beacon={g:null,heart:null,hit:null,on:false,x:0,z:0};
 180  const portal={g:null,hit:null,on:false,x:0,z:0};
 181  function heartGeo(){
 182    const s=new THREE.Shape();
 183    s.moveTo(.25,.25); s.bezierCurveTo(.25,.25,.2,0,0,0); s.bezierCurveTo(-.3,0,-.3,.35,-.3,.35);
 184    s.bezierCurveTo(-.3,.55,-.1,.77,.25,.95); s.bezierCurveTo(.6,.77,.8,.55,.8,.35);
 185    s.bezierCurveTo(.8,.35,.8,0,.5,0); s.bezierCurveTo(.35,0,.25,.25,.25,.25);
 186    const g=new THREE.ExtrudeGeometry(s,{depth:.2,bevelEnabled:true,bevelThickness:.06,bevelSize:.05,bevelSegments:2,steps:1,curveSegments:10});
 187    g.center(); g.rotateZ(Math.PI); g._keep=true; return g;
 188  }
 189  function pillarTex(){ return cTex(4,128,(g,w,h)=>{ const gr=g.createLinearGradient(0,0,0,h); gr.addColorStop(0,'rgba(255,255,255,0)'); gr.addColorStop(1,'rgba(255,255,255,.75)'); g.fillStyle=gr; g.fillRect(0,0,w,h); }); }
 190  function makeBeacon(){
 191    const g=new THREE.Group();
 192    beacon.heart=new THREE.Mesh(HEART_GEO,new THREE.MeshPhongMaterial({color:0xff5f86,emissive:0xb01f4a,shininess:90,specular:0xffc0d0}));
 193    beacon.heart.position.y=1.55; beacon.heart.scale.setScalar(.72); g.add(beacon.heart);
 194    beacon.glow=glowSprite(0xff4f7f,2.2,.5,false); beacon.glow.position.y=1.55; g.add(beacon.glow);
 195    const pil=new THREE.Mesh(new THREE.CylinderGeometry(.42,.42,16,14,1,true),
 196      new THREE.MeshBasicMaterial({map:pillarTex(),color:0xff5f8f,transparent:true,opacity:.42,depthWrite:false,side:THREE.DoubleSide,fog:false}));
 197    pil.position.y=8; g.add(pil);
 198    beacon.ring=new THREE.Mesh(new THREE.RingGeometry(.75,.9,40),addv(0xffd08a,.8)); beacon.ring.rotation.x=-Math.PI/2; beacon.ring.position.y=.04; g.add(beacon.ring);
 199    beacon.hit=new THREE.Mesh(new THREE.SphereGeometry(1.1,8,6),ghost()); beacon.hit.position.y=1.5; g.add(beacon.hit);
 200    const l=new THREE.PointLight(0xff9db8,1.2,10,1.5); l.position.y=1.9; g.add(l);
 201    g.visible=false; scene.add(g); beacon.g=g;
 202  
 203    const pg=new THREE.Group();
 204    portal.door=new THREE.Mesh(new THREE.PlaneGeometry(2.1,3.5),addv(0xfff0d8,.85)); portal.door.position.y=1.75; pg.add(portal.door);
 205    const halo=glowSprite(0xffd9a8,7,.9,false); halo.position.y=1.9; pg.add(halo);
 206    const pp=new THREE.Mesh(new THREE.CylinderGeometry(.9,.9,18,14,1,true),
 207      new THREE.MeshBasicMaterial({map:pillarTex(),color:0xffe2b0,transparent:true,opacity:.45,blending:THREE.AdditiveBlending,depthWrite:false,side:THREE.DoubleSide,fog:false}));
 208    pp.position.y=9; pg.add(pp);
 209    portal.hit=new THREE.Mesh(new THREE.BoxGeometry(2.6,3.8,1.2),ghost()); portal.hit.position.y=1.8; pg.add(portal.hit);
 210    pg.visible=false; scene.add(pg); portal.g=pg;
 211  }
 212  function placeBeacon(x,z){
 213    beacon.x=x; beacon.z=z; beacon.on=true;
 214    beacon.g.position.set(x,0,z); beacon.g.visible=true; beacon.g.scale.setScalar(.01);
 215    tween(.7,k=>beacon.g.scale.setScalar(Math.max(.01,k)));
 216    focus={x,y:2.1,z};
 217  }
 218  function hideBeacon(now){
 219    beacon.on=false;
 220    if(now){ beacon.g.visible=false; return; }
 221    tween(.45,k=>beacon.g.scale.setScalar(Math.max(.01,1-k)),()=>{ if(!beacon.on) beacon.g.visible=false; });
 222  }
 223  function placePortal(x,z,yaw){
 224    portal.x=x; portal.z=z; portal.on=true;
 225    portal.g.position.set(x,0,z); portal.g.rotation.y=yaw||0; portal.g.visible=true; portal.g.scale.set(.01,1,.01);
 226    tween(1,k=>portal.g.scale.set(Math.max(.01,k),1,Math.max(.01,k)));
 227    focus={x,y:2.2,z};
 228  }
 229  function hidePortal(){ portal.on=false; portal.g.visible=false; }
 230  function tickBeacon(t){
 231    if(beacon.g.visible){
 232      beacon.heart.rotation.y=t*1.6; beacon.heart.position.y=1.55+Math.sin(t*2)*.12;
 233      const s=2.2*(1+Math.sin(t*3)*.12); beacon.glow.scale.set(s,s,1); beacon.glow.position.y=beacon.heart.position.y;
 234      const r=1+((t*.8)%1)*.6; beacon.ring.scale.set(r,r,r); beacon.ring.material.opacity=.8*(1-((t*.8)%1));
 235    }
 236    if(portal.g.visible) portal.door.material.opacity=.7+Math.sin(t*2.2)*.15;
 237  }
 238  
 239  /* ── tweens and bursts ───────────────────────────────────────── */
 240  const tweens=[];
 241  function tween(d,f,done){ if(CALM) d=Math.min(d,.25); tweens.push({t:0,d,f,done}); }
 242  function tickTweens(dt){
 243    for(let i=tweens.length-1;i>=0;i--){
 244      const w=tweens[i]; if(!w) continue; w.t+=dt; const k=Math.min(1,w.t/w.d);
 245      w.f(ease(k));
 246      if(k>=1){ tweens.splice(i,1); if(w.done) w.done(); }
 247    }
 248  }
 249  const bursts=[];
 250  function burst(x,y,z,color,n){
 251    if(CALM) return;
 252    n=n||34;
 253    const pos=new Float32Array(n*3), vel=[];
 254    for(let i=0;i<n;i++){ pos[i*3]=x; pos[i*3+1]=y; pos[i*3+2]=z; vel.push([rnd(-1.6,1.6),rnd(.4,2.8),rnd(-1.6,1.6)]); }
 255    const geo=new THREE.BufferGeometry(); geo.setAttribute('position',new THREE.BufferAttribute(pos,3));
 256    const o=new THREE.Points(geo,new THREE.PointsMaterial({map:PETAL,color,size:.2,transparent:true,opacity:1,depthWrite:false,depthTest:false}));
 257    o.frustumCulled=false; o.renderOrder=60; o.raycast=()=>{}; scene.add(o); bursts.push({o,pos,vel,t:0});
 258  }
 259  function tickBursts(dt){
 260    for(let i=bursts.length-1;i>=0;i--){
 261      const b=bursts[i]; b.t+=dt;
 262      for(let j=0;j<b.vel.length;j++){ const v=b.vel[j]; v[1]-=2.6*dt; b.pos[j*3]+=v[0]*dt; b.pos[j*3+1]+=v[1]*dt; b.pos[j*3+2]+=v[2]*dt; }
 263      b.o.geometry.attributes.position.needsUpdate=true; b.o.material.opacity=Math.max(0,1-b.t/1.4);
 264      if(b.t>1.4){ scene.remove(b.o); b.o.geometry.dispose(); b.o.material.dispose(); bursts.splice(i,1); }
 265    }
 266  }
 267  /* a small flower of light is left wherever an answer was given */
 268  function bloom(x,z,color){
 269    if(!room) return;
 270    const g=new THREE.Group(); g.position.set(x,0,z);
 271    const stem=new THREE.Mesh(new THREE.CylinderGeometry(.025,.035,.9,6),lam(0x6a8a5a)); stem.position.y=.45; g.add(stem);
 272    for(let i=0;i<5;i++){ const a=i/5*TAU; const p=new THREE.Mesh(new THREE.SphereGeometry(.13,8,6),lit(color)); p.position.set(Math.cos(a)*.15,.95,Math.sin(a)*.15); p.scale.y=.6; g.add(p); }
 273    const c=new THREE.Mesh(new THREE.SphereGeometry(.09,8,6),lit(0xfff0c0)); c.position.y=.97; g.add(c);
 274    const gl=glowSprite(color,1.5,.7); gl.position.y=1; g.add(gl);
 275    g.scale.setScalar(.01); room.g.add(g);
 276    tween(1.1,k=>g.scale.setScalar(Math.max(.01,k)));
 277  }
 278  
 279  /* ── the four answer cards ───────────────────────────────────── */
 280  const cardGroup=new THREE.Group();
 281  let cards=[], hoverCard=-1;
 282  const CARD_W=2.0, CARD_H=.8, CARD_GAP=.14;
 283  function cardTex(n,text){
 284    return cTex(1000,400,(g,W,H)=>{
 285      rr(g,8,8,W-16,H-16,46); g.fillStyle='#fff6ee'; g.fill();
 286      g.lineWidth=10; g.strokeStyle='#e88aa3'; g.stroke();
 287      g.beginPath(); g.arc(92,H/2,44,0,TAU); g.fillStyle='#c23b62'; g.fill();
 288      g.fillStyle='#fff'; g.font='600 50px Georgia, serif'; g.textAlign='center'; g.textBaseline='middle'; g.fillText(String(n),92,H/2+3);
 289      g.fillStyle='#3a1024'; g.textAlign='left';
 290      let lines=[], fs=58;
 291      for(const s of [60,54,48,43,38,34]){ fs=s; g.font='500 '+s+'px Georgia, "Times New Roman", serif'; lines=wrapLines(g,text,W-230); if(lines.length*s*1.22<=H-60) break; }
 292      const lh=fs*1.22, y0=H/2-(lines.length-1)*lh/2;
 293      lines.forEach((ln,i)=>g.fillText(ln,170,y0+i*lh+2));
 294    });
 295  }
 296  function clearCards(){
 297    cards.forEach(c=>{ cardGroup.remove(c.m); cardGroup.remove(c.gl); c.m.geometry.dispose(); c.m.material.map.dispose(); c.m.material.dispose(); c.gl.geometry.dispose(); c.gl.material.dispose(); });
 298    cards=[]; hoverCard=-1;
 299  }
 300  /* how far away a block of W x H must stand to fit in the free part of the
 301     screen below the caption, and how far to tilt the head to centre it there */
 302  function frameFit(W,H,topFrac){
 303    const tanH=Math.tan(camera.fov*Math.PI/360), top=topFrac+.02, bot=IS_TOUCH?.97:.93;
 304    const avail=Math.max(.3,bot-top), mid=(top+bot)/2;
 305    const d=Math.max(2.4, H/(avail*2*tanH)*1.06, W/(1.84*tanH*camera.aspect));
 306    return {d, pitch:Math.atan((2*mid-1)*tanH)};
 307  }
 308  function spawnCards(opts,topFrac,yaw,fromXZ,animate){
 309    clearCards();
 310    const cols=camera.aspect>1.15?2:1, rows=Math.ceil(opts.length/cols);
 311    const W=cols*CARD_W+(cols-1)*CARD_GAP, H=rows*CARD_H+(rows-1)*CARD_GAP;
 312    const fit=frameFit(W,H,topFrac);
 313    cardGroup.position.set(P.x-Math.sin(yaw)*fit.d, EYE, P.z-Math.cos(yaw)*fit.d);
 314    cardGroup.rotation.set(0,yaw,0); cardGroup.updateMatrixWorld(true);
 315    const from=new THREE.Vector3(fromXZ.x,1.55,fromXZ.z); cardGroup.worldToLocal(from);
 316    opts.forEach((o,i)=>{
 317      const c=i%cols, r=Math.floor(i/cols);
 318      const slot=new THREE.Vector3((c-(cols-1)/2)*(CARD_W+CARD_GAP), ((rows-1)/2-r)*(CARD_H+CARD_GAP), 0);
 319      const m=new THREE.Mesh(new THREE.PlaneGeometry(CARD_W,CARD_H),new THREE.MeshBasicMaterial({map:cardTex(i+1,o.t),transparent:true,depthTest:false,depthWrite:false,fog:false}));
 320      m.renderOrder=52;
 321      const gl=new THREE.Mesh(new THREE.PlaneGeometry(CARD_W+.5,CARD_H+.5),new THREE.MeshBasicMaterial({map:GLOW,color:0xff8fab,transparent:true,opacity:0,blending:THREE.AdditiveBlending,depthTest:false,depthWrite:false,fog:false}));
 322      gl.renderOrder=51; gl.raycast=()=>{};
 323      cardGroup.add(gl); cardGroup.add(m);
 324      const card={m,gl,slot,i,ph:Math.random()*TAU,s:1,live:false};
 325      cards.push(card);
 326      if(!animate||CALM){ m.position.copy(slot); gl.position.copy(slot); card.live=true; return; }
 327      m.position.copy(from); gl.position.copy(from); m.scale.setScalar(.05);
 328      setTimeout(()=>{ if(cards[i]!==card) return; tween(.6,k=>{ m.position.lerpVectors(from,slot,k); gl.position.copy(m.position); m.scale.setScalar(mix(.05,1,k)); },()=>{card.live=true;}); }, i*90);
 329    });
 330    return fit;
 331  }
 332  function tickCards(t,dt){
 333    cards.forEach((c,i)=>{
 334      if(!c.live) return;
 335      const want=i===hoverCard?1.07:1; c.s+=(want-c.s)*Math.min(1,dt*12);
 336      c.m.scale.setScalar(c.s);
 337      c.m.position.y=c.slot.y+(CALM?0:Math.sin(t*1.3+c.ph)*.018);
 338      c.gl.position.copy(c.m.position); c.gl.position.z=-.02;
 339      c.gl.material.opacity+=((i===hoverCard?.75:0)-c.gl.material.opacity)*Math.min(1,dt*10);
 340    });
 341  }
 342  
 343  /* ── sound: a few soft tones, nothing more ───────────────────── */
 344  let AC=null, soundOn=true;
 345  try{ soundOn=localStorage.getItem('bridge3d_sound')!=='off'; }catch(e){}
 346  function tone(f,delay,dur,vol,type){
 347    if(!soundOn) return;
 348    try{
 349      if(!AC) AC=new (window.AudioContext||window.webkitAudioContext)();
 350      if(AC.state==='suspended') AC.resume();
 351      const t0=AC.currentTime+(delay||0), o=AC.createOscillator(), g=AC.createGain();
 352      o.type=type||'sine'; o.frequency.value=f;
 353      g.gain.setValueAtTime(0,t0); g.gain.linearRampToValueAtTime(vol||.06,t0+.03); g.gain.exponentialRampToValueAtTime(.0001,t0+(dur||1.2));
 354      o.connect(g); g.connect(AC.destination); o.start(t0); o.stop(t0+(dur||1.2)+.05);
 355    }catch(e){}
 356  }
 357  const NOTES=[392,440,523.25,587.33];
 358  function sfxPick(i){ tone(NOTES[i%4],0,1.3,.07); tone(NOTES[i%4]*1.5,.1,1.1,.035); }
 359  function sfxOpen(){ tone(659.25,0,.9,.035,'triangle'); }
 360  function sfxDoor(){ [392,493.88,587.33,783.99].forEach((f,i)=>tone(f,i*.13,1.6,.05)); }
 361  function sfxTouch(){ tone(880,0,.5,.03,'triangle'); tone(1318.5,.06,.4,.015,'sine'); }
 362  
 363  /* ── 6. THE ROOMS ────────────────────────────────────────────────
 364     Each builder returns a room: what you see, where you start, where
 365     the hearts stand, and where the way out is. Nothing is downloaded:
 366     every object is put together from simple shapes. */
 367  function seeded(n){ let s=n; return ()=>{ s=(s*16807)%2147483647; return (s%10000)/10000; }; }
 368  function catenary(x0,x1,y,z,n,sag){ const out=[]; for(let i=0;i<=n;i++){ const k=i/n; out.push([mix(x0,x1,k), y-Math.sin(k*Math.PI)*sag, z]); } return out; }
 369  
 370  /* the opening: a sky of hearts to stand in while reading the first page */
 371  function roomIntro(){
 372    const R=newRoom(), k=kit(R);
 373    R.bounds={x0:-1,x1:1,z0:-1,z1:1};
 374    setSky([[0,'#2a0f3a'],[.35,'#8a3a6e'],[.5,'#ffb09a'],[.6,'#7a3560'],[1,'#2a0f2a']],0x7a3560,.012);
 375    R.g.add(new THREE.HemisphereLight(0xffd8e0,0x5a2040,1));
 376    const d=new THREE.DirectionalLight(0xffc0a0,.7); d.position.set(3,5,2); R.g.add(d);
 377    k.stars(400,260,0xffe6f0,2.2);
 378    const hm=[0xff5f86,0xff8fab,0xffc2d1,0xffd08a,0xc9a4ff], hearts=[];
 379    for(let i=0;i<36;i++){
 380      const a=rnd(TAU), r=rnd(5,17);
 381      const h=k.m(HEART_GEO,new THREE.MeshPhongMaterial({color:hm[i%5],emissive:0x3a0a1c,shininess:60}),Math.cos(a)*r,rnd(-2,7),Math.sin(a)*r);
 382      h.scale.setScalar(rnd(.4,1.3)); h.userData={y:h.position.y,p:rnd(TAU),s:rnd(.2,.7)}; hearts.push(h);
 383    }
 384    R.ticks.push(t=>hearts.forEach(h=>{ h.position.y=h.userData.y+Math.sin(t*h.userData.s+h.userData.p)*.5; h.rotation.y=t*h.userData.s+h.userData.p; }));
 385    setPetals(0xffb7cf,380,.17,.45);
 386    return R;
 387  }
 388  
 389  /* I · The House You Grew Up In */
 390  function roomHouse(){
 391    const R=newRoom(), k=kit(R);
 392    R.bounds={x0:-5.2,x1:5.2,z0:-19.2,z1:3.2}; R.spawn={x:0,z:2.2,yaw:0};
 393    setSky([[0,'#4a2038'],[.5,'#f2a07b'],[1,'#3a1626']],0x5a2636,.010);
 394    R.g.add(new THREE.HemisphereLight(0xffe6d6,0x6a3040,.95));
 395    const sun=new THREE.DirectionalLight(0xffc89a,.5); sun.position.set(-6,5,-4); R.g.add(sun);
 396    const wood=cTex(256,256,g=>{ for(let i=0;i<8;i++){ g.fillStyle=i%2?'#8a5340':'#9a6049'; g.fillRect(0,i*32,256,32); g.fillStyle='rgba(50,20,12,.35)'; g.fillRect(0,i*32,256,2); g.fillRect((i*83)%256,i*32,2,32);} });
 397    wood.wrapS=wood.wrapT=THREE.RepeatWrapping; wood.repeat.set(6,12);
 398    k.floor(12,24,lam(0xffffff,{map:wood}),0,-8);
 399    k.floor(4.4,11,lam(0x9c3a55),0,-9,.012); k.floor(3.8,10.4,lam(0xd0708a),0,-9,.02);
 400    const wallM=lam(0xe2aab0), dado=lam(0x8f4c5c), trim=lam(0xf7e3d6);
 401    k.box(.3,3.8,24,wallM,-6,1.9,-8); k.box(.3,3.8,24,wallM,6,1.9,-8); k.box(12.3,3.8,.3,wallM,0,1.9,4); k.box(12.3,3.8,.3,wallM,0,1.9,-20);
 402    k.box(.34,1.05,24,dado,-5.98,.52,-8); k.box(.34,1.05,24,dado,5.98,.52,-8); k.box(12,1.05,.34,dado,0,.52,-19.98);
 403    k.box(.36,.08,24,trim,-5.97,1.08,-8); k.box(.36,.08,24,trim,5.97,1.08,-8);
 404    k.ceil(12,24,lam(0xf6e2d6),0,-8,3.8);
 405    [-2,-8.5,-15].forEach(z=>{                                   // three windows full of late sun
 406      k.wall(1.9,2.1,lit(0xffd7a2),-5.83,2.25,z,Math.PI/2);
 407      k.box(.08,2.2,.07,trim,-5.8,2.25,z); k.box(.08,.07,2,trim,-5.8,2.25,z);
 408      k.box(.1,.1,2.2,trim,-5.8,3.34,z); k.box(.1,.1,2.2,trim,-5.8,1.16,z);
 409      k.glow(-5.5,2.25,z,0xffc890,5,.55);
 410      k.floor(2.6,2.2,addv(0xffc890,.16),-3.9,z,.03);
 411    });
 412    const tW=flat(0x6e3b2c), cloth=lam(0xfdeee6);               // dinner, the good plates out
 413    k.box(2.8,.1,1.4,tW,2.4,.8,-2.4); k.box(2.9,.02,1.5,cloth,2.4,.86,-2.4);
 414    [[1.2,-1.85],[3.6,-1.85],[1.2,-2.95],[3.6,-2.95]].forEach(p=>k.box(.1,.8,.1,tW,p[0],.4,p[1]));
 415    [[1.7,-2.05],[3.1,-2.05],[1.7,-2.75],[3.1,-2.75]].forEach(p=>{ const pl=k.cyl(.19,.19,.02,lam(0xffffff),p[0],.885,p[1],14); k.cyl(.11,.11,.025,lam(0xf7c9d2),p[0],.89,p[1],12); k.curio(pl,0xffffff); });
 416    [[1.7,-1.35,0],[3.1,-1.35,0],[1.7,-3.45,1],[3.1,-3.45,1]].forEach(c=>{ k.box(.5,.06,.5,tW,c[0],.5,c[1]); k.box(.5,.7,.06,tW,c[0],.85,c[1]+(c[2]?-.24:.24)); });
 417    k.cyl(.035,.035,.24,lam(0xfff4ea),2.4,.99,-2.4,6); const cf=k.glow(2.4,1.2,-2.4,0xffb060,.7,.95);
 418    k.curio(k.sph(.07,lit(0xffd08a),2.4,1.15,-2.4,8),0xffc070);
 419    k.solid(2.4,-2.4,1.75);
 420    const pc=[0xf6c1c7,0xe9d2a8,0xc9b6e4,0xf3a6b5,0xd7e2c2,0xf0c9a0];   // the wall of photographs
 421    [[-5.4,2.3,.9,.7],[-6.6,2.0,.7,.9],[-7.6,2.45,.8,.6],[-5.9,1.35,.7,.55],[-7.1,1.3,.9,.7],[-8.3,1.75,.6,.8]].forEach((f,i)=>{
 422      const fr=k.box(.06,f[3]+.14,f[2]+.14,flat(0xd9a860),5.8,f[1],f[0]); k.wall(f[2],f[3],lit(pc[i]),5.76,f[1],f[0],-Math.PI/2); k.curio(fr,0xffd08a);
 423    });
 424    for(let i=0;i<7;i++) k.box(2.2,.24*(i+1),.52,flat(i%2?0x7a4636:0x86503e),-4.7,.12*(i+1),-10.2-i*.52);   // the stairs you were sent up
 425    k.box(.08,1,3.9,flat(0x5a3026),-3.62,1.5,-11.8); k.solid(-4.7,-11.7,1.9);
 426    k.box(.14,2.5,1.25,flat(0xf7e3d6),5.82,1.25,-13.4);                // the door you learned to close first
 427    const dr=k.box(.1,2.3,1.05,flat(0x6a3340),5.76,1.15,-13.4);
 428    k.sph(.06,lit(0xffd08a),5.66,1.1,-13.0,8); k.box(.02,.03,1,lit(0xffe2a8),5.7,.02,-13.4); k.curio(dr,0xffd08a);
 429    const vel=flat(0xa8405c);                                    // armchair, lamp and shelf
 430    k.box(1.1,.45,1,vel,-3.9,.3,-16.6); k.box(1.1,.9,.25,vel,-3.9,.8,-17.1); k.box(.22,.6,1,vel,-4.45,.55,-16.6); k.box(.22,.6,1,vel,-3.35,.55,-16.6); k.solid(-3.9,-16.7,1);
 431    k.cyl(.03,.03,1.7,lam(0x3a2024),-2.5,.85,-17.3,6); const sh=k.cyl(.16,.34,.4,lit(0xffd9a8),-2.5,1.85,-17.3,12); k.glow(-2.5,1.8,-17.3,0xffc890,2.6,.7); k.curio(sh,0xffd08a);
 432    k.box(2.2,2.6,.4,flat(0x5f3226),3.6,1.3,-19.6);
 433    const bk=seeded(7); for(let r=0;r<4;r++) for(let i=0;i<9;i++){ const b=k.box(.16,.42+bk()*.1,.26,lam([0xc9627c,0xe9c48a,0x8a6fc0,0xf0a9bb,0x7a9a8a][Math.floor(bk()*5)]),2.75+i*.21,.35+r*.62,-19.5); if(i===4&&r===2) k.curio(b,0xffd08a); }
 434    [-5.2,-12,-18].forEach((z,i)=>{ k.cyl(.012,.012,.9,lam(0x3a2024),0,3.35,z,5); const b=k.sph(.2,lit(0xffe0b0),0,2.85,z,12); k.glow(0,2.85,z,0xffc890,3,.75); if(i<2) k.light(0xffc48a,.7,13,0,2.8,z); k.curio(b,0xffd08a); });
 435    k.box(2.6,3.1,.16,flat(0xf7e3d6),0,1.55,-19.8); k.box(1.05,2.7,.1,flat(0x8a3a50),-.55,1.4,-19.72); k.box(1.05,2.7,.1,flat(0x8a3a50),.55,1.4,-19.72);
 436    R.ticks.push(t=>{ cf.material.opacity=.8+Math.sin(t*9)*.12; });
 437    R.stations=[{x:.2,z:-2.4},{x:2.6,z:-7.4},{x:-2.2,z:-10.4},{x:2.6,z:-13.4},{x:-1.3,z:-16.2}];
 438    R.exit={x:0,z:-18.9,yaw:0};
 439    setPetals(0xffe2b8,150,.07,.05,true);
 440    return R;
 441  }
 442  
 443  /* II · The Room With No Lights */
 444  function roomDark(){
 445    const R=newRoom(), k=kit(R);
 446    R.bounds={x0:-9,x1:9,z0:-27,z1:3.5}; R.spawn={x:0,z:2.4,yaw:0};
 447    setSky([[0,'#05020a'],[.5,'#1e0b26'],[1,'#0a0410']],0x0f0716,.05);
 448    R.g.add(new THREE.HemisphereLight(0x5a3a78,0x120818,.45));
 449    k.floor(90,90,new THREE.MeshPhongMaterial({color:0x180b20,specular:0x7a4468,shininess:70}),0,-12);
 450    k.stars(520,240,0xfff0f6,2.4);
 451    const sr=seeded(11), far=[]; for(let i=0;i<280;i++){ const x=(sr()-.5)*60, z=14-sr()*62; if(Math.abs(x)<3.2) continue; far.push([x,.14,z]); }
 452    k.dots(far,0xffb060,.26,.95);
 453    const flames=[];
 454    const candle=(x,z,h)=>{ const c=k.cyl(.05,.06,h,lam(0xf4e6d8),x,h/2,z,7); flames.push(k.glow(x,h+.1,z,0xffb060,.6,.95)); k.curio(c,0xffc070); };
 455    R.stations=[{x:-1.5,z:-3.2},{x:2.6,z:-7.8},{x:-2.6,z:-12.4},{x:2.2,z:-17},{x:-1,z:-21.6}];
 456    R.stations.forEach((s,i)=>{ for(let j=0;j<5;j++){ const a=j/5*TAU+i; candle(s.x+Math.cos(a)*(2.7+j%2*.6), s.z+Math.sin(a)*(2.7+j%2*.6), .18+((i+j)%3)*.12); } });
 457    [-5,-13,-21].forEach(z=>k.dots(catenary(-9,9,3.9,z,22,.9),0xffd9a8,.2,.9));   // small lights overhead
 458    const sheet=flat(0x4a2c52);                                    // an unmade bed
 459    k.box(2.2,.4,1.6,sheet,-5,.3,-4.6); k.box(2.3,.14,1.7,flat(0x6a4472),-5,.56,-4.6); const pw=k.box(.6,.16,.9,lam(0xe9dce6),-5.75,.68,-4.6); k.solid(-5,-4.6,1.5); k.curio(pw,0xffd9ea);
 460    const ph=k.box(.16,.02,.32,lit(0xcfe2ff),4.4,.02,-9.6); const pg=k.glow(4.4,.2,-9.6,0x9fc2ff,1.6,.6); k.curio(ph,0x9fc2ff);   // a phone that has not lit up
 461    const dk=flat(0x3a2440);                                       // an empty chair, an empty door frame, a window with a moon
 462    const ch=k.box(.5,.06,.5,dk,-5,.5,-14.6); k.box(.5,.8,.06,dk,-5,.9,-14.85); [[-.2,-.2],[.2,-.2],[-.2,.2],[.2,.2]].forEach(p=>k.box(.05,.5,.05,dk,-5+p[0],.25,-14.6+p[1])); k.solid(-5,-14.6,.6); k.curio(ch,0xcdbdff);
 463    k.box(.14,2.6,.14,dk,4.6,1.3,-19.4); k.box(.14,2.6,.14,dk,6,1.3,-19.4); k.box(1.54,.14,.14,dk,5.3,2.6,-19.4);
 464    k.box(1.7,.08,.08,dk,-6,3,-22); k.box(1.7,.08,.08,dk,-6,1.4,-22); k.box(.08,1.68,.08,dk,-6.85,2.2,-22); k.box(.08,1.68,.08,dk,-5.15,2.2,-22); k.box(.06,1.6,.06,dk,-6,2.2,-22);
 465    k.glow(-6,2.3,-22.6,0xdfe6ff,2.2,.8);
 466    [[-1.1,1.75,.08,3.5],[1.1,1.75,.08,3.5],[0,3.5,2.28,.08]].forEach(b=>k.box(b[2],b[3],.06,lit(0xffe2b8),b[0],b[1],-27.2));   // a door drawn in light
 467    R.ticks.push(t=>{ flames.forEach((f,i)=>{ const s=.6+Math.sin(t*8+i*1.7)*.05; f.scale.set(s,s,1); }); pg.material.opacity=.45+Math.sin(t*2.2)*.2; });
 468    R.exit={x:0,z:-25.8,yaw:0};
 469    setPetals(0xffc070,110,.1,-.07,true);
 470    return R;
 471  }
 472  
 473  /* III · The Fork */
 474  function roomFork(){
 475    const R=newRoom(), k=kit(R);
 476    R.bounds={x0:-11,x1:11,z0:-31,z1:3.5}; R.spawn={x:0,z:2.4,yaw:0};
 477    setSky([[0,'#2b1b4f'],[.3,'#8a437e'],[.46,'#f58f93'],[.5,'#ffcaa2'],[.515,'#6a4470'],[1,'#3f2a4a']],0x9a5a82,.014);
 478    R.g.add(new THREE.HemisphereLight(0xffc8d6,0x56386a,.95));
 479    const sun=new THREE.DirectionalLight(0xffb89a,.55); sun.position.set(-3,2.5,-10); R.g.add(sun);
 480    k.floor(160,160,lam(0x735079),0,-20);
 481    const sr=seeded(5), fl=[], fl2=[];
 482    for(let i=0;i<900;i++){ const x=(sr()-.5)*46, z=10-sr()*50; if(Math.abs(x)<1.3&&z>-20) continue; (i%3?fl:fl2).push([x,.09,z]); }
 483    k.dots(fl,0xffc6dc,.16,.9); k.dots(fl2,0xfff1c8,.14,.9);
 484    const stone=lam(0xf3ddd2);
 485    for(let z=2.5;z>-19.5;z-=.95) k.cyl(.42,.46,.06,stone,Math.sin(z*.55)*.45,.03,z,7);
 486    for(let i=1;i<=13;i++){ const kk=i/13; k.cyl(.4,.44,.06,stone,-kk*7,.03,-19.5-kk*10.5,7); k.cyl(.4,.44,.06,stone,kk*7,.03,-19.5-kk*10.5,7); }
 487    const pinks=[0xffa9c4,0xff8fb0,0xffc7d8,0xf7b0d0,0xffd6e2];
 488    const tree=(x,z,s,cur)=>{ k.cyl(.13*s,.22*s,2.3*s,flat(0x4f2f3e),x,1.15*s,z,6); for(let i=0;i<6;i++){ const b=k.ico((.7+sr()*.5)*s,flat(pinks[Math.floor(sr()*5)]),x+(sr()-.5)*1.8*s,(2.5+sr()*1.2)*s,z+(sr()-.5)*1.8*s); if(cur&&!i) k.curio(b,0xffb7cf); } k.solid(x,z,.45*s); };
 489    for(let i=0;i<24;i++){ const side=i%2?1:-1, z=3-i*1.55; let x=side*(3+sr()*6.5); if(z<-19) x=side*(Math.abs(x)<5?10.2:Math.abs(x)+3.5); tree(x,z,.85+sr()*.5,i%3===0); }
 490    tree(0,-34.5,1.5); tree(-3.2,-35,1.2); tree(3.2,-35,1.2);
 491    [[-2,-1],[2,-6.5],[-2,-12],[2,-17.5]].forEach(p=>{ k.cyl(.04,.05,1.5,lam(0x3a2030),p[0],.75,p[1],6); const l=k.box(.26,.34,.26,lit(0xffe0a8),p[0],1.65,p[1]); k.glow(p[0],1.65,p[1],0xffc880,2.2,.8); k.curio(l,0xffd08a); });
 492    k.glow(-60,62,-200,0xfff2e0,46,.95,false);
 493    const mkDoor=(x,z,ry,col,open,name)=>{     // the door you open (gold, ajar) and the door opened for you (violet, shut)
 494      const g=new THREE.Group(); g.position.set(x,0,z); g.rotation.y=ry; R.g.add(g);
 495      const fm=flat(0xf3ddd2); const add=(geo,mat,px,py,pz)=>{ const o=new THREE.Mesh(geo,mat); o.position.set(px,py,pz); g.add(o); return o; };
 496      add(new THREE.BoxGeometry(.2,3.3,.3),fm,-1,1.65,0); add(new THREE.BoxGeometry(.2,3.3,.3),fm,1,1.65,0); add(new THREE.BoxGeometry(2.2,.2,.3),fm,0,3.3,0);
 497      add(new THREE.PlaneGeometry(1.8,3.2),lit(open?0xffe6b0:0x2a1838),0,1.6,-.05);
 498      const piv=new THREE.Group(); piv.position.set(-.9,0,.05); g.add(piv);
 499      const pan=new THREE.Mesh(new THREE.BoxGeometry(1.8,3.2,.1),flat(col)); pan.position.set(.9,1.6,0); piv.add(pan);
 500      piv.rotation.y=open?-1.25:0;
 501      const gs=glowSprite(open?0xffd08a:0xb9a4ff,open?7:4,open?.9:.5); gs.position.set(0,1.8,.4); g.add(gs);
 502      const lb=labelSprite(name,open?'#ffe6b0':'#e0d4ff',.75); lb.position.set(0,4.3,0); g.add(lb);
 503      k.curio(pan,open?0xffd08a:0xcdbdff); k.solid(x,z,1.3);
 504    };
 505    mkDoor(-7.4,-30.6,.45,0xd9a860,true,'the one you open');
 506    mkDoor(7.4,-30.6,-.45,0x7a5fc0,false,'the one opened for you');
 507    k.cyl(.09,.11,2.6,flat(0x4f2f3e),-1.35,1.3,-29.4,6); k.cyl(.09,.11,2.6,flat(0x4f2f3e),1.35,1.3,-29.4,6);   // an arch of roses: the way on
 508    k.m(new THREE.TorusGeometry(1.35,.09,6,18,Math.PI),flat(0x4f2f3e),0,2.6,-29.4);
 509    for(let i=0;i<26;i++){ const a=i/25*Math.PI; k.ico(.2+sr()*.12,flat(pinks[i%5]),Math.cos(a)*1.38,2.6+Math.sin(a)*1.38,-29.4+(sr()-.5)*.3); }
 510    for(let i=0;i<8;i++){ k.ico(.18,flat(pinks[i%5]),-1.35+(sr()-.5)*.3,.4+i*.3,-29.4); k.ico(.18,flat(pinks[(i+2)%5]),1.35+(sr()-.5)*.3,.4+i*.3,-29.4); }
 511    R.stations=[{x:.3,z:-2.8},{x:-1.2,z:-7.6},{x:1.2,z:-12.4},{x:-.4,z:-17.2},{x:-4.2,z:-22.4},{x:4.2,z:-22.4},{x:0,z:-25.4}];
 512    R.exit={x:0,z:-29.2,yaw:0};
 513    setPetals(0xffb7cf,560,.18,.5);
 514    return R;
 515  }
 516  
 517  /* IV · The Mirror: a hall of six mirrors. At each one a rose figure
 518     (what you want) and a violet figure (what is expected) stand in the
 519     glass, and the light between their heads is the gap being measured. */
 520  function roomMirror(){
 521    const R=newRoom(), k=kit(R);
 522    R.bounds={x0:-3.5,x1:3.5,z0:-30.4,z1:3.2}; R.spawn={x:0,z:2.2,yaw:0}; R.trig=1.9;
 523    setSky([[0,'#1a0612'],[1,'#1a0612']],0x2c0d20,.018);
 524    R.g.add(new THREE.HemisphereLight(0xffdbe4,0x45121f,.85));
 525    const chk=cTex(64,64,g=>{ g.fillStyle='#f6dde0'; g.fillRect(0,0,64,64); g.fillStyle='#b9697f'; g.fillRect(0,0,32,32); g.fillRect(32,32,32,32); });
 526    chk.wrapS=chk.wrapT=THREE.RepeatWrapping; chk.repeat.set(4.5,18); chk.magFilter=THREE.NearestFilter;
 527    k.floor(9,36,new THREE.MeshPhongMaterial({color:0xffffff,map:chk,specular:0xffd0dc,shininess:90}),0,-14);
 528    const wine=lam(0x5e1a36), gold=flat(0xd9a860,{shininess:60});
 529    k.box(.3,5.4,36,wine,-4.65,2.7,-14); k.box(.3,5.4,36,wine,4.65,2.7,-14); k.box(9.6,5.4,.3,wine,0,2.7,4); k.box(9.6,5.4,.3,wine,0,2.7,-32);
 530    k.ceil(9,36,lam(0x2c0a1a),0,-14,5.4);
 531    [-4.47,4.47].forEach(x=>{ k.box(.08,.22,36,gold,x,.11,-14); k.box(.08,.1,36,gold,x,4.3,-14); });
 532    const mirTex=cTex(128,256,(g,w,h)=>{ const gr=g.createLinearGradient(0,0,w,h); gr.addColorStop(0,'#fbe9ee'); gr.addColorStop(.35,'#d8b6c6'); gr.addColorStop(.6,'#f6dfe8'); gr.addColorStop(1,'#b890aa'); g.fillStyle=gr; g.fillRect(0,0,w,h);
 533      g.globalAlpha=.35; g.fillStyle='#fff'; g.beginPath(); g.moveTo(10,h); g.lineTo(60,0); g.lineTo(84,0); g.lineTo(34,h); g.fill(); });
 534    const silTex=cTex(128,256,(g)=>{ g.fillStyle='#fff'; g.beginPath(); g.arc(64,52,30,0,TAU); g.fill(); g.beginPath(); g.moveTo(14,256); g.quadraticCurveTo(14,96,64,92); g.quadraticCurveTo(114,96,114,256); g.fill(); });
 535    R.mirrors=[];
 536    [-3.5,-8,-12.5,-17,-21.5,-26].forEach((z,i)=>{
 537      const side=i%2?1:-1, wx=side*4.46, ry=-side*Math.PI/2;
 538      const glass=k.wall(2.2,3.2,lit(0xf6dbe4,{map:mirTex}),wx,1.9,z,ry);
 539      k.box(.1,3.4,.12,gold,wx,1.9,z-1.16); k.box(.1,3.4,.12,gold,wx,1.9,z+1.16); k.box(.1,.12,2.44,gold,wx,.24,z); k.box(.1,.12,2.44,gold,wx,3.56,z);
 540      k.m(new THREE.TorusGeometry(1.16,.07,6,16,Math.PI),gold,wx,3.56,z,Math.PI/2);
 541      const sil=c=>{ const m=k.wall(.95,1.9,new THREE.MeshBasicMaterial({map:silTex,color:c,transparent:true,opacity:0,depthWrite:false}),wx-side*.05,1.2,z,ry); m.renderOrder=3; return m; };
 542      const silA=sil(0xff5f86), silB=sil(0x8a6fe0);
 543      const hx=wx-side*.25, hy=2.42;
 544      const orbA=k.sph(.1,lit(0xff7b9c),hx,hy,z,12), orbB=k.sph(.1,lit(0xb9a4ff),hx,hy,z,12);
 545      const gA=k.glow(hx,hy,z,0xff7b9c,1.1,.95), gB=k.glow(hx,hy,z,0xb9a4ff,1.1,.95);
 546      const beam=k.box(.05,.05,1,addv(0xfff0c8,.9),hx,hy,z);
 547      const done=k.glow(wx-side*.2,3.6,z,0xffd08a,2.4,0);
 548      [orbA,orbB,gA,gB,beam].forEach(o=>o.visible=false);
 549      for(let j=-1;j<=1;j+=2) for(let f=0;f<3;f++) k.cyl(.2,.2,4.3,flat(f%2?0x8a1f3d:0x7a1934),wx-side*.05,2.2,z+j*(1.6+f*.36),8);
 550      k.curio(glass,0xffe6ee);
 551      R.mirrors.push({z,side,wx,stand:{x:-side*1.0,z},yaw:-side*Math.PI/2,silA,silB,orbA,orbB,gA,gB,beam,done});
 552    });
 553    [-4,-13,-22].forEach(z=>{ const pts=[]; for(let i=0;i<12;i++){ const a=i/12*TAU; pts.push([Math.cos(a)*.6,4.55+(i%2)*.16,z+Math.sin(a)*.6]); } k.dots(pts,0xffe2b8,.3,1); k.glow(0,4.6,z,0xffd0a0,3.4,.6); k.cyl(.012,.012,.8,lam(0x3a2024),0,5,z,5); k.light(0xffd0a0,.75,15,0,4.3,z); });
 554    k.box(2.4,3.6,.14,gold,0,1.8,-31.8); k.box(2,3.2,.1,flat(0x8a2a4a),0,1.7,-31.72);
 555    R.stations=R.mirrors.map(m=>({x:m.stand.x,z:m.z}));
 556    R.exit={x:0,z:-30,yaw:0};
 557    setPetals(0xffe6ee,170,.08,.07,true);
 558    return R;
 559  }
 560  
 561  /* V · Ten Years From Now */
 562  function roomDawn(){
 563    const R=newRoom(), k=kit(R);
 564    R.bounds={x0:-7.1,x1:7.1,z0:-27.1,z1:3.4}; R.spawn={x:0,z:2.4,yaw:0};
 565    setSky([[0,'#6a47a0'],[.25,'#e87a98'],[.42,'#ffb58c'],[.495,'#ffedc0'],[.5,'#ffd9a2'],[.51,'#ee9fa6'],[1,'#b8688a']],0xf3aaa4,.0055);
 566    R.g.add(new THREE.HemisphereLight(0xfff0e4,0xb8708a,.78));
 567    const sun=new THREE.DirectionalLight(0xffd8a8,.55); sun.position.set(0,3,-10); R.g.add(sun);
 568    k.floor(900,900,lit(0xe0899a),0,-250,-6.5);
 569    const path=k.floor(16,330,addv(0xfff2cc,.22),0,-200,-6.45);
 570    k.glow(0,13,-300,0xffb07a,230,.32,false); const disc=k.glow(0,13,-300,0xfff6d0,64,.9,false);
 571    [[-120,48,-280,90],[90,60,-290,110],[-40,80,-300,70],[150,36,-260,80]].forEach(c=>{ const s=k.glow(c[0],c[1],c[2],0xffd0c0,c[3],.16,false); s.scale.set(c[3]*2.2,c[3]*.5,1); });
 572    const tiles=cTex(128,128,g=>{ g.fillStyle='#eec4bb'; g.fillRect(0,0,128,128); g.fillStyle='#e0a8a6'; g.fillRect(0,0,64,64); g.fillRect(64,64,64,64); g.strokeStyle='rgba(160,90,100,.35)'; g.lineWidth=2; [[0,0],[64,64],[64,0],[0,64]].forEach(p=>g.strokeRect(p[0],p[1],64,64)); });
 573    tiles.wrapS=tiles.wrapT=THREE.RepeatWrapping; tiles.repeat.set(8,16);
 574    k.floor(16,32,lam(0xffffff,{map:tiles}),0,-12);
 575    k.box(16,.5,32,lam(0xe8c3ba),0,-.27,-12);
 576    const stoneM=lam(0xfbeee6), post=(x,z)=>k.cyl(.07,.1,.9,stoneM,x,.45,z,7);
 577    for(let z=3.6;z>=-27.6;z-=1.3){ post(-7.7,z); post(7.7,z); }
 578    for(let x=-7.7;x<=7.7;x+=1.3) if(Math.abs(x)>1.5) post(x,-27.8);
 579    k.box(.22,.1,31.6,stoneM,-7.7,.95,-12); k.box(.22,.1,31.6,stoneM,7.7,.95,-12); k.box(6.1,.1,.22,stoneM,-4.75,.95,-27.8); k.box(6.1,.1,.22,stoneM,4.75,.95,-27.8);
 580    const wd=flat(0xf3ddd2); [[-3.2,-9],[3.2,-9],[-3.2,-15],[3.2,-15]].forEach(p=>{ k.box(.16,3,.16,wd,p[0],1.5,p[1]); k.solid(p[0],p[1],.3); });   // a pergola heavy with wisteria
 581    for(let i=0;i<7;i++) k.box(7,.1,.14,wd,0,3.05,-9-i); k.box(.14,.14,6.4,wd,-3.2,2.95,-12); k.box(.14,.14,6.4,wd,3.2,2.95,-12);
 582    const sr=seeded(3), wis=[], wis2=[]; for(let i=0;i<70;i++){ const x=-3.3+sr()*6.6, z=-9-sr()*6, n=3+Math.floor(sr()*6); for(let j=0;j<n;j++) (i%2?wis:wis2).push([x+(sr()-.5)*.1,2.95-j*.13,z+(sr()-.5)*.1]); }
 583    k.dots(wis,0xf0a6e0,.2,.95); k.dots(wis2,0xc9a4ff,.2,.95);
 584    const bw=flat(0xb8707e);                                        // a bench facing the water, a table set for two
 585    const bn=k.box(2,.08,.55,bw,-5.6,.5,-5.5); k.box(2,.6,.08,bw,-5.6,.85,-5.2); k.box(.08,.5,.5,bw,-6.5,.25,-5.5); k.box(.08,.5,.5,bw,-4.7,.25,-5.5); k.solid(-5.6,-5.5,1.2); k.curio(bn,0xffd0dc);
 586    k.cyl(.55,.55,.05,stoneM,5,.78,-19,16); k.cyl(.05,.2,.78,stoneM,5,.39,-19,8); k.solid(5,-19,1);
 587    [[4.75,-18.9],[5.25,-19.1]].forEach((p,i)=>{ const c=k.cyl(.07,.055,.1,lam(i?0xf7c9d2:0xfff4ea),p[0],.86,p[1],10); k.curio(c,0xffffff); });
 588    [[4.1,-19],[5.9,-19]].forEach(p=>{ k.box(.5,.06,.5,bw,p[0],.5,p[1]); k.box(.06,.6,.5,bw,p[0]+(p[0]<5?-.24:.24),.82,p[1]); });
 589    const pk=[0xff8fb0,0xffc7d8,0xff6f91,0xffd6a8];                // roses along the edge
 590    [[-6.6,-1],[6.6,-3.5],[-6.6,-12],[6.6,-10],[-6.6,-22],[6.6,-24.5]].forEach((p,i)=>{ k.box(1,.6,1,lam(0xd9a6a0),p[0],.3,p[1]); for(let j=0;j<6;j++){ const o=k.ico(.26+sr()*.12,flat(pk[(i+j)%4]),p[0]+(sr()-.5)*.7,.75+sr()*.4,p[1]+(sr()-.5)*.7); if(!j) k.curio(o,0xff9db8); } k.solid(p[0],p[1],.8); });
 591    for(let i=0;i<5;i++) k.box(2.6,.12,.7,lit(0xfff0d0),0,-.1-i*.3,-28.4-i*.75);   // steps of light toward the sun
 592    R.ticks.push(t=>{ path.material.opacity=.2+Math.sin(t*.8)*.05; disc.material.opacity=.84+Math.sin(t*.5)*.06; });
 593    R.stations=[{x:-2,z:-3},{x:2.4,z:-7.2},{x:-2.2,z:-11.8},{x:2.2,z:-16.4},{x:-2,z:-20.8},{x:.8,z:-24.4}];
 594    R.exit={x:0,z:-27.3,yaw:0};
 595    setPetals(0xffd0dc,320,.16,.35);
 596    return R;
 597  }
 598  
 599  /* VI · The Doorstep */
 600  function roomDoorstep(){
 601    const R=newRoom(), k=kit(R);
 602    R.bounds={x0:-4.4,x1:4.4,z0:-29.9,z1:3.4}; R.spawn={x:0,z:2.4,yaw:0};
 603    setSky([[0,'#120a2a'],[.35,'#3e1c50'],[.5,'#9a4068'],[.52,'#2c1434'],[1,'#1a0a20']],0x2e1436,.02);
 604    R.g.add(new THREE.HemisphereLight(0xd0b0f0,0x2c1230,.75));
 605    const moonL=new THREE.DirectionalLight(0xc8b8ff,.35); moonL.position.set(4,8,3); R.g.add(moonL);
 606    k.stars(600,250,0xfff0f6,2.3); k.glow(70,90,-200,0xfff4e6,40,.95,false);
 607    const cob=cTex(128,128,g=>{ g.fillStyle='#3a2040'; g.fillRect(0,0,128,128); const s=seeded(9); for(let y=0;y<8;y++) for(let x=0;x<8;x++){ g.fillStyle=['#55335a','#4b2c52','#603c62'][Math.floor(s()*3)]; rr(g,x*16+1+(y%2)*8-4,y*16+1,14,14,5); g.fill(); } });
 608    cob.wrapS=cob.wrapT=THREE.RepeatWrapping; cob.repeat.set(14,20);
 609    k.floor(44,60,lam(0xffffff,{map:cob}),0,-14);
 610    const sr=seeded(21), hc=[0x4a2448,0x3c1e40,0x55284e,0x45234a];
 611    for(let i=0;i<7;i++) [-1,1].forEach(side=>{
 612      const h=5+sr()*3.5, z=2-i*4.7, x=side*7.4;
 613      k.box(5,h,4.4,flat(hc[Math.floor(sr()*4)]),x,h/2,z); k.box(5.3,.3,4.7,flat(0x2c1430),x,h+.15,z);
 614      [[1.7,-1.1],[1.7,1.1],[3.9,0]].forEach(w=>{ if(w[0]+.7>h) return; const on=sr()>.35;
 615        const pane=k.wall(.9,1.2,lit(on?0xffc878:0x241028),x-side*2.52,w[0],z+w[1],-side*Math.PI/2);
 616        if(on){ k.glow(x-side*2.6,w[0],z+w[1],0xffb060,2.4,.45); k.curio(pane,0xffd08a); } });
 617    });
 618    for(let z=0;z>-28;z-=4) k.dots(catenary(-4.9,4.9,4.5,z,14,.8),0xffd9a8,.34,1);
 619    for(let i=0;i<8;i++) [-1,1].forEach(side=>{ const z=1-i*3.7, x=side*3.9; const l=k.box(.22,.32,.22,lit(0xffd9a0),x,.2,z); k.glow(x,.3,z,0xffb060,1.5,.75); k.curio(l,0xffd08a); });
 620    k.box(13,9.5,3,flat(0x4f254c),0,4.75,-33.2); k.box(13.6,.4,3.4,flat(0x2c1430),0,9.7,-33.2);   // the house at the end, and its one door
 621    [[-4,2.2],[4,2.2],[-4,5.6],[0,5.9],[4,5.6]].forEach(w=>{ k.wall(1.3,1.7,lit(0xffc878),w[0],w[1],-31.68,0); k.glow(w[0],w[1],-31.5,0xffb060,3.2,.45); });
 622    for(let i=0;i<3;i++) k.box(3.6-i*.4,.2,.6,lam(0xd9b8c0),0,.1+i*.2,-30.3-i*.5);
 623    const gd=flat(0xd9a860,{shininess:50});
 624    k.box(.18,3.1,.2,gd,-.95,2.15,-31.66); k.box(.18,3.1,.2,gd,.95,2.15,-31.66); k.box(2.08,.18,.2,gd,0,3.7,-31.66);
 625    k.box(1.7,3,.1,flat(0x9a2f55),0,2.1,-31.66); k.sph(.07,lit(0xffe0a8),.6,2,-31.56,8);
 626    k.box(1.7,.05,.04,lit(0xfff0c8),0,.62,-31.58); k.wall(1.5,.5,lit(0xffe0a8),0,4.15,-31.66,0); k.glow(0,4.15,-31.4,0xffd08a,4,.7);
 627    [[-1.8,-30.2],[1.8,-30.2]].forEach(p=>{ k.cyl(.3,.22,.5,lam(0xb8707e),p[0],.25,p[1],10); for(let j=0;j<5;j++) k.ico(.22,flat([0xff6f91,0xff9db8,0xffc7d8][j%3]),p[0]+(sr()-.5)*.4,.7+sr()*.35,p[1]+(sr()-.5)*.4); k.solid(p[0],p[1],.5); });
 628    R.stations=[{x:1.4,z:-2.8},{x:-1.4,z:-6.9},{x:1.4,z:-11},{x:-1.4,z:-15.1},{x:1.4,z:-19.2},{x:-1.4,z:-23.3},{x:.7,z:-26.9}];
 629    R.exit={x:0,z:-29.6,yaw:0};
 630    setPetals(0xff9db8,280,.16,.4);
 631    return R;
 632  }
 633  
 634  /* the last place: three doors under the stars, one of them lit for you */
 635  function roomVerdict(r,vetoed){
 636    const R=newRoom(), k=kit(R);
 637    R.bounds={x0:-12.5,x1:12.5,z0:-12.5,z1:12.5}; R.round=12.6; R.spawn={x:0,z:8.5,yaw:0};
 638    setSky([[0,'#0a0618'],[.4,'#3e1450'],[.5,'#b8507e'],[.56,'#2c1034'],[1,'#12061a']],0x2c1034,.011);
 639    R.g.add(new THREE.HemisphereLight(0xe8c8ff,0x30102c,.9));
 640    const dl=new THREE.DirectionalLight(0xffd0e0,.4); dl.position.set(0,6,6); R.g.add(dl);
 641    k.stars(900,250,0xfff2f8,2.3);
 642    [[-90,60,-200,0xff5f86,150],[110,80,-180,0x9d86e8,170],[0,120,-220,0xffd08a,120]].forEach(n=>k.glow(n[0],n[1],n[2],n[3],n[4],.3,false));
 643    k.cyl(14,13.4,.5,flat(0x4f1f44),0,-.25,0,56);
 644    [[4,4.15],[8,8.12],[12.6,12.9]].forEach(a=>{ const m=k.m(new THREE.RingGeometry(a[0],a[1],72),lit(0xd9a860,{side:THREE.DoubleSide}),0,.012,0); m.rotation.x=-Math.PI/2; });
 645    const fh=k.m(HEART_GEO,flat(0xd9a860,{shininess:70}),0,.05,0); fh.rotation.x=-Math.PI/2; fh.scale.set(2.6,2.6,.3);
 646    const top=r.rank[0]; R.doors={};
 647    ['love','bridge','arranged'].forEach((key,i)=>{
 648      const a=(i-1)*.66, x=Math.sin(a)*10.4, z=-Math.cos(a)*10.4, col=DOOR_HEX[key], win=key===top;
 649      const g=new THREE.Group(); g.position.set(x,0,z); g.rotation.y=-a; R.g.add(g);
 650      const add=(geo,mat,px,py,pz)=>{ const o=new THREE.Mesh(geo,mat); o.position.set(px,py,pz); g.add(o); return o; };
 651      const fm=flat(0xf7e6dc);
 652      add(new THREE.BoxGeometry(.3,4.2,.4),fm,-1.3,2.1,0); add(new THREE.BoxGeometry(.3,4.2,.4),fm,1.3,2.1,0); add(new THREE.BoxGeometry(2.9,.3,.4),fm,0,4.2,0);
 653      add(new THREE.TorusGeometry(1.3,.12,6,18,Math.PI),flat(col),0,4.3,0);
 654      add(new THREE.PlaneGeometry(2.3,4),new THREE.MeshBasicMaterial({color:win?0xfff2d8:0x1c0a22}),0,2,-.06);
 655      const piv=new THREE.Group(); piv.position.set(-1.15,0,.08); g.add(piv);
 656      const pan=new THREE.Mesh(new THREE.BoxGeometry(2.3,4,.12),flat(col,{shininess:40})); pan.position.set(1.15,2,0); piv.add(pan);
 657      const hm=new THREE.Mesh(HEART_GEO,lit(0xfff0d8)); hm.position.set(1.15,2.6,.1); hm.scale.setScalar(.45); piv.add(hm);
 658      const gs=glowSprite(col,win?13:5,win?.85:.35,false); gs.position.set(0,2.4,.6); g.add(gs);
 659      const lb=labelSprite(DOOR[key].n+'  '+Math.round(r.pct[key])+'%',DOOR_CSS[key],1.05); lb.position.set(0,5.9,0); g.add(lb);
 660      if(win && vetoed){ const l2=labelSprite('held for now · not yet','#fff4ec',.6); l2.position.set(0,5.05,.3); g.add(l2); }
 661      k.curio(pan,col); k.solid(x,z,1.5);
 662      R.doors[key]={x,z,piv,gs,a};
 663      if(win) R.win={x,z,a,piv};
 664    });
 665    R.ticks.push(t=>{ Object.keys(R.doors).forEach((kk,i)=>{ const d=R.doors[kk]; const b=kk===top?13:5; const s=b*(1+Math.sin(t*1.6+i)*.06); d.gs.scale.set(s,s,1); }); fh.rotation.z=t*.1; });
 666    setPetals(0xffc0d4,440,.17,.3);
 667    return R;
 668  }
 669  
 670  const ROOMS=[roomHouse,roomDark,roomFork,roomMirror,roomDawn,roomDoorstep];
 671  const WHISPER=[
 672    ['Every house has a weather.','Someone set the good plates out.','The photographs remember an earlier you.','You learned this staircase in the dark.','A door can be closed very quietly.'],
 673    ['A phone that has not lit up.','Quiet is not always an answer.','The candles do not need you to be sure.','Somewhere a message is still being typed.','An empty chair keeps its shape.'],
 674    ['One door you open. One is opened for you.','Blossom does not choose its branch.','Both paths are lit. Neither is short.','Lanterns for whoever walks late.'],
 675    ['Two of you, one glass.','The mirror only measures the distance.','Look again. Who is standing there?'],
 676    ['Ten years is long enough for a story to settle.','Two cups. Two chairs. One morning.','The sun does not hurry, and neither should you.','Roses need a wall to lean on.'],
 677    ['Every window is somebody’s evening.','The door is nearer than it looks.','Knock when you are ready, not before.'],
 678    ['Three doors. One is lit for you.','A door is a question you can walk through.','Whatever you choose, someone walks beside you.']
 679  ];
 680  
 681  /* ── 7. THE WALK ─────────────────────────────────────────────────
 682     Screens, chapters, questions, the mirror, the doors, the reading. */
 683  let ci=-1, si=0, queue=[], curQ=null, answering=false, atDoors=false, RES=null;
 684  let listMode=false, goAction=null;
 685  try{ const v=localStorage.getItem('bridge3d_list'); listMode = v===null ? (IS_TOUCH && innerWidth<640) : v==='on'; }catch(e){}
 686  const capEl=el('cap'), mirEl=el('mir'), hintEl=el('hint'), goBtn=el('goBtn'), hud=el('hud'), joyEl=el('joy');
 687  const gl=el('gl');
 688  
 689  let hintTimer=0;
 690  function setHint(text,ms){
 691    clearTimeout(hintTimer);
 692    if(!text){ hintEl.classList.remove('on'); return; }
 693    hintEl.innerHTML=text; hintEl.classList.add('on');
 694    if(ms) hintTimer=setTimeout(()=>hintEl.classList.remove('on'),ms);
 695  }
 696  function fadeThrough(fn){
 697    const f=el('fade'); f.classList.add('on');
 698    setTimeout(()=>{ fn(); setTimeout(()=>f.classList.remove('on'),140); }, CALM?220:800);
 699  }
 700  function showStage(html,solid){ stage.innerHTML=html; stage.classList.add('on'); stage.classList.toggle('solid',!!solid); stage.scrollTop=0; }
 701  function hideStage(){ stage.classList.remove('on'); stage.innerHTML=''; }
 702  function showGo(label,fn){ goBtn.textContent=label; goAction=fn; goBtn.classList.add('on'); }
 703  function hideGo(){ goBtn.classList.remove('on'); goAction=null; }
 704  function turnTo(yaw,pitch,d){ const y0=P.yaw, p0=P.pitch, dy=angDiff(yaw,y0); tween(d||.6,k=>{ P.yaw=y0+dy*k; P.pitch=mix(p0,pitch,k); }); }
 705  const dist=(o)=>Math.hypot(o.x-P.x,o.z-P.z);
 706  const KEYS_HTML = IS_TOUCH
 707    ? `<b>Circle, bottom left</b><span>walk and turn</span><b>Drag the screen</b><span>look around</span>
 708       <b>Tap a heart</b><span>glide to it</span><b>Tap the floor</b><span>walk to that spot</span>
 709       <b>Tap a card</b><span>choose that answer</span><b>Tap a glowing object</b><span>it answers back</span>
 710       <b>≡ at the top</b><span>show the answers as a plain list</span>`
 711    : `<b>W A S D · arrows</b><span>walk and turn</span><b>Drag the mouse</b><span>look around</span>
 712       <b>Space or Enter</b><span>glide to the glowing heart</span><b>Click the floor</b><span>walk to that spot</span>
 713       <b>Click a card · 1 2 3 4</b><span>choose an answer</span><b>Click a glowing object</b><span>it answers back</span>
 714       <b>≡ at the top</b><span>show the answers as a plain list</span>`;
 715  
 716  function loadRoom(builder){
 717    disposeRoom(); hideBeacon(true); hidePortal(); clearCards();
 718    room=builder(); scene.add(room.g);
 719    P.x=room.spawn.x; P.z=room.spawn.z; P.yaw=room.spawn.yaw; P.pitch=0; focus=null; glide=null;
 720    wisps.forEach(w=>w.p.set(P.x,2,P.z-3));
 721  }
 722  
 723  /* ── the first two pages ─────────────────────────────────────── */
 724  function scrIntro(){
 725    mode='menu'; hud.classList.remove('on');
 726    showStage(`<div class="wrap">
 727      ${modeSwitchHTML()}
 728      <div class="kicker">Impulse · in three dimensions</div>
 729      <h1>The<br><span>Bridge</span></h1>
 730      <p class="slogan">If you have lost your path in love, Impulse shows you the direction — not the path.</p>
 731      <div class="rule"></div>
 732      <p class="lead">Six rooms, one for each chapter. In every room a glowing heart is waiting with a question.</p>
 733      <p class="muted" style="margin-top:14px">Walk to it, read what it asks, and choose the card that is most true for you. Thirty-six questions, about fifteen minutes. There are no right answers. This is a tool for reflection: it shows you a pattern in your own answers, and it cannot predict how any marriage will turn out.</p>
 734      <div class="card"><div class="tag">How to move</div><div class="keys">${KEYS_HTML}</div></div>
 735      <div class="acts"><button class="btn" id="b1" type="button">Step inside</button></div>
 736    </div>`);
 737    el('b1').onclick=()=>{ tone(523.25,0,1,.05); scrThreshold(); };
 738  }
 739  function scrThreshold(){
 740    S.name=''; S.gender=''; S.age=''; S.familyVolume=50; S.hist={rel:'',len:'',love:''};
 741    showStage(`<div class="wrap">
 742      <div class="kicker">Chapter Zero — The Threshold</div>
 743      <h2 class="big">Before anything else.</h2>
 744      <div class="rule"></div>
 745      <div class="field"><label for="nm">What should this reading call you</label>
 746        <input type="text" id="nm" placeholder="a name, or anything" autocomplete="off" maxlength="60"></div>
 747      <div class="field"><span class="flabel" id="lbl-gd">You are</span>
 748        <div class="chips" id="gd" role="group" aria-labelledby="lbl-gd">${['A man','A woman','Neither / other'].map(g=>`<div class="chip" data-v="${g}" role="button" tabindex="0" aria-pressed="false">${g}</div>`).join('')}</div>
 749        <p class="tnote" style="margin-top:10px">Nothing in this engine is scored by gender. This only decides whose expectation you are reading against in Chapter IV.</p></div>
 750      <div class="field"><span class="flabel" id="lbl-ag">Roughly</span>
 751        <div class="chips" id="ag" role="group" aria-labelledby="lbl-ag">${['Under 22','22–26','27–31','32–37','38+'].map(g=>`<div class="chip" data-v="${g}" role="button" tabindex="0" aria-pressed="false">${g}</div>`).join('')}</div></div>
 752      <div class="field"><label for="fv">How loudly does your family's opinion live in your head</label>
 753        <input type="range" id="fv" min="0" max="100" value="50" aria-label="How loudly does your family's opinion live in your head, from a distant radio to a voice in the room">
 754        <div class="ends"><span>a distant radio</span><span>a voice in the room</span></div></div>
 755      ${histHTML(true)}
 756      <p class="tnote">A note before you begin: this reading — including whatever you type above — is saved to this browser, and, if cloud sync is enabled, to a shared archive only the admin can read. Nobody, including you, can edit or delete it afterwards. If you'd rather not be remembered, answer as anything but yourself.</p>
 757      <div class="acts"><button class="btn" id="goB" type="button" disabled>Begin the walk</button><button class="btn ghost" id="backB" type="button">Back</button></div>
 758    </div>`);
 759    const check=()=>{ el('goB').disabled = !(S.name && S.gender && S.age); };
 760    el('nm').oninput=e=>{ S.name=e.target.value.trim(); check(); };
 761    ['gd','ag'].forEach(id=>{
 762      el(id).querySelectorAll('.chip').forEach(c=>{
 763        const select=()=>{
 764          el(id).querySelectorAll('.chip').forEach(x=>{ x.classList.remove('sel'); x.setAttribute('aria-pressed','false'); });
 765          c.classList.add('sel'); c.setAttribute('aria-pressed','true');
 766          if(id==='gd') S.gender=c.dataset.v; else S.age=c.dataset.v;
 767          tone(659.25,0,.5,.025,'triangle'); check();
 768        };
 769        c.onclick=select;
 770        c.onkeydown=e=>{ if(e.key==='Enter'||e.key===' '){ e.preventDefault(); select(); } };
 771      });
 772    });
 773    el('fv').oninput=e=>{ S.familyVolume=+e.target.value; };
 774    histWire(()=>tone(659.25,0,.5,.025,'triangle'));
 775    el('backB').onclick=scrIntro;
 776    el('goB').onclick=startWalk;
 777    el('nm').focus();
 778  }
 779  function startWalk(){
 780    S.T.KIN = clamp(S.T.KIN + (S.familyVolume-50)*0.20);   // same as index.html startPlay()
 781    STARTED=true; rail3d(); sfxDoor(); mode='busy';
 782    fadeThrough(()=>{ hideStage(); goChapter(0); });
 783  }
 784  
 785  /* ── chapters ────────────────────────────────────────────────── */
 786  function goChapter(n,from){
 787    ci=n; si=from||0; atDoors=false;
 788    loadRoom(ROOMS[n]);
 789    queue = n===3 ? MIRROR : Q.filter(q=>q.ch===n);
 790    while(room.stations.length<queue.length){                       // safety: one heart per question, always
 791      const lst=room.stations[room.stations.length-1]||room.spawn;
 792      room.stations.push({x:-lst.x*.5,z:mix(lst.z,room.exit.z,.5)});
 793    }
 794    if(si>0){                                 // resuming after a switch: stand by the last heart answered
 795      const p=room.stations[si-1]; P.x=p.x; P.z=p.z+1.4; collide();
 796      for(let j=0;j<si;j++) bloom(room.stations[j].x,room.stations[j].z,[0xff6f91,0xffd08a,0xc9a4ff,0xff9db8][j%4]);
 797    }
 798    const c=CHAPTERS[n];
 799    el('chapmark').textContent='Chapter '+c.n+' · '+c.t;
 800    hud.classList.add('on'); mode='card'; hideGo();
 801    showStage(`<div class="wrap" style="padding-top:14vh">
 802      <div class="chnum">${c.n}</div><div class="kicker">Chapter ${c.n}</div>
 803      <h2 class="big">${c.t}</h2><div class="rule"></div><p class="lead">${c.b}</p>
 804      <p class="muted" style="margin-top:16px">${n===3
 805        ?'Six mirrors line this hall. At each one you answer twice: once for what you want, and once for what is expected of '+expectedOf()+'.'
 806        :(queue.length-si)+(si?' hearts are still waiting in this room.':' hearts are waiting in this room.')}</p>
 807      <div class="acts"><button class="btn" id="enterB" type="button">Enter the room</button></div></div>`);
 808    el('enterB').onclick=()=>{
 809      hideStage(); mode='walk'; nextStation();
 810      setHint(IS_TOUCH?'Walk with the circle, or tap the heart to glide to it.':'Walk to the glowing heart — or press <b>Space</b> to glide there.',6500);
 811    };
 812    el('enterB').focus();
 813  }
 814  function nextStation(){
 815    if(si<queue.length){
 816      const s=room.stations[si]; placeBeacon(s.x,s.z);
 817      showGo('Go to the heart ➜',goTarget);
 818    }else{
 819      if(ci===5&&!RES) finalizeReading();          // the last item is answered: the reading is complete and saved now
 820      placePortal(room.exit.x,room.exit.z,room.exit.yaw); sfxDoor();
 821      showGo(ci<5?'Next room ➜':'To the doors ➜',goTarget);
 822      setHint(ci<5?'The way on is open. Walk into the light.':'Your reading is saved, and a PDF copy is in your downloads. Walk into the light to open your door.',6000);
 823    }
 824  }
 825  function goTarget(){
 826    if(mode!=='walk') return;
 827    if(beacon.on) glideTo(beacon.x,beacon.z,Math.max(.4,room.trig-.6));
 828    else if(portal.on) glideTo(portal.x,portal.z,.3);
 829  }
 830  function openStation(){
 831    glide=null; hideBeacon(); hideGo(); setHint(''); sfxOpen();
 832    if(atDoors) return openDoor();
 833    if(ci===3) return openMirror();
 834    mode='ask'; curQ=queue[si]; answering=false;
 835    const s=room.stations[si];
 836    presentQuestion(Math.atan2(-(s.x-P.x),-(s.z-P.z)),true);
 837  }
 838  function presentQuestion(yaw,animate){
 839    const q=curQ, s=room.stations[si];
 840    el('capK').textContent='Chapter '+CHAPTERS[ci].n+' · '+(si+1)+' of '+queue.length;
 841    el('capS').innerHTML=q.s||''; el('capT').innerHTML=q.t;
 842    const L=el('capList');
 843    if(listMode){
 844      L.innerHTML=q.o.map((o,i)=>`<button class="opt" type="button" data-i="${i}"><b>${i+1}</b><span>${o.t}</span></button>`).join('');
 845      L.classList.add('on'); L.querySelectorAll('.opt').forEach(b=>b.onclick=()=>answer(+b.dataset.i));
 846      el('capHow').textContent='';
 847      clearCards(); capEl.classList.add('on');
 848      turnTo(yaw,-.12,.6);
 849      setTimeout(()=>{ const f=L.querySelector('.opt'); if(f) f.focus({preventScroll:true}); },80);
 850    }else{
 851      L.innerHTML=''; L.classList.remove('on');
 852      el('capHow').textContent=IS_TOUCH?'Tap the card that is most true.':'Click the card that is most true, or press 1, 2, 3 or 4.';
 853      capEl.classList.add('on');
 854      const topFrac=(capEl.getBoundingClientRect().height+66)/innerHeight;
 855      const fit=spawnCards(q.o,topFrac,yaw,s,animate);
 856      turnTo(yaw,fit.pitch,animate?.6:.01);
 857    }
 858  }
 859  function answer(i){
 860    if(mode!=='ask'||answering||!curQ||i<0||i>=curQ.o.length) return;
 861    answering=true;
 862    const q=curQ, o=q.o[i], s=room.stations[si];
 863    /* identical to pick() in index.html, so a 3D reading and a classic one are scored the same way */
 864    apply(o.w);
 865    if(q.acc) S.acc[q.acc]=o.v;
 866    S.answers.push({q:q.t, a:o.t});
 867    answered++; progress();
 868  
 869    sfxPick(i);
 870    el('capList').querySelectorAll('.opt').forEach((b,j)=>{ b.disabled=true; if(j===i) b.classList.add('sel'); });
 871    const c=cards[i];
 872    if(c){
 873      const wp=new THREE.Vector3(); c.m.getWorldPosition(wp); burst(wp.x,wp.y,wp.z,0xff8fab,44);
 874      cards.forEach((cc,j)=>{ cc.live=false; const y0=cc.m.position.y;
 875        tween(j===i?.85:.45,k=>{ if(j===i){ cc.m.position.y=y0+k*.5; cc.m.scale.setScalar(1.07+k*.12); cc.gl.material.opacity=(1-k)*.8; } else cc.m.scale.setScalar(Math.max(.01,1-k)); cc.m.material.opacity=1-k; }); });
 876    }else burst(s.x,1.6,s.z,0xff8fab,44);
 877    bloom(s.x,s.z,[0xff6f91,0xffd08a,0xc9a4ff,0xff9db8][i%4]);
 878    setTimeout(()=>{
 879      capEl.classList.remove('on'); clearCards(); curQ=null; answering=false; si++;
 880      mode='walk'; turnTo(P.yaw,0,.5); nextStation();
 881    }, CALM?300:950);
 882  }
 883  
 884  /* ── the mirror ──────────────────────────────────────────────── */
 885  const mirZ=(m,v,span)=>m.z+(v/100-.5)*span*m.side;
 886  function openMirror(){
 887    mode='mirror'; answering=false;
 888    const m=room.mirrors[si], q=MIRROR[si], x0=P.x, z0=P.z;
 889    tween(.8,k=>{ P.x=mix(x0,m.stand.x,k); P.z=mix(z0,m.stand.z,k); });
 890    turnTo(m.yaw,-.02,.8);
 891    focus={x:m.wx-m.side*.6,y:3.1,z:m.z};
 892    el('capK').textContent='Chapter IV · The Mirror · '+(si+1)+' of '+MIRROR.length;
 893    el('capS').innerHTML=q.s; el('capT').innerHTML=q.t;
 894    el('capList').innerHTML=''; el('capList').classList.remove('on'); el('capHow').textContent='';
 895    capEl.classList.add('on');
 896    mirEl.innerHTML=`
 897      <div class="mrow a"><div class="mlab"><span class="who">What I actually want</span><span class="val" id="va"></span></div>
 898        <input type="range" id="sa" min="0" max="100" value="50" aria-label="What I actually want, from ${q.L} to ${q.R}">
 899        <div class="ends"><span>${q.L}</span><span>${q.R}</span></div></div>
 900      <div class="mrow b"><div class="mlab"><span class="who">What's expected of ${expectedOf()}</span><span class="val" id="vb"></span></div>
 901        <input type="range" id="sb" min="0" max="100" value="50" aria-label="What's expected of ${expectedOf()}, from ${q.L} to ${q.R}">
 902        <div class="ends"><span>${q.L}</span><span>${q.R}</span></div></div>
 903      <p id="dtxt"></p>
 904      <div class="mfoot"><span class="tnote">Move both. The light between the two figures is the measurement: <b id="dval">0</b></span>
 905        <button class="btn" id="setB" type="button">Set</button></div>`;
 906    mirEl.classList.add('on');
 907    [m.silA,m.silB].forEach(sl=>tween(.8,k=>sl.material.opacity=k*.88));
 908    [m.orbA,m.orbB,m.gA,m.gB,m.beam].forEach(o=>o.visible=true);
 909    el('sa').oninput=updMirror; el('sb').oninput=updMirror; el('setB').onclick=mirrorSet;
 910    updMirror();
 911    setTimeout(()=>{ const a=el('sa'); if(a) a.focus({preventScroll:true}); },120);
 912  }
 913  function updMirror(){
 914    const m=room.mirrors[si]; if(!m||!el('sa')) return;
 915    const a=+el('sa').value, b=+el('sb').value, d=Math.abs(a-b);
 916    const za=mirZ(m,a,1.2), zb=mirZ(m,b,1.2);
 917    m.silA.position.z=za; m.silB.position.z=zb;
 918    m.orbA.position.z=m.gA.position.z=za; m.orbB.position.z=m.gB.position.z=zb;
 919    m.beam.position.z=(za+zb)/2; m.beam.scale.z=Math.max(.01,Math.abs(za-zb)); m.beam.material.opacity=d<6?.15:.9;
 920    el('va').textContent=word(a); el('vb').textContent=word(b); el('dval').textContent=d;
 921    el('dtxt').textContent = d<8 ? 'Aligned. You want what you were taught to want — that is low friction, and it is a strength.'
 922      : d<25 ? 'A small gap. Manageable, but it will show up in the small decisions.'
 923      : d<45 ? 'A real gap. You are carrying a script that is not yours.'
 924      : 'A wide gap. Every decision here will be a negotiation with a room that is not present.';
 925  }
 926  function mirrorSet(){
 927    if(mode!=='mirror'||answering) return; answering=true;
 928    const m=room.mirrors[si], q=MIRROR[si], a=+el('sa').value, b=+el('sb').value;
 929    /* identical to mirrorNext() in index.html */
 930    S.mirrors.push({t:q.t,a,b,d:Math.abs(a-b)});
 931    answered++; progress();
 932    if(S.mirrors.length===MIRROR.length){
 933      const avg=S.mirrors.reduce((s,x)=>s+x.d,0)/S.mirrors.length;
 934      S.T.PRS=clamp(avg*1.55);
 935      S.coh=clamp(S.coh-S.T.PRS*0.28);
 936      paintRail();
 937    }
 938    sfxPick(2); burst(m.wx-m.side*.4,2.4,m.z,0xffd08a,44);
 939    tween(.9,k=>{ m.silA.material.opacity=.88*(1-k); m.silB.material.opacity=.88*(1-k); m.done.material.opacity=k*.9; },
 940      ()=>[m.orbA,m.orbB,m.gA,m.gB,m.beam].forEach(o=>o.visible=false));
 941    bloom(m.side*2.7,m.z,[0xff6f91,0xc9a4ff][si%2]);
 942    setTimeout(()=>{ mirEl.classList.remove('on'); capEl.classList.remove('on'); answering=false; si++; mode='walk'; turnTo(0,0,.6); nextStation(); }, CALM?300:950);
 943  }
 944  
 945  /* ── between rooms ───────────────────────────────────────────── */
 946  function enterPortal(){
 947    if(mode!=='walk') return;
 948    mode='busy'; glide=null; hideGo(); setHint(''); sfxDoor();
 949    fadeThrough(()=>{ hidePortal(); if(ci<5) goChapter(ci+1); else enterDoors(); });
 950  }
 951  
 952  /* ── the doors ───────────────────────────────────────────────── */
 953  function finalizeReading(){
 954    const r=score(), top=r.rank[0], f=failure(top), C=convene(r);
 955    FINISHED=true;
 956    const archived=saveRecord(r,f,C);
 957    RES={r,top,f,C,archived,ask:theAsk(top)};
 958    setTimeout(()=>autoPDF(RES),400);   // the PDF copy downloads by itself, as soon as the reading is complete
 959  }
 960  function enterDoors(){
 961    if(!RES) finalizeReading();
 962    const {r,top,C}=RES;
 963    el('prog').firstElementChild.style.width='100%'; braid=1;
 964    ci=6; atDoors=true; queue=[]; si=0;
 965    loadRoom(()=>roomVerdict(r,C.vetoed));
 966    hideStage(); hud.classList.add('on');
 967    el('chapmark').textContent='The Doors';
 968    const w=room.win; room.stations=[{x:w.x*.74,z:w.z*.74}];
 969    mode='walk'; placeBeacon(room.stations[0].x,room.stations[0].z);
 970    showGo('Open my door ➜',goTarget);
 971    setHint('Your door is lit: <b>'+DOOR[top].n+'</b>. Walk to it to open your reading.',7000);
 972  }
 973  function openDoor(){
 974    mode='busy';
 975    const w=room.win;
 976    turnTo(Math.atan2(-(w.x-P.x),-(w.z-P.z)),.12,.7);
 977    const open=RES.C.vetoed?-.32:-1.35;
 978    tween(1.5,k=>{ w.piv.rotation.y=open*k; });
 979    sfxDoor(); burst(w.x,2.2,w.z,DOOR_HEX[RES.top],70);
 980    if(RES.C.vetoed) setHint('Not yet. Readiness holds this door for now — it is still yours.',3600);
 981    setTimeout(()=>fadeThrough(showReading),RES.C.vetoed?2700:1800);
 982  }
 983  
 984  /* ── the reading ─────────────────────────────────────────────── */
 985  function showReading(){
 986    mode='reading'; hud.classList.remove('on'); hideGo(); setHint('');
 987    const {r,top,f,C,archived,ask}=RES, T=S.T, second=r.rank[1];
 988    const drivers=THREADS.filter(t=>['AUT','KIN','AMB','REG','PRS'].includes(t.k))
 989      .map(t=>({...t,v:T[t.k],dev:Math.abs(T[t.k]-50)})).sort((a,b)=>b.dev-a.dev).slice(0,3);
 990    const e=S.acc.expected, mt=S.acc.importance, tension=e!==null&&mt!==null&&e<=1&&mt>=2;
 991    const agent=a=>`<div class="agent" style="border-left-color:${a.seated?a.c:'rgba(255,255,255,.22)'}">
 992        <div class="ahead" style="color:${a.c}">${a.name}<span>${a.veto?'holds the door shut':a.lean?'leans '+DOOR[a.lean].n:'abstains'} · ${a.seated?'seated':'consulted, not seated'} · relevance ${a.rel}</span></div>
 993        <p>${a.finding}</p><p class="tnote" style="margin-top:6px">Watching for: ${a.concern}</p></div>`;
 994    showStage(`<div class="wrap">
 995      <div class="kicker">The Reading · ${S.name.replace(/</g,'&lt;')}</div>
 996      <h2 class="big">Your door is<br><span>${DOOR[top].n}</span></h2>
 997      <p class="muted" style="margin-top:10px">${DOOR[top].s} · confidence: <em>${r.conf}</em></p>
 998      <div class="rule"></div>
 999      <p class="lead">${DOOR[top].line}</p>
1000  
1001      <div class="card"><div class="tag">The three doors</div>
1002        ${r.rank.map(k=>`<div class="door ${k===top?'win':''}"><div class="dhead"><span class="dname">${DOOR[k].n}</span><span>${Math.round(r.pct[k])}%</span></div>
1003          <div class="dbar"><i data-w="${r.pct[k]*1.9}" style="background:${DOOR_CSS[k]}"></i></div><div class="dsub">${DOOR[k].s}</div></div>`).join('')}</div>
1004      ${r.conf==='Split'?`<div class="card warn"><div class="tag">Split result</div><p>Your top two doors are within ${r.gap.toFixed(1)} points. That is not a measurement failure — it is the finding. You are genuinely two people on this question, and whichever door you take, the other one stays in the house with you.</p></div>`:''}
1005  
1006      <div class="card"><div class="tag">The eight threads</div>
1007        ${THREADS.map(t=>`<div class="trow"><span>${t.name}</span><span class="tbar"><i data-w="${T[t.k]}" style="background:${t.c}"></i></span><span class="tval">${Math.round(T[t.k])}</span></div>
1008          <div class="tnote" style="margin:2px 0 6px">${NOTE[t.k](T[t.k])}</div>`).join('')}</div>
1009  
1010      <div class="card"><div class="tag">Why</div>
1011        <p>Three threads decided this, in this order:</p>
1012        ${drivers.map(d=>`<p><em>${d.name} — ${Math.round(d.v)}.</em> ${NOTE[d.k](d.v)}</p>`).join('')}
1013        <p>Your runner-up is <em>${DOOR[second].n}</em>. Under stress, people do not stay at their strongest door. They drift to their second.</p></div>
1014  
1015      <div class="card"><div class="tag">The council · how the reading was decided</div>
1016        <p class="tnote">${C.routerNote}</p>
1017        ${C.reports.map(agent).join('')}
1018        <div class="tag" style="margin-top:16px">The synthesiser</div>
1019        ${C.councilTop?`<p class="tnote">Weighted vote of the seated agents: ${DOOR[C.councilTop].n} ${C.councilShare}% · arithmetic engine: ${DOOR[C.engineTop].n} · ${C.dissent?'they disagree':'they agree'}</p>`:''}
1020        <p>${C.note}</p></div>
1021  
1022      <div class="card warn"><div class="tag">Your failure mode</div><h3>${f.n}</h3>${f.p.map(p=>`<p>${p}</p>`).join('')}</div>
1023      <div class="card good"><div class="tag">Your ask — what to actually look for</div>${ask.map(a=>`<p>${a}</p>`).join('')}</div>
1024      <div class="card"><div class="tag">The invoice</div><p>Every door has a price. Yours:</p><p><em>${INVOICE[top]}</em></p></div>
1025  
1026      ${e!==null&&mt!==null?`<div class="card ${tension?'warn':''}"><div class="tag">Family acceptance — recorded, not scored</div>
1027        <p>You expect that your family <em>${ACC_EXPECT[e]}</em> a partner you chose yourself, and you said their acceptance <em>${ACC_MATTER[mt]}</em>.</p>
1028        ${tension?'<p>That is the pairing to talk through before any door: you expect little acceptance, and you need a lot of it.</p>':''}
1029        <p class="tnote">These two answers do not change your door. They are kept because some research suggests that whether a family accepts a chosen partner matters to how the marriage feels afterwards.</p></div>`:''}
1030  
1031      <div class="card ${T.RDY<45?'warn':'good'}"><div class="tag">Readiness — asked separately, on purpose</div>
1032        <p><em>${Math.round(T.RDY)} / 100.</em> ${NOTE.RDY(T.RDY)}</p>
1033        ${T.RDY<45?`<p>Readiness and path are different questions. You can be a textbook ${DOOR[top].n} temperament and still not be ready to marry anyone yet. It is not a flaw. It is a date on a calendar you have not reached.</p>`
1034        :`<p>Path tells you which door. Readiness tells you whether to walk through it this year. Yours says you can.</p>`}</div>
1035  
1036      ${mirrorCard()}
1037      ${S.external?`<div class="card warn"><div class="tag">One more thing</div><p>You said the choice would change if nobody were watching. Everything in this reading still holds — but read it knowing that the person who answered was not entirely alone in the room.</p></div>`:''}
1038  
1039      <div class="foot">This is not a prediction. It is a structured mirror: it told you what you already told it, arranged so you could see the shape.<br>
1040        <span class="archnote">${archNote()}</span><br>
1041        <span class="pdfnote">${PDF_NOTE||'Making a PDF copy of your reading\u2026'}</span><br>
1042        Impulse · The Bridge in 3D · ${new Date().getFullYear()}</div>
1043      <div class="acts">
1044        <button class="btn" id="againB" type="button">Walk among the doors</button>
1045        <button class="btn ghost" type="button" onclick="downloadReadingPDF()">Download the PDF again</button>
1046        <button class="btn ghost" type="button" onclick="location.reload()">Begin again</button>
1047      </div>
1048    </div>`, true);
1049    setTimeout(()=>stage.querySelectorAll('.dbar i,.tbar i').forEach(n=>n.style.width=Math.min(100,+n.dataset.w)+'%'),260);
1050    el('againB').onclick=()=>{ hideStage(); mode='walk'; hud.classList.add('on'); showGo('My reading ➜',showReading); setHint('Wander as long as you like. The reading is one tap away.',5000); };
1051  }
1052  
1053  /* ── 8. MOVING AND TOUCHING ──────────────────────────────────── */
1054  const keys={}, mouse={x:0,y:0,has:false}, ndc=new THREE.Vector2();
1055  const look={id:null,x:0,y:0,moved:0};
1056  const joy={on:false,x:0,y:0,id:null};
1057  let glide=null;
1058  function glideTo(x,z,stop){ glide={x,z,stop:stop===undefined?1.2:stop}; }
1059  
1060  function stepPlayer(dt){
1061    if(mode!=='walk') return;
1062    let f=0, s=0, turn=0;
1063    if(keys.w||keys.arrowup) f+=1;   if(keys.s||keys.arrowdown) f-=1;
1064    if(keys.a) s-=1;                  if(keys.d) s+=1;
1065    if(keys.arrowleft||keys.q) turn+=1; if(keys.arrowright||keys.e) turn-=1;
1066    if(joy.on){ f-=joy.y; turn-=joy.x*.9; }
1067    if(f||s||turn) glide=null;
1068    P.yaw+=turn*dt*1.9;
1069    let dx=0, dz=0;
1070    if(glide){
1071      const gx=glide.x-P.x, gz=glide.z-P.z, d=Math.hypot(gx,gz);
1072      if(d<=glide.stop+.02) glide=null;
1073      else{
1074        P.yaw+=angDiff(Math.atan2(-gx,-gz),P.yaw)*Math.min(1,dt*4);
1075        P.pitch+=(0-P.pitch)*Math.min(1,dt*3);
1076        const st=Math.min(d-glide.stop,3.8*dt); dx=gx/d*st; dz=gz/d*st;
1077      }
1078    }else if(f||s){
1079      const n=Math.max(1,Math.hypot(f,s)), sp=(keys.shift?5.2:3.2)*dt;
1080      f/=n; s/=n;
1081      const fx=-Math.sin(P.yaw), fz=-Math.cos(P.yaw), rx=Math.cos(P.yaw), rz=-Math.sin(P.yaw);
1082      dx=(fx*f+rx*s)*sp; dz=(fz*f+rz*s)*sp;
1083    }
1084    if(dx||dz){
1085      const ox=P.x, oz=P.z;
1086      P.x+=dx; P.z+=dz; collide();
1087      const moved=Math.hypot(P.x-ox,P.z-oz);
1088      P.bob+=moved*3.2;
1089      if(glide && moved<dt*.2) glide=null;           // stuck against something: stop gliding
1090    }
1091  }
1092  function collide(){
1093    const b=room.bounds;
1094    if(room.round){ const d=Math.hypot(P.x,P.z), m=room.round-.6; if(d>m){ P.x*=m/d; P.z*=m/d; } }
1095    else{ P.x=clamp(P.x,b.x0+.4,b.x1-.4); P.z=clamp(P.z,b.z0+.4,b.z1-.4); }
1096    for(const s of room.solids){ const dx=P.x-s.x, dz=P.z-s.z, d=Math.hypot(dx,dz), m=s.r+.3; if(d<m&&d>1e-4){ P.x=s.x+dx/d*m; P.z=s.z+dz/d*m; } }
1097  }
1098  function castFrom(cx,cy){ ndc.set(cx/innerWidth*2-1,-(cy/innerHeight)*2+1); raycaster.setFromCamera(ndc,camera); }
1099  function pickCurio(){
1100    if(!room||!room.curios.length) return null;
1101    const h=raycaster.intersectObjects(room.curios.map(c=>c.o),false);
1102    return h.length&&h[0].distance<12 ? room.curios.find(c=>c.o===h[0].object) : null;
1103  }
1104  function poke(c){
1105    const o=c.o; if(o.userData.poking) return; o.userData.poking=true;
1106    const s0=o.scale.clone();
1107    tween(.55,k=>{ const f=1+Math.sin(k*Math.PI)*.25; o.scale.set(s0.x*f,s0.y*f,s0.z*f); },()=>{ o.scale.copy(s0); o.userData.poking=false; });
1108    const wp=new THREE.Vector3(); o.getWorldPosition(wp); burst(wp.x,wp.y,wp.z,c.color,24); sfxTouch();
1109    const w=WHISPER[Math.min(ci<0?0:ci,WHISPER.length-1)]; setHint('<i>'+w[Math.floor(Math.random()*w.length)]+'</i>',3200);
1110  }
1111  function ripple(x,z){
1112    if(!room) return;
1113    const m=new THREE.Mesh(new THREE.RingGeometry(.25,.32,32),addv(0xffd08a,.9)); m.rotation.x=-Math.PI/2; m.position.set(x,.05,z); room.g.add(m);
1114    tween(.7,k=>{ m.scale.setScalar(1+k*2); m.material.opacity=.9*(1-k); },()=>{ if(room) room.g.remove(m); m.geometry.dispose(); m.material.dispose(); });
1115  }
1116  function clickAt(cx,cy){
1117    castFrom(cx,cy);
1118    if(mode==='ask'){
1119      const h=raycaster.intersectObjects(cards.map(c=>c.m));
1120      if(h.length) answer(cards.findIndex(c=>c.m===h[0].object));
1121      return;
1122    }
1123    if(mode!=='walk') return;
1124    const objs=[]; if(beacon.on) objs.push(beacon.hit); if(portal.on) objs.push(portal.hit);
1125    if(objs.length && raycaster.intersectObjects(objs).length){ goTarget(); return; }
1126    const cur=pickCurio(); if(cur){ poke(cur); return; }
1127    const h=raycaster.intersectObject(room.g,true).filter(x=>x.object.isMesh);
1128    if(h.length && h[0].point.y<.4 && h[0].distance<32){ glideTo(h[0].point.x,h[0].point.z,.1); ripple(h[0].point.x,h[0].point.z); }
1129  }
1130  function hoverCheck(){
1131    if(!mouse.has||!room) return;
1132    if(look.id!==null&&look.moved>8){ gl.classList.remove('point'); return; }
1133    castFrom(mouse.x,mouse.y);
1134    let pointer=false; hoverGlow.visible=false;
1135    if(mode==='ask'){
1136      const live=cards.filter(c=>c.live), h=raycaster.intersectObjects(live.map(c=>c.m));
1137      hoverCard=h.length?cards.findIndex(c=>c.m===h[0].object):-1; pointer=hoverCard>=0;
1138    }else if(mode==='walk'){
1139      const objs=[]; if(beacon.on) objs.push(beacon.hit); if(portal.on) objs.push(portal.hit);
1140      if(objs.length&&raycaster.intersectObjects(objs).length) pointer=true;
1141      else{ const c=pickCurio(); if(c){ pointer=true; c.o.getWorldPosition(hoverGlow.position); hoverGlow.material.color.setHex(c.color); hoverGlow.visible=true; } }
1142    }
1143    gl.classList.toggle('point',pointer);
1144  }
1145  
1146  function bindInput(){
1147    gl.addEventListener('pointerdown',e=>{
1148      if(look.id!==null) return;
1149      look.id=e.pointerId; look.x=e.clientX; look.y=e.clientY; look.moved=0;
1150      try{ gl.setPointerCapture(e.pointerId); }catch(_){}
1151      if(AC&&AC.state==='suspended') AC.resume();
1152    });
1153    gl.addEventListener('pointermove',e=>{
1154      if(e.pointerType==='mouse'){ mouse.x=e.clientX; mouse.y=e.clientY; mouse.has=true; }
1155      if(e.pointerId!==look.id) return;
1156      const dx=e.clientX-look.x, dy=e.clientY-look.y; look.x=e.clientX; look.y=e.clientY; look.moved+=Math.abs(dx)+Math.abs(dy);
1157      if((mode==='walk'||mode==='menu') && look.moved>6){ P.yaw-=dx*.0042; P.pitch=clamp(P.pitch-dy*.0036,-1.1,1.1); glide=null; }
1158    });
1159    const up=e=>{ if(e.pointerId!==look.id) return; look.id=null; if(e.type==='pointerup'&&look.moved<8) clickAt(e.clientX,e.clientY); };
1160    gl.addEventListener('pointerup',up); gl.addEventListener('pointercancel',up);
1161    gl.addEventListener('pointerleave',()=>{ mouse.has=false; gl.classList.remove('point'); if(hoverGlow) hoverGlow.visible=false; });
1162  
1163    const joyK=joyEl.querySelector('i');
1164    const moveJoy=e=>{ const r=joyEl.getBoundingClientRect(); let x=(e.clientX-(r.left+r.width/2))/(r.width/2), y=(e.clientY-(r.top+r.height/2))/(r.height/2); const n=Math.hypot(x,y); if(n>1){x/=n;y/=n;} joy.x=Math.abs(x)<.12?0:x; joy.y=Math.abs(y)<.12?0:y; joyK.style.transform=`translate(${x*34}px,${y*34}px)`; };
1165    joyEl.addEventListener('pointerdown',e=>{ joy.id=e.pointerId; try{ joyEl.setPointerCapture(e.pointerId); }catch(_){} joy.on=true; moveJoy(e); e.preventDefault(); });
1166    joyEl.addEventListener('pointermove',e=>{ if(e.pointerId===joy.id) moveJoy(e); });
1167    const endJoy=e=>{ if(e.pointerId!==joy.id) return; joy.on=false; joy.x=joy.y=0; joy.id=null; joyK.style.transform=''; };
1168    joyEl.addEventListener('pointerup',endJoy); joyEl.addEventListener('pointercancel',endJoy);
1169  
1170    addEventListener('keydown',e=>{
1171      if(PLAY_MODE!=='3d') return;
1172      const t=e.target, tag=(t.tagName||'').toLowerCase(), k=(e.key||'').toLowerCase();
1173      if(tag==='input'&&t.type==='text') return;
1174      if(el('help').classList.contains('on')){ if(k==='escape') closeHelp(); return; }
1175      if(mode==='ask'&&/^[1-4]$/.test(k)){ e.preventDefault(); answer(+k-1); return; }
1176      if(mode==='mirror'&&k==='enter'&&tag!=='button'){ e.preventDefault(); mirrorSet(); return; }
1177      if(mode==='walk'&&(k===' '||k==='enter')&&tag!=='button'&&tag!=='a'){ e.preventDefault(); if(goAction) goAction(); return; }
1178      if(tag==='input') return;                                    // sliders keep their arrow keys
1179      if(['w','a','s','d','q','e','arrowup','arrowdown','arrowleft','arrowright','shift'].includes(k)){ keys[k]=true; if(k.startsWith('arrow')) e.preventDefault(); }
1180    });
1181    addEventListener('keyup',e=>{ keys[(e.key||'').toLowerCase()]=false; });
1182    addEventListener('blur',()=>{ for(const k in keys) keys[k]=false; });
1183  
1184    goBtn.onclick=()=>{ if(goAction) goAction(); };
1185    el('sndBtn').setAttribute('aria-pressed',soundOn?'true':'false');
1186    el('sndBtn').onclick=()=>{ soundOn=!soundOn; el('sndBtn').setAttribute('aria-pressed',soundOn?'true':'false'); try{ localStorage.setItem('bridge3d_sound',soundOn?'on':'off'); }catch(_){} if(soundOn) sfxTouch(); };
1187    el('listBtn').setAttribute('aria-pressed',listMode?'true':'false');
1188    el('listBtn').onclick=()=>{ listMode=!listMode; el('listBtn').setAttribute('aria-pressed',listMode?'true':'false'); try{ localStorage.setItem('bridge3d_list',listMode?'on':'off'); }catch(_){}
1189      if(mode==='ask'&&curQ&&!answering) presentQuestion(P.yaw,false); };
1190    el('helpKeys').innerHTML=KEYS_HTML;
1191    el('helpBtn').onclick=()=>{ el('help').classList.add('on'); el('helpClose').focus(); };
1192    el('helpClose').onclick=closeHelp;
1193  }
1194  function closeHelp(){ el('help').classList.remove('on'); }
1195  
1196  /* ── 9. THE LOOP ─────────────────────────────────────────────── */
1197  function onResize(){
1198    const w=innerWidth, h=innerHeight;
1199    renderer.setSize(w,h);
1200    camera.aspect=w/h; camera.fov=w/h<1?76:64; camera.updateProjectionMatrix();
1201    if(mode==='ask'&&curQ&&!answering&&!listMode) presentQuestion(P.yaw,false);
1202  }
1203  let lastT=performance.now(), frameN=0;
1204  function loop(now){
1205    if(PLAY_MODE!=='3d'){ running=false; return; }   // asleep while the classic view is showing
1206    requestAnimationFrame(loop);
1207    const dt=Math.min(.05,Math.max(0,(now-lastT)/1000)); lastT=now; tNow+=dt; frameN++;
1208    if(mode==='menu'||mode==='card') P.yaw+=dt*(mode==='menu'?.05:.02);
1209    stepPlayer(dt);
1210    tickTweens(dt);
1211    if(mode==='walk'&&room){
1212      if(beacon.on&&dist(beacon)<room.trig) openStation();
1213      else if(portal.on&&dist(portal)<1.9) enterPortal();
1214    }
1215    if(room) room.ticks.forEach(f=>f(tNow,dt));
1216    tickBeacon(tNow); tickPetals(tNow,dt); tickWisps(tNow,dt); tickCards(tNow,dt); tickBursts(dt);
1217    if(!IS_TOUCH&&frameN%3===0) hoverCheck();
1218    joyEl.classList.toggle('on',IS_TOUCH&&mode==='walk');
1219    camera.position.set(P.x,EYE+(CALM?0:Math.sin(P.bob)*.035),P.z);
1220    camera.rotation.x=P.pitch; camera.rotation.y=P.yaw;
1221    if(sky) sky.position.copy(camera.position);
1222    renderer.render(scene,camera);
1223  }
1224  
1225  /* ── 10. START AND STOP ──────────────────────────────────────── */
1226  let running=false, inited=null;
1227  function run(){ if(running) return; running=true; lastT=performance.now(); requestAnimationFrame(loop); }
1228  function ensure(){ if(inited===null){ try{ inited=init()===true; }catch(e){ inited=false; } } return inited; }
1229  function rail3d(){ const l=LIGHT; LIGHT=false; buildRail(); LIGHT=l; }   // bright thread colours on the dark HUD
1230  function init(){
1231    if(typeof THREE==='undefined') return false;
1232    try{ renderer=new THREE.WebGLRenderer({canvas:gl,antialias:!(IS_TOUCH&&devicePixelRatio>2),powerPreference:'high-performance'}); }
1233    catch(e){ return false; }
1234    if(!renderer.getContext()) return false;
1235    renderer.setPixelRatio(Math.min(devicePixelRatio,IS_TOUCH?1.5:1.75));
1236    scene=new THREE.Scene();
1237    camera=new THREE.PerspectiveCamera(64,innerWidth/innerHeight,.05,800); camera.rotation.order='YXZ';
1238    raycaster=new THREE.Raycaster();
1239    GLOW=cTex(128,128,(g,w,h)=>{ const gr=g.createRadialGradient(w/2,h/2,0,w/2,h/2,w/2); gr.addColorStop(0,'rgba(255,255,255,1)'); gr.addColorStop(.25,'rgba(255,255,255,.75)'); gr.addColorStop(.6,'rgba(255,255,255,.18)'); gr.addColorStop(1,'rgba(255,255,255,0)'); g.fillStyle=gr; g.fillRect(0,0,w,h); });
1240    PETAL=cTex(64,64,(g,w,h)=>{ g.translate(w/2,h/2); g.rotate(.6); const gr=g.createRadialGradient(-4,-6,2,0,0,26); gr.addColorStop(0,'rgba(255,255,255,1)'); gr.addColorStop(1,'rgba(255,225,235,.85)'); g.fillStyle=gr; g.beginPath(); g.moveTo(0,-26); g.bezierCurveTo(20,-16,18,14,0,26); g.bezierCurveTo(-18,14,-20,-16,0,-26); g.fill(); });
1241    GLOW._keep=PETAL._keep=true;
1242    HEART_GEO=heartGeo();
1243    scene.add(cardGroup);
1244    makeBeacon(); makeWisps();
1245    hoverGlow=glowSprite(0xffd9e4,1.8,.9,false); hoverGlow.visible=false; hoverGlow.renderOrder=50; scene.add(hoverGlow);
1246    onResize(); addEventListener('resize',onResize);
1247    bindInput();
1248    return true;
1249  }
1250  
1251  /* enter the 3D world at a point in the reading: null = the opening page,
1252     {ch,idx} = the first unanswered item, ch 6 = every item answered */
1253  function enter(pos){
1254    run(); el('fade').classList.remove('on'); hideGo(); setHint('');
1255    if(!pos){ hud.classList.remove('on'); loadRoom(roomIntro); P.pitch=.1; scrIntro(); return; }
1256    rail3d(); hud.classList.add('on'); progress();
1257    if(pos.ch>=6){ enterDoors(); return; }
1258    goChapter(pos.ch,pos.idx);
1259  }
1260  function leave(){
1261    mode='off'; glide=null; answering=false; curQ=null; for(const k in keys) keys[k]=false;
1262    hideGo(); setHint(''); capEl.classList.remove('on'); mirEl.classList.remove('on'); mirEl.innerHTML='';
1263    el('capList').innerHTML=''; clearCards(); hud.classList.remove('on'); el('help').classList.remove('on');
1264    stage.classList.remove('on','solid'); stage.innerHTML=''; el('fade').classList.remove('on');
1265  }
1266  return { ensure, enter, leave };
1267  
1268  })();
1269  
1270  
```

---

### 8.6 · `index.html` — the switch between the two views

```js
 1  /* ═══════════════════════════════════════════════════════════════
 2     THE SWITCH — 3D world or questions
 3     ═══════════════════════════════════════════════════════════════ */
 4  const MODE_KEY='impulse_mode';
 5  let NO3D=false;
 6  function modeSwitchHTML(){
 7    if(NO3D) return '<p class="mnote">This browser could not start the 3D world, so the questions view is showing.</p>';
 8    return `<div class="msw" role="group" aria-label="Choose how to answer">
 9      <button type="button" class="${PLAY_MODE==='3d'?'on':''}" aria-pressed="${PLAY_MODE==='3d'}" onclick="switchMode('3d')">3D world</button>
10      <button type="button" class="${PLAY_MODE==='classic'?'on':''}" aria-pressed="${PLAY_MODE==='classic'}" onclick="switchMode('classic')">Questions</button></div>`;
11  }
12  function setRootClass(){
13    const r=document.documentElement;
14    r.classList.toggle('m3d',PLAY_MODE==='3d'); r.classList.toggle('m2d',PLAY_MODE!=='3d');
15    window.scrollTo(0,0);
16  }
17  /* ── MODE: progress position ── how far the reading has got, from the answers themselves */
18  function answeredIn(c){
19    if(c===3) return S.mirrors.length;
20    const texts=new Set(Q.filter(q=>q.ch===c).map(q=>q.t));
21    return S.answers.filter(a=>texts.has(a.q)).length;
22  }
23  function position(){
24    for(let c=0;c<6;c++){
25      const total = c===3 ? MIRROR.length : Q.filter(q=>q.ch===c).length;
26      const n=answeredIn(c);
27      if(n<total) return {ch:c, idx:n};
28    }
29    return {ch:6, idx:0};
30  }
31  /* ── end MODE position ── */
32  let switching=false;
33  function switchMode(to){
34    if(to===PLAY_MODE||switching) return;
35    if(to==='3d' && !W3D.ensure()){ NO3D=true; return; }
36    try{ localStorage.setItem(MODE_KEY,to); }catch(e){}
37    if(FINISHED){ location.href=location.pathname+'?mode='+to; return; }   // a finished reading starts again in the other view
38    switching=true;
39    if(PLAY_MODE==='3d') W3D.leave();
40    if(STARTED) SWITCHES++;
41    PLAY_MODE=to; setRootClass();
42    const pos=STARTED?position():null;
43    if(to==='3d') W3D.enter(pos); else classicEnter(pos);
44    switching=false;
45  }
46  function classicEnter(pos){
47    if(!pos){ el('rail').classList.remove('on'); el('chapmark').textContent=''; go(scrIntro); return; }
48    buildRail(); el('rail').classList.add('on'); progress();
49    if(pos.ch>=6){ finish(); return; }
50    if(pos.idx===0){ chapterCard(pos.ch); return; }
51    curChapter=pos.ch; setMood(CHAPTERS[pos.ch].mood); el('chapmark').textContent='Chapter '+CHAPTERS[pos.ch].n;
52    if(pos.ch===3){ mi=pos.idx; go(mirrorScreen); }
53    else{ queue=Q.filter(q=>q.ch===pos.ch); qi=pos.idx; go(qScreen); }
54  }
55  function startApp(){
56    let m=null;
57    try{ m=new URLSearchParams(location.search).get('mode'); }catch(e){}
58    if(m!=='3d'&&m!=='classic'){ try{ m=localStorage.getItem(MODE_KEY); }catch(e){} }
59    if(m!=='classic') m='3d';                                   // the 3D world is the default
60    if(m==='3d' && !W3D.ensure()){ m='classic'; NO3D=true; }
61    PLAY_MODE=m; setRootClass();
62    el('modeBtn2').onclick=()=>switchMode('3d');
63    el('modeBtn3').onclick=()=>switchMode('classic');
64    if(NO3D) el('modeBtn2').style.display='none';
65    if(m==='3d') W3D.enter(null); else go(scrIntro);
66  }
67  startApp();
68  setTimeout(flushOutbox,1500);      // send any reading that could not be sent on an earlier visit
69  
```

---

### 8.7 · `admin.html` — stylesheet

```css
  1  
  2  :root{
  3    --bg:#0a0611; --panel:#140c1d; --panel2:#1b1127;
  4    --ink:#f4ece6; --mut:#9c8794; --dim:#8a7884;
  5    --gold:#d9a860; --rose:#e0577a; --ind:#9d86e8; --teal:#4f9c96; --wine:#7a2338;
  6    --line:rgba(255,255,255,.07);
  7    --serif:'Cormorant Garamond',Georgia,serif;
  8    --sans:'Inter',-apple-system,sans-serif;
  9  }
 10  *{box-sizing:border-box;margin:0;padding:0}
 11  body{background:
 12    radial-gradient(1000px 600px at 10% -10%, rgba(122,35,56,.18), transparent 60%),
 13    radial-gradient(800px 600px at 95% 105%, rgba(106,86,168,.16), transparent 60%),
 14    var(--bg);
 15    background-attachment:fixed;color:var(--ink);font-family:var(--sans);font-weight:300;
 16    min-height:100vh;-webkit-font-smoothing:antialiased}
 17  .wrap{max-width:1180px;margin:0 auto;padding:34px 24px 90px}
 18  
 19  header{display:flex;justify-content:space-between;align-items:flex-end;flex-wrap:wrap;gap:18px;margin-bottom:30px}
 20  h1{font-family:var(--serif);font-weight:300;font-size:2.4rem;line-height:1}
 21  h1 span{color:var(--gold)}
 22  .kicker{font-size:.62rem;letter-spacing:.4em;text-transform:uppercase;color:var(--gold);opacity:.7;margin-bottom:10px}
 23  .sub{color:var(--mut);font-size:.85rem;margin-top:8px}
 24  
 25  .tools{display:flex;gap:8px;flex-wrap:wrap}
 26  .btn{font-family:var(--sans);font-size:.68rem;letter-spacing:.16em;text-transform:uppercase;
 27    color:var(--gold);background:transparent;border:1px solid rgba(217,168,96,.35);
 28    padding:10px 16px;cursor:pointer;transition:.3s;border-radius:2px}
 29  .btn:hover{background:rgba(217,168,96,.1);border-color:var(--gold)}
 30  .btn.danger{color:var(--rose);border-color:rgba(224,87,122,.35)}
 31  .btn.danger:hover{background:rgba(224,87,122,.1);border-color:var(--rose)}
 32  .btn.ghost{color:var(--mut);border-color:var(--line)}
 33  
 34  .grid{display:grid;gap:14px}
 35  .kpis{grid-template-columns:repeat(auto-fit,minmax(160px,1fr));margin-bottom:14px}
 36  .kpi{background:var(--panel);border:1px solid var(--line);border-radius:4px;padding:18px 18px 16px}
 37  .kpi .l{font-size:.6rem;letter-spacing:.24em;text-transform:uppercase;color:var(--mut);margin-bottom:10px}
 38  .kpi .v{font-family:var(--serif);font-size:2.1rem;font-weight:300;line-height:1}
 39  .kpi .s{font-size:.7rem;color:var(--dim);margin-top:8px}
 40  .kpi.gold .v{color:var(--gold)} .kpi.rose .v{color:var(--rose)} .kpi.ind .v{color:var(--ind)} .kpi.teal .v{color:var(--teal)}
 41  
 42  .row2{grid-template-columns:1fr 1fr;margin-bottom:14px}
 43  .row3{grid-template-columns:1.2fr 1fr 1fr;margin-bottom:14px}
 44  @media(max-width:900px){.row2,.row3{grid-template-columns:1fr}}
 45  .card{background:var(--panel);border:1px solid var(--line);border-radius:4px;padding:22px}
 46  .card h3{font-family:var(--serif);font-weight:400;font-size:1.15rem;margin-bottom:4px}
 47  .card .hint{font-size:.7rem;color:var(--dim);margin-bottom:18px}
 48  
 49  /* charts */
 50  .hbar{margin-bottom:12px}
 51  .hbar .t{display:flex;justify-content:space-between;font-size:.74rem;color:var(--mut);margin-bottom:6px}
 52  .hbar .t b{color:var(--ink);font-weight:400}
 53  .hbar .bar{height:6px;background:rgba(255,255,255,.06);border-radius:4px;overflow:hidden}
 54  .hbar .bar i{display:block;height:100%;border-radius:4px;transition:width .9s cubic-bezier(.2,.7,.2,1)}
 55  .legend{display:flex;gap:16px;flex-wrap:wrap;margin-top:14px;font-size:.7rem;color:var(--mut)}
 56  .legend i{display:inline-block;width:9px;height:9px;border-radius:50%;margin-right:6px;vertical-align:-1px}
 57  
 58  /* table */
 59  .tablecard{padding:0;overflow:hidden}
 60  .tablehead{display:flex;justify-content:space-between;align-items:center;gap:14px;flex-wrap:wrap;padding:20px 22px 14px}
 61  input.search{background:var(--panel2);border:1px solid var(--line);color:var(--ink);
 62    font-family:var(--sans);font-size:.82rem;padding:9px 14px;border-radius:3px;outline:none;width:220px}
 63  input.search:focus{border-color:rgba(217,168,96,.5)}
 64  select{background:var(--panel2);border:1px solid var(--line);color:var(--mut);font-size:.78rem;
 65    padding:9px 10px;border-radius:3px;outline:none}
 66  table{width:100%;border-collapse:collapse;font-size:.82rem}
 67  th{font-size:.6rem;letter-spacing:.2em;text-transform:uppercase;color:var(--dim);font-weight:500;
 68    text-align:left;padding:12px 14px;border-top:1px solid var(--line);border-bottom:1px solid var(--line);
 69    cursor:pointer;user-select:none;white-space:nowrap}
 70  th:hover{color:var(--gold)}
 71  td{padding:12px 14px;border-bottom:1px solid rgba(255,255,255,.04);vertical-align:middle}
 72  tr.datarow{cursor:pointer;transition:.2s}
 73  tr.datarow:hover{background:rgba(217,168,96,.05)}
 74  .pill{display:inline-block;font-size:.66rem;letter-spacing:.06em;padding:4px 11px;border-radius:20px;white-space:nowrap}
 75  .p-love{background:rgba(224,87,122,.14);color:#f0899f;border:1px solid rgba(224,87,122,.3)}
 76  .p-arranged{background:rgba(157,134,232,.13);color:#b6a5ef;border:1px solid rgba(157,134,232,.3)}
 77  .p-bridge{background:rgba(217,168,96,.13);color:#e5bf7f;border:1px solid rgba(217,168,96,.3)}
 78  .p-conf{background:rgba(255,255,255,.05);color:var(--mut);border:1px solid var(--line)}
 79  .p-warn{background:rgba(224,87,122,.1);color:#e58ba0;border:1px solid rgba(224,87,122,.25)}
 80  .mini{display:inline-flex;gap:2px;align-items:flex-end;height:20px}
 81  .mini i{width:4px;border-radius:1px;display:block}
 82  .num{font-family:var(--serif);font-size:1.05rem}
 83  
 84  /* detail drawer */
 85  .drawer{background:var(--panel2);border-top:1px solid rgba(217,168,96,.2);padding:26px 24px}
 86  .drawer h4{font-family:var(--serif);font-weight:400;font-size:1.3rem;margin-bottom:4px}
 87  .drawer .meta{font-size:.72rem;color:var(--dim);margin-bottom:20px}
 88  .dgrid{display:grid;grid-template-columns:1fr 1fr;gap:20px}
 89  @media(max-width:900px){.dgrid{grid-template-columns:1fr}}
 90  .dsec{background:rgba(0,0,0,.25);border:1px solid var(--line);border-radius:4px;padding:18px}
 91  .dsec .tg{font-size:.6rem;letter-spacing:.26em;text-transform:uppercase;color:var(--gold);opacity:.75;margin-bottom:14px}
 92  .explain{width:100%;border-collapse:collapse;font-size:.76rem}
 93  .explain th{font-size:.58rem;padding:7px 8px;cursor:default;border-top:none}
 94  .explain th:hover{color:var(--dim)}
 95  .explain td{padding:7px 8px;border-bottom:1px solid rgba(255,255,255,.04)}
 96  .explain .tot td{border-top:1px solid rgba(217,168,96,.3);color:var(--gold);font-weight:400}
 97  .explain .neg{color:var(--rose)}
 98  .ansrow{padding:8px 0;border-bottom:1px solid rgba(255,255,255,.04);font-size:.78rem;line-height:1.5}
 99  .ansrow .q{color:var(--dim)}
100  .ansrow .a{color:var(--ink)}
101  .mrow{display:flex;justify-content:space-between;gap:10px;padding:7px 0;font-size:.76rem;
102    border-bottom:1px solid rgba(255,255,255,.04);color:var(--mut)}
103  .mrow b{font-family:var(--serif);font-size:.95rem;color:var(--gold);font-weight:400;flex:0 0 auto}
104  
105  .empty{padding:70px 30px;text-align:center;color:var(--dim)}
106  .empty h3{font-family:var(--serif);font-weight:300;font-size:1.6rem;color:var(--mut);margin-bottom:12px}
107  .footer{margin-top:40px;text-align:center;color:var(--dim);font-size:.7rem;line-height:1.9}
108  .donutwrap{display:flex;align-items:center;gap:24px;flex-wrap:wrap}
109  
110  
111  /* ── council panel ─────────────────────────────── */
112  .ag{padding:11px 0;border-bottom:1px solid rgba(255,255,255,.045)}
113  .ag:last-child{border:none}
114  .ag .agh{display:flex;justify-content:space-between;align-items:baseline;gap:10px;flex-wrap:wrap}
115  .ag .agn{font-size:.82rem;color:var(--ink)}
116  .ag.off .agn{color:var(--dim)}
117  .ag .agf{font-size:.72rem;color:var(--mut);line-height:1.6;margin-top:6px}
118  .ag .agbar{height:2px;background:rgba(255,255,255,.07);border-radius:2px;overflow:hidden;margin-top:7px}
119  .ag .agbar i{display:block;height:100%;border-radius:2px}
120  .lean{display:inline-block;font-size:.6rem;letter-spacing:.08em;padding:3px 9px;border-radius:20px;white-space:nowrap}
121  .lean-love{background:rgba(224,87,122,.14);color:#f0899f;border:1px solid rgba(224,87,122,.3)}
122  .lean-arranged{background:rgba(157,134,232,.13);color:#b6a5ef;border:1px solid rgba(157,134,232,.3)}
123  .lean-bridge{background:rgba(217,168,96,.13);color:#e5bf7f;border:1px solid rgba(217,168,96,.3)}
124  .lean-none{background:rgba(255,255,255,.05);color:var(--dim);border:1px solid rgba(255,255,255,.1)}
125  .lean-veto{background:rgba(224,87,122,.2);color:#ff9db0;border:1px solid rgba(224,87,122,.45)}
126  .cnote{font-size:.74rem;color:var(--mut);line-height:1.7;margin-top:12px;padding-top:12px;
127    border-top:1px solid rgba(255,255,255,.055)}
128  .dissent{color:var(--rose)}
129  
130  /* ── login gate ────────────────────────────────── */
131  #gate{position:fixed;inset:0;z-index:200;display:flex;align-items:center;justify-content:center;
132    padding:24px;background:
133     radial-gradient(900px 600px at 20% -10%, rgba(122,35,56,.28), transparent 60%),
134     radial-gradient(800px 600px at 90% 110%, rgba(106,86,168,.24), transparent 60%),
135     var(--bg)}
136  #gate .box{width:100%;max-width:390px;background:rgba(20,12,29,.72);border:1px solid var(--line);
137    border-radius:5px;padding:38px 34px;backdrop-filter:blur(8px);
138    box-shadow:0 40px 90px -50px rgba(0,0,0,.9);animation:gateIn .8s cubic-bezier(.2,.7,.2,1) both}
139  @keyframes gateIn{from{opacity:0;transform:translateY(14px)}to{opacity:1;transform:none}}
140  #gate .k{font-size:.6rem;letter-spacing:.4em;text-transform:uppercase;color:var(--gold);opacity:.72;margin-bottom:14px}
141  #gate h2{font-family:var(--serif);font-weight:300;font-size:1.95rem;line-height:1.1;margin-bottom:8px}
142  #gate h2 span{color:var(--gold)}
143  #gate .sub2{font-size:.78rem;color:var(--mut);line-height:1.6;margin-bottom:26px}
144  #gate label{display:block;font-size:.58rem;letter-spacing:.28em;text-transform:uppercase;
145    color:var(--gold);opacity:.7;margin-bottom:9px}
146  #gate input{width:100%;background:transparent;border:none;border-bottom:1px solid rgba(255,255,255,.16);
147    color:var(--ink);font-family:var(--serif);font-size:1.2rem;font-weight:300;padding:8px 0;
148    outline:none;transition:.3s;margin-bottom:24px}
149  #gate input:focus{border-bottom-color:var(--gold)}
150  #gate .btn{width:100%;padding:15px;margin-top:4px}
151  #gate .err{color:var(--rose);font-size:.78rem;margin-top:16px;min-height:18px;line-height:1.5}
152  #gate .note{margin-top:24px;padding-top:18px;border-top:1px solid rgba(255,255,255,.06);
153    font-size:.66rem;color:var(--dim);line-height:1.7}
154  .wrap{display:none}
155  .wrap.on{display:block}
156  
```

---

### 8.8 · `admin.html` — application logic

```js
  1  
  2  /* ═════════════════════════════════════════════════════════════
  3     THE BRIDGE — ADMIN
  4     Reads the archive the game writes, and explains — term by
  5     term — how the engine produced every user's scores.
  6     ═════════════════════════════════════════════════════════════ */
  7  const STORE_KEY='bridge_records_v1';
  8  
  9  /* ── cloud database (Firestore REST) — same project as index.html ──
 10     Reads require a Firebase Auth ID token; the security rules only
 11     accept the admin UID, so the archive cannot be read by anyone else. */
 12  const CLOUD={projectId:'impulse-e6a58',apiKey:'AIzaSyDAc0qT3UBcOvzQbSNbyg79wpRiTTTfldU'};
 13  const cloudOn=()=>!!(CLOUD.projectId&&CLOUD.apiKey);
 14  let cloudRecs=[], cloudStatus=null;
 15  
 16  /* ── safety helpers ──
 17     Anyone on the internet can submit a reading, so nothing in a record is
 18     trusted: text is escaped before it touches the page, and a record is only
 19     drawn if every number the dashboard uses really is a number. One malformed
 20     document can then never blank the dashboard for every other reading. */
 21  const esc=v=>String(v==null?'':v).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
 22  const num=v=>typeof v==='number'&&isFinite(v);
 23  const N=(v,d=0)=>num(+v)?+v:d;
 24  const DOORK=['love','arranged','bridge'], TK=['AUT','KIN','ANX','AVO','AMB','REG','PRS','RDY'];
 25  const isDemo=r=>/^demo/.test(String(r&&r.id));
 26  const validRec=r=>!!r&&typeof r==='object'&&typeof r.id==='string'&&/^[A-Za-z0-9_-]{1,60}$/.test(r.id)
 27    &&!!r.T&&TK.every(k=>num(r.T[k]))&&!!r.pct&&DOORK.every(k=>num(r.pct[k]))
 28    &&Array.isArray(r.rank)&&r.rank.length===3&&r.rank.every(k=>DOORK.includes(k))
 29    &&typeof r.ts==='string'&&!isNaN(Date.parse(r.ts));
 30  const viewOf=r=>r.src==='3d'?'3D world':r.src==='classic'?'Questions':'—';
 31  let skipped=0, showDemo=false;
 32  
 33  /* ── sign-in session ──
 34     Firebase ID tokens last one hour. The refresh token renews them, so the
 35     dashboard keeps working in a long-open tab instead of silently showing
 36     nothing. If renewal fails, the sign-in screen comes back with a message. */
 37  const SESSION_KEY='bridge_admin_session';
 38  let session=null;                                   // {idToken, refreshToken, exp}
 39  function keepSession(x){ session=x; try{ sessionStorage.setItem(SESSION_KEY,JSON.stringify(x)); sessionStorage.removeItem('bridge_admin_token'); }catch(e){} }
 40  async function renew(force){
 41    if(!session) return false;
 42    if(!force && session.exp-Date.now()>120000) return true;
 43    if(!session.refreshToken) return false;
 44    try{
 45      const r=await fetch('https://securetoken.googleapis.com/v1/token?key='+CLOUD.apiKey,{method:'POST',
 46        headers:{'Content-Type':'application/x-www-form-urlencoded'},
 47        body:'grant_type=refresh_token&refresh_token='+encodeURIComponent(session.refreshToken)});
 48      const j=await r.json();
 49      if(!r.ok||!j.id_token) return false;
 50      keepSession({idToken:j.id_token,refreshToken:j.refresh_token||session.refreshToken,exp:Date.now()+(N(j.expires_in,3600))*1000});
 51      return true;
 52    }catch(e){ return false; }
 53  }
 54  async function authedGet(url){
 55    for(let attempt=0;attempt<2;attempt++){
 56      await renew(false);
 57      if(!session) throw {expired:true};
 58      let r;
 59      try{ r=await fetch(url,{headers:{'Authorization':'Bearer '+session.idToken}}); }catch(e){ throw {offline:true}; }
 60      let j={}; try{ j=await r.json(); }catch(e){}
 61      if(r.status===401||(j.error&&j.error.status==='UNAUTHENTICATED')){
 62        if(attempt===0&&await renew(true)) continue;
 63        throw {expired:true};
 64      }
 65      if(j.error) throw j.error;
 66      if(!r.ok) throw {status:'HTTP '+r.status};
 67      return j;
 68    }
 69    throw {expired:true};
 70  }
 71  
 72  async function fetchCloud(){
 73    if(!cloudOn()){cloudStatus='not configured';return;}
 74    if(!session){cloudStatus='not signed in';return;}
 75    cloudStatus='connecting…';
 76    const out=[]; let token='', pages=0;
 77    try{
 78      do{
 79        const u='https://firestore.googleapis.com/v1/projects/'+CLOUD.projectId+
 80          '/databases/(default)/documents/readings?pageSize=300'+(token?'&pageToken='+encodeURIComponent(token):'');
 81        const j=await authedGet(u);
 82        (j.documents||[]).forEach(d=>{ try{ out.push(JSON.parse(d.fields.json.stringValue)); }catch(e){ out.push(null); } });
 83        token=j.nextPageToken||''; pages++;
 84      }while(token&&pages<500);
 85      cloudRecs=out;
 86      cloudStatus='connected · '+out.length+' document'+(out.length===1?'':'s')+' in the cloud';
 87    }catch(e){
 88      if(out.length) cloudRecs=out;                    // keep every page that did arrive
 89      cloudStatus = e&&e.expired ? 'session expired — please sign in again'
 90        : (e&&e.status==='PERMISSION_DENIED') ? 'access denied by database rules'
 91        : (e&&e.offline) ? 'offline — check the internet connection, then press Refresh'
 92        : 'error — '+esc((e&&(e.status||e.message))||'could not reach the database')+' (press Refresh to try again)';
 93      if(e&&e.expired) showGate('Your session has expired. Please sign in again.');
 94    }
 95  }
 96  function allRecords(includeDemo){
 97    const m=new Map(); skipped=0;
 98    cloudRecs.concat(load()).forEach(r=>{ if(!validRec(r)){ skipped++; return; } if(!m.has(r.id)) m.set(r.id,r); });
 99    let out=[...m.values()];
100    if(!(includeDemo||showDemo)) out=out.filter(r=>!isDemo(r));
101    return out.sort((a,b)=>a.ts<b.ts?-1:1);
102  }
103  function toggleDemo(){ showDemo=!showDemo; render(); }
104  function removeDemo(){
105    const cur=load(), keep=cur.filter(r=>!isDemo(r)), n=cur.length-keep.length;
106    if(!n){ alert('There is no demo data in this browser.'); return; }
107    if(confirm('Remove '+n+' demo readings from this browser? Real readings, local or in the cloud, are not touched.')){ save(keep); render(); }
108  }
109  function refreshCloud(){fetchCloud().then(render);}
110  const clamp=(v,a=0,b=100)=>Math.max(a,Math.min(b,v));
111  
112  const THREADS=[
113    {k:'AUT',name:'Self-Authorship',c:'#d9a860'},
114    {k:'KIN',name:'Kinship Pull',c:'#e0577a'},
115    {k:'ANX',name:'Anxious Wiring',c:'#c96f4a'},
116    {k:'AVO',name:'Avoidant Wiring',c:'#5f7fb8'},
117    {k:'AMB',name:'Ambiguity Tolerance',c:'#4f9c96'},
118    {k:'REG',name:'Regret of Inaction',c:'#9d86e8'},
119    {k:'PRS',name:'Inherited Pressure',c:'#b8556e'},
120    {k:'RDY',name:'Readiness',c:'#cbb27a'}
121  ];
122  const DOORC={love:'#e0577a',arranged:'#9d86e8',bridge:'#d9a860'};
123  const DOORN={love:'The Chosen',arranged:'The Given',bridge:'The Bridge'};
124  const DOORS={love:'Love marriage',arranged:'Arranged marriage',bridge:'Assisted / hybrid'};
125  
126  /* ── the exact engine, mirrored, decomposed for explanation ── */
127  // v3.0 (6 Dec 2026) re-centred two terms so a neutral respondent scores the
128  // three doors almost equally. Readings saved under v1/v2 are explained with the
129  // formula they were scored with, so their recorded shares still match.
130  function explain(T,v){
131    const v3 = parseFloat(v)>=3;
132    const SEC  = clamp(100 - Math.max(T.ANX,T.AVO) + 8);
133    const SECL = clamp(100 - (0.65*T.AVO + 0.45*T.ANX) + (v3?12:0));
134    const BAL  = v3?58:100;
135    const rows={
136      love:[
137        ['Self-Authorship ×.30',        .30*T.AUT],
138        ['Ambiguity Tolerance ×.20',    .20*T.AMB],
139        ['Regret of Inaction ×.20',     .20*T.REG],
140        ['Freedom from Kin ×.15',       .15*(100-T.KIN)],
141        ['Security (love-weighted) ×.15',.15*SECL],
142        ['Inherited-pressure tax −.14', -(0.14*T.PRS)]
143      ],
144      arranged:[
145        ['Kinship Pull ×.30',           .30*T.KIN],
146        ['Comfort in Certainty ×.20',   .20*(100-T.AMB)],
147        ['Action-regret leaning ×.20',  .20*(100-T.REG)],
148        ['Ease with Guidance ×.15',     .15*(100-T.AUT)],
149        ['Security ×.15',               .15*SEC]
150      ],
151      bridge:[
152        ['Both needs held (min AUT,KIN) ×.45', .45*Math.min(T.AUT,T.KIN)],
153        ['Balance of the two ×.25',     .25*(BAL-Math.abs(T.AUT-T.KIN))],
154        ['Ambiguity Tolerance ×.15',    .15*T.AMB],
155        ['Security ×.15',               .15*SEC],
156        ['Inherited-pressure tax −.05', -(0.05*T.PRS)]
157      ]
158    };
159    const raw={};
160    for(const d in rows) raw[d]=rows[d].reduce((s,r)=>s+r[1],0);
161    const sum=raw.love+raw.arranged+raw.bridge;
162    const pct={love:raw.love/sum*100,arranged:raw.arranged/sum*100,bridge:raw.bridge/sum*100};
163    return {rows,raw,pct,SEC,SECL};
164  }
165  
166  /* ── storage ── */
167  const load=()=>{try{return JSON.parse(localStorage.getItem(STORE_KEY)||'[]')}catch(e){return[]}};
168  const save=d=>localStorage.setItem(STORE_KEY,JSON.stringify(d));
169  
170  function exportJSON(){
171    const blob=new Blob([JSON.stringify(allRecords(showDemo),null,2)],{type:'application/json'});
172    const a=document.createElement('a');
173    a.href=URL.createObjectURL(blob);
174    a.download='bridge-archive-'+new Date().toISOString().slice(0,10)+'.json';
175    a.click();
176  }
177  function importJSON(ev){
178    const f=ev.target.files[0]; if(!f)return;
179    const r=new FileReader();
180    r.onload=()=>{try{
181      const inc=JSON.parse(r.result);
182      if(!Array.isArray(inc)) throw 0;
183      const cur=load(), ids=new Set(cur.map(x=>x.id));
184      inc.forEach(x=>{if(x&&x.id&&!ids.has(x.id))cur.push(x);});
185      save(cur); render();
186    }catch(e){alert('Not a valid archive file.')}};
187    r.readAsText(f);
188  }
189  function clearAll(){
190    if(confirm('Delete every locally archived reading on this device? (Cloud records are kept.) Export first if you need them.')){
191      localStorage.removeItem(STORE_KEY); render();
192    }
193  }
194  
195  /* ── demo seed (14 plausible profiles, scored by the real engine) ── */
196  function seedDemo(){
197    const names=[['Ayesha','A woman','22–26'],['Rohan','A man','27–31'],['Fatima','A woman','22–26'],
198     ['Daniyal','A man','22–26'],['Meera','A woman','27–31'],['Omar','A man','32–37'],
199     ['Zara','A woman','Under 22'],['Arjun','A man','27–31'],['Noor','Neither / other','22–26'],
200     ['Imran','A man','38+'],['Priya','A woman','27–31'],['Hassan','A man','22–26'],
201     ['Sana','A woman','32–37'],['Kabir','A man','Under 22']];
202    const R=(a,b)=>Math.round(a+Math.random()*(b-a));
203    const cur=load();
204    names.forEach((n,i)=>{
205      const archetype=i%4;
206      let T;
207      if(archetype===0)      T={AUT:R(68,92),KIN:R(15,40),ANX:R(45,80),AVO:R(30,60),AMB:R(55,80),REG:R(60,88),PRS:R(10,40),RDY:R(40,75)};
208      else if(archetype===1) T={AUT:R(20,45),KIN:R(65,95),ANX:R(15,45),AVO:R(15,45),AMB:R(15,45),REG:R(15,45),PRS:R(5,30),RDY:R(55,90)};
209      else if(archetype===2) T={AUT:R(55,75),KIN:R(55,80),ANX:R(30,60),AVO:R(25,55),AMB:R(45,70),REG:R(40,65),PRS:R(20,55),RDY:R(45,80)};
210      else                   T={AUT:R(40,70),KIN:R(40,75),ANX:R(40,80),AVO:R(55,90),AMB:R(25,55),REG:R(35,65),PRS:R(45,85),RDY:R(15,44)};
211      const ex=explain(T,'3.0');
212      const rank=Object.keys(ex.pct).sort((a,b)=>ex.pct[b]-ex.pct[a]);
213      const gap=ex.pct[rank[0]]-ex.pct[rank[1]];
214      const conf=gap>14?'Clear':gap>6?'Leaning':'Split';
215      const coh=R(35,95);
216      let fail='The drift';
217      if(T.RDY<45)fail='Neither door yet';
218      else if(coh<50)fail='The unnamed fight';
219      else if(rank[0]==='love'&&T.ANX>60)fail='Disillusionment through intensity';
220      else if(rank[0]==='love'&&T.PRS>35)fail='The price you did not read';
221      else if(rank[0]==='arranged'&&T.AUT>60)fail='The quiet resignation';
222      else if(rank[0]==='arranged'&&T.AVO>60)fail='Two polite strangers';
223      else if(rank[0]==='bridge'&&T.AMB<40)fail='Paralysis at the bridge';
224      cur.push({
225        id:'demo'+Date.now().toString(36)+i, v:'3.0', ts:new Date(Date.now()-R(0,45)*864e5).toISOString(),
226        name:n[0],gender:n[1],age:n[2],familyVolume:R(20,90),
227        T,coh,external:Math.random()<.2,
228        pct:{love:+ex.pct.love.toFixed(2),arranged:+ex.pct.arranged.toFixed(2),bridge:+ex.pct.bridge.toFixed(2)},
229        rank,gap:+gap.toFixed(2),conf,fail,
230        mirrors:[{t:'Who moves first?',a:R(10,90),b:R(10,90)},{t:'Who packs?',a:R(10,90),b:R(10,90)},
231                 {t:'Money asymmetry',a:R(10,90),b:R(10,90)},{t:'Feeling in a fight',a:R(10,90),b:R(10,90)},
232                 {t:'The clock',a:R(10,90),b:R(10,90)},{t:'Whose parents',a:R(10,90),b:R(10,90)}]
233          .map(m=>({...m,d:Math.abs(m.a-m.b)})),
234        answers:[{q:'(demo record — answers not captured)',a:'—'}]
235      });
236    });
237    save(cur); showDemo=true; render();
238  }
239  
240  /* ── ui state ── */
241  let sortKey='ts', sortDir=-1, filterDoor='all', search='', openId=null;
242  
243  const fmtD=ts=>new Date(ts).toLocaleDateString(undefined,{day:'numeric',month:'short',year:'2-digit'});
244  const avg=(arr,f)=>arr.length? arr.reduce((s,x)=>s+f(x),0)/arr.length : 0;
245  
246  function kpis(recs){
247    const withCouncil=recs.filter(r=>r.council);
248    const withC=withCouncil.length;
249    const dissents=withCouncil.filter(r=>r.council.dissent||r.council.vetoed).length;
250    const doors={love:0,arranged:0,bridge:0};
251    recs.forEach(r=>doors[r.rank[0]]++);
252    const splitN=recs.filter(r=>r.conf==='Split').length;
253    const unready=recs.filter(r=>r.T.RDY<45).length;
254    return `
255    <div class="grid kpis">
256      <div class="kpi gold"><div class="l">Total readings</div><div class="v">${recs.length}</div>
257        <div class="s">${splitN} split verdicts</div></div>
258      <div class="kpi rose"><div class="l">The Chosen</div><div class="v">${doors.love}</div><div class="s">love marriage</div></div>
259      <div class="kpi ind"><div class="l">The Given</div><div class="v">${doors.arranged}</div><div class="s">arranged marriage</div></div>
260      <div class="kpi gold"><div class="l">The Bridge</div><div class="v">${doors.bridge}</div><div class="s">assisted / hybrid</div></div>
261      <div class="kpi teal"><div class="l">Avg readiness</div><div class="v">${Math.round(avg(recs,r=>r.T.RDY))}</div>
262        <div class="s">${unready} below the gate (45)</div></div>
263      <div class="kpi rose"><div class="l">Avg inherited pressure</div><div class="v">${Math.round(avg(recs,r=>r.T.PRS))}</div>
264        <div class="s">mirror gap, scaled</div></div>
265      <div class="kpi ind"><div class="l">Council dissent</div><div class="v">${withC?Math.round(dissents/withC*100)+'%':'\u2014'}</div>
266        <div class="s">${withC?dissents+' of '+withC+' readings':'no council data yet'}</div></div>
267    </div>`;
268  }
269  
270  function hbar(label,val,max,color,extra=''){
271    return `<div class="hbar"><div class="t"><span>${label}</span><b>${extra||Math.round(val)}</b></div>
272      <div class="bar"><i style="width:${max?val/max*100:0}%;background:${color}"></i></div></div>`;
273  }
274  
275  function donut(recs){
276    const doors={love:0,arranged:0,bridge:0};
277    recs.forEach(r=>doors[r.rank[0]]++);
278    const total=recs.length||1;
279    let acc=0, segs='';
280    ['love','arranged','bridge'].forEach(d=>{
281      const frac=doors[d]/total, C=2*Math.PI*54;
282      segs+=`<circle r="54" cx="70" cy="70" fill="none" stroke="${DOORC[d]}" stroke-width="14"
283        stroke-dasharray="${frac*C} ${C}" stroke-dashoffset="${-acc*C}"
284        transform="rotate(-90 70 70)" opacity=".9"/>`;
285      acc+=frac;
286    });
287    return `<div class="donutwrap">
288      <svg width="140" height="140" viewBox="0 0 140 140">
289        <circle r="54" cx="70" cy="70" fill="none" stroke="rgba(255,255,255,.06)" stroke-width="14"/>
290        ${segs}
291        <text x="70" y="66" text-anchor="middle" fill="#f4ece6" font-family="Cormorant Garamond" font-size="26">${recs.length}</text>
292        <text x="70" y="84" text-anchor="middle" fill="#6d5b68" font-size="8" letter-spacing="2">READINGS</text>
293      </svg>
294      <div style="flex:1;min-width:180px">
295        ${['love','arranged','bridge'].map(d=>hbar(DOORN[d]+' · '+DOORS[d],doors[d],total,DOORC[d],doors[d]+' ('+Math.round(doors[d]/total*100)+'%)')).join('')}
296      </div>
297    </div>`;
298  }
299  
300  function threadChart(recs){
301    const men=recs.filter(r=>r.gender==='A man'), women=recs.filter(r=>r.gender==='A woman');
302    return THREADS.map(t=>{
303      const all=avg(recs,r=>r.T[t.k]), m=avg(men,r=>r.T[t.k]), w=avg(women,r=>r.T[t.k]);
304      return `<div class="hbar">
305        <div class="t"><span style="color:${t.c}">${t.name}</span>
306          <b>${Math.round(all)}${(men.length&&women.length)?` <span style="color:var(--dim);font-weight:300">· M ${Math.round(m)} / W ${Math.round(w)}</span>`:''}</b></div>
307        <div class="bar"><i style="width:${all}%;background:${t.c}"></i></div>
308      </div>`;
309    }).join('');
310  }
311  
312  function genderLens(recs){
313    // v3.0: how each gender answered — which door, how much pressure, and, for
314    // each Mirror item, what they want against what they say is expected of them.
315    const G=[['A man','Men'],['A woman','Women'],['Neither / other','Other']]
316      .map(([k,l])=>({l,r:recs.filter(x=>x.gender===k)})).filter(g=>g.r.length);
317    if(!G.length) return '<div class="hint">no gender recorded yet</div>';
318    const pc=(g,d)=>Math.round(g.r.filter(x=>x.rank&&x.rank[0]===d).length/g.r.length*100);
319    const head=`<table style="width:100%;border-collapse:collapse;font-size:12px"><tr style="color:var(--dim)"><td></td>${G.map(g=>`<td style="text-align:right">${g.l} (${g.r.length})</td>`).join('')}</tr>`;
320    const row=(label,f)=>`<tr><td style="padding:3px 0">${label}</td>${G.map(g=>`<td style="text-align:right">${f(g)}</td>`).join('')}</tr>`;
321    let h=head
322      +['love','arranged','bridge'].map(d=>row(`<span style="color:${DOORC[d]}">${DOORN[d]}</span>`,g=>pc(g,d)+'%')).join('')
323      +row('Avg inherited pressure',g=>Math.round(avg(g.r,x=>x.T.PRS)));
324    const items=(recs.find(x=>Array.isArray(x.mirrors)&&x.mirrors.length)||{mirrors:[]}).mirrors.map(m=>m&&m.t);
325    items.forEach((t,i)=>{
326      const at=(g,k)=>{const v=g.r.filter(x=>Array.isArray(x.mirrors)&&x.mirrors[i]&&num(x.mirrors[i].a)&&num(x.mirrors[i].b));return v.length?Math.round(avg(v,x=>{const m=x.mirrors[i];return k==='d'?Math.abs(m.a-m.b):m[k];})):'\u2014'};
327      h+=`<tr><td colspan="${G.length+1}" style="padding:10px 0 2px;color:var(--dim)">${esc(t)}</td></tr>`
328        +row('&nbsp; wants',g=>at(g,'a'))+row('&nbsp; says is expected',g=>at(g,'b'))+row('&nbsp; gap',g=>at(g,'d'));
329    });
330    h+='</table>';
331    const small=G.some(g=>g.r.length<30);
332    return h+(small?'<div class="hint" style="margin-top:8px">Fewer than 30 readings in a group: treat differences as a hint, not a finding.</div>':'');
333  }
334  
335  function readinessHist(recs){
336    const bins=[0,0,0,0,0];
337    recs.forEach(r=>bins[Math.min(4,Math.floor(r.T.RDY/20))]++);
338    const mx=Math.max(...bins,1);
339    const labels=['0–19','20–39','40–59','60–79','80–100'];
340    return bins.map((b,i)=>hbar('Readiness '+labels[i],b,mx,i<3?'#e0577a':'#4f9c96',b+'')).join('')
341     + `<div class="legend"><span><i style="background:#e0577a"></i>below / near the gate</span><span><i style="background:#4f9c96"></i>ready band</span></div>`;
342  }
343  
344  function miniThreads(T){
345    return `<span class="mini">${THREADS.map(t=>
346      `<i style="height:${Math.max(2,T[t.k]/100*20)}px;background:${t.c}" title="${t.name}: ${Math.round(T[t.k])}"></i>`).join('')}</span>`;
347  }
348  
349  function explainTable(rec){
350    const ex=explain(rec.T,rec.v);
351    return `<table class="explain">
352      <tr><th>Component of the score</th><th style="text-align:right">Points</th></tr>
353      ${['love','arranged','bridge'].map(d=>`
354        <tr><td colspan="2" style="padding-top:12px;color:${DOORC[d]};font-size:.66rem;letter-spacing:.2em;text-transform:uppercase">${DOORN[d]}</td></tr>
355        ${ex.rows[d].map(r=>`<tr><td style="color:var(--mut)">${r[0]}</td>
356          <td style="text-align:right" class="${r[1]<0?'neg':''}">${r[1]>=0?'+':''}${r[1].toFixed(1)}</td></tr>`).join('')}
357        <tr class="tot"><td>Raw total → normalised share</td>
358          <td style="text-align:right">${ex.raw[d].toFixed(1)} → ${ex.pct[d].toFixed(1)}%</td></tr>`).join('')}
359    </table>
360    <p style="font-size:.7rem;color:var(--dim);margin-top:12px;line-height:1.7">
361    The three raw totals are normalised to shares summing to 100%. The verdict is the highest share; confidence
362    comes from the gap to the runner-up (&gt;14 Clear, 6–14 Leaning, &lt;6 Split). Security terms:
363    SEC ${ex.SEC.toFixed(0)} (general), SEC<sub>L</sub> ${ex.SECL.toFixed(0)} (avoidance-weighted, used by The Chosen).
364    Recorded shares from the live session: ${rec.pct.love}% / ${rec.pct.arranged}% / ${rec.pct.bridge}%.</p>`;
365  }
366  
367  
368  const AGC={attachment:'#5f7fb8',kinship:'#e0577a',mirror:'#b8556e',regret:'#9d86e8',readiness:'#cbb27a'};
369  function councilBlock(rec){
370    const C=rec.council;
371    if(!C) return `<div class="dsec"><div class="tg">Council</div>
372      <div style="font-size:.74rem;color:var(--dim);line-height:1.7">
373      This reading was recorded before the council was added, so no agent breakdown exists for it.
374      Readings taken from now on include one.</div></div>`;
375    const chip=a=>a.veto?'<span class="lean lean-veto">VETO</span>'
376      :DOORN[a.lean]?`<span class="lean lean-${a.lean}">${DOORN[a.lean]}</span>`
377      :'<span class="lean lean-none">abstained</span>';
378    return `<div class="dsec">
379      <div class="tg">Council \u2014 how the verdict was argued</div>
380      ${(Array.isArray(C.agents)?C.agents:[]).filter(a=>a&&typeof a==='object').map(a=>`
381        <div class="ag ${a.seated?'':'off'}">
382          <div class="agh">
383            <span class="agn">${esc(a.name)}${a.seated?'':' <span style="color:var(--dim);font-size:.66rem">\u00b7 not seated</span>'}</span>
384            ${chip(a)}
385          </div>
386          <div class="agbar"><i style="width:${N(a.rel)}%;background:${a.seated?(AGC[a.id]||'#d9a860'):'rgba(255,255,255,.15)'}"></i></div>
387          <div class="agf">relevance ${N(a.rel)} \u00b7 confidence ${N(a.conf)}</div>
388        </div>`).join('')}
389      ${(Array.isArray(C.splits)&&C.splits.length)?`<div class="cnote"><b style="color:var(--rose)">Disagreements:</b> ${
390        C.splits.map(sp=>`${esc(sp.a)} wanted ${DOORN[sp.aLean]||'\u2014'} vs ${esc(sp.b)} wanted ${DOORN[sp.bLean]||'\u2014'}`).join(' \u00b7 ')}</div>`:''}
391      <div class="cnote">
392        <b>Council vote:</b> ${DOORN[C.councilTop]?DOORN[C.councilTop]+' '+N(C.councilShare)+'%':'abstained'}
393        &nbsp;\u00b7&nbsp; <b>Arithmetic:</b> ${DOORN[rec.rank[0]]}
394        &nbsp;\u00b7&nbsp; ${C.vetoed?'<span class="dissent">readiness veto applied</span>'
395          :C.dissent?'<span class="dissent">council dissented</span>':'agreed'}
396      </div>
397      <div class="cnote" style="color:var(--dim)"><b>Router:</b> ${esc(C.routerNote)}</div>
398    </div>`;
399  }
400  
401  // v3.1: optional relationship history, recorded for research and never scored.
402  function histLine(rec){
403    const h=rec&&rec.hist; if(!h||typeof h!=='object') return '';
404    const part=(t,v)=>v?t+' '+esc(v):'';
405    const bits=[part('serious relationships:',h.rel),part('longest:',h.len),part('been in love before:',h.love)].filter(Boolean);
406    return `<div class="meta">Story so far (optional, not scored) · ${bits.length?bits.join(' · '):'skipped'}</div>`;
407  }
408  function drawer(rec){
409    const win=rec.rank[0];
410    const worst=(Array.isArray(rec.mirrors)?rec.mirrors:[]).filter(m=>m&&num(m.d)).slice().sort((a,b)=>b.d-a.d)[0];
411    return `<tr><td colspan="9" style="padding:0"><div class="drawer">
412      <h4>${esc(rec.name)} — <span style="color:${DOORC[win]}">${DOORN[win]}</span> (${rec.pct[win].toFixed(1)}%, ${rec.conf})</h4>
413      <div class="meta">${esc(rec.gender)} · ${esc(rec.age)} · played ${fmtD(rec.ts)} · ${viewOf(rec)} · instrument v${esc(rec.v||'1')}${N(rec.switched)?' · switched views '+N(rec.switched)+'×':''} · family volume ${esc(rec.familyVolume)}/100 ·
414        coherence ${esc(rec.coh)}${rec.external?' · <span style="color:var(--rose)">flagged: choice changes if unobserved</span>':''}</div>
415      ${histLine(rec)}
416      <div class="dgrid">
417        <div>
418          <div class="dsec" style="margin-bottom:16px">
419            <div class="tg">The eight threads</div>
420            ${THREADS.map(t=>hbar(t.name,rec.T[t.k],100,t.c)).join('')}
421          </div>
422          <div class="dsec" style="margin-bottom:16px">
423            <div class="tg">Doors</div>
424            ${rec.rank.map(d=>hbar(DOORN[d],rec.pct[d],100,DOORC[d],rec.pct[d].toFixed(1)+'%')).join('')}
425            <div style="font-size:.74rem;color:var(--mut);margin-top:10px">Failure mode: <span style="color:var(--rose)">${esc(rec.fail)}</span> · gap to runner-up ${esc(rec.gap)} pts</div>
426          </div>
427          <div style="margin-bottom:16px">${councilBlock(rec)}</div>
428          <div class="dsec">
429            <div class="tg">Mirror gaps (want vs expected)</div>
430            ${(Array.isArray(rec.mirrors)?rec.mirrors:[]).map(m=>`<div class="mrow"><span>${esc(m&&m.t)}</span><b>Δ ${esc(m&&m.d)}</b></div>`).join('')}
431            ${worst?`<div style="font-size:.7rem;color:var(--dim);margin-top:10px">Widest gap: "${esc(worst.t)}" — the loudest inherited script this user carries.</div>`:''}
432          </div>
433        </div>
434        <div>
435          <div class="dsec" style="margin-bottom:16px">
436            <div class="tg">How the engine scored it — full arithmetic</div>
437            ${explainTable(rec)}
438          </div>
439          <div class="dsec">
440            <div class="tg">Answers given (${Array.isArray(rec.answers)?rec.answers.length:0})</div>
441            <div style="max-height:260px;overflow:auto">
442            ${(Array.isArray(rec.answers)?rec.answers:[]).map(a=>`<div class="ansrow"><div class="q">${esc(a&&a.q)}</div><div class="a">→ ${esc(a&&a.a)}</div></div>`).join('')}
443            </div>
444          </div>
445        </div>
446      </div>
447    </div></td></tr>`;
448  }
449  
450  function tableCard(recs){
451    let rows=recs.filter(r=>{
452      if(filterDoor!=='all'&&r.rank[0]!==filterDoor)return false;
453      if(search&&!(r.name||'').toLowerCase().includes(search.toLowerCase()))return false;
454      return true;
455    });
456    const val=r=>{
457      switch(sortKey){
458        case 'name':return (r.name||'').toLowerCase();
459        case 'door':return r.rank[0];
460        case 'score':return r.pct[r.rank[0]];
461        case 'rdy':return r.T.RDY;
462        case 'prs':return r.T.PRS;
463        default:return r.ts;
464      }};
465    rows.sort((a,b)=>val(a)>val(b)?sortDir:-sortDir);
466  
467    const th=(k,l)=>`<th onclick="setSort('${k}')">${l}${sortKey===k?(sortDir>0?' ↑':' ↓'):''}</th>`;
468    return `<div class="card tablecard">
469      <div class="tablehead">
470        <h3>Users · ${rows.length} shown</h3>
471        <div style="display:flex;gap:10px;flex-wrap:wrap">
472          <input class="search" placeholder="search name…" value="${esc(search)}" oninput="search=this.value;render()">
473          <select onchange="filterDoor=this.value;render()">
474            <option value="all" ${filterDoor==='all'?'selected':''}>All doors</option>
475            <option value="love" ${filterDoor==='love'?'selected':''}>The Chosen</option>
476            <option value="arranged" ${filterDoor==='arranged'?'selected':''}>The Given</option>
477            <option value="bridge" ${filterDoor==='bridge'?'selected':''}>The Bridge</option>
478          </select>
479        </div>
480      </div>
481      <div style="overflow:auto">
482      <table>
483        <tr>${th('name','User')}${th('ts','Date')}<th style="cursor:default">Profile</th><th style="cursor:default">View</th>${th('door','Predicted door')}${th('score','Score')}<th style="cursor:default">Confidence</th>${th('rdy','RDY')}${th('prs','PRS')}</tr>
484        ${rows.map(r=>{
485          const win=r.rank[0];
486          return `<tr class="datarow" onclick="toggle('${r.id}')">
487            <td><b style="font-weight:500">${esc(r.name)||'—'}</b>${isDemo(r)?' <span class="pill p-warn" style="font-size:.55rem">demo</span>':''}<div style="font-size:.68rem;color:var(--dim)">${esc(r.gender)} · ${esc(r.age)}</div></td>
488            <td style="color:var(--mut)">${fmtD(r.ts)}</td>
489            <td>${miniThreads(r.T)}</td>
490            <td style="color:var(--mut);font-size:.72rem">${viewOf(r)}</td>
491            <td><span class="pill p-${win}">${DOORN[win]}</span></td>
492            <td class="num">${r.pct[win].toFixed(1)}%</td>
493            <td><span class="pill ${r.conf==='Split'?'p-warn':'p-conf'}">${r.conf}</span></td>
494            <td class="num" style="color:${r.T.RDY<45?'var(--rose)':'var(--teal)'}">${Math.round(r.T.RDY)}</td>
495            <td class="num" style="color:${r.T.PRS>45?'var(--rose)':'var(--mut)'}">${Math.round(r.T.PRS)}</td>
496          </tr>${openId===r.id?drawer(r):''}`;
497        }).join('')}
498      </table></div>
499    </div>`;
500  }
501  
502  function setSort(k){ if(sortKey===k)sortDir*=-1; else{sortKey=k;sortDir=-1;} render(); }
503  function toggle(id){ openId=openId===id?null:id; render(); }
504  
505  function render(){
506    const every=allRecords(true), demoN=every.filter(isDemo).length;
507    const recs=showDemo?every:every.filter(r=>!isDemo(r));
508    document.getElementById('subline').textContent =
509      (recs.length? `${recs.length} reading${recs.length===1?'':'s'} shown · newest ${fmtD(recs[recs.length-1].ts)}` : 'no readings to show')
510      + (!showDemo&&demoN?` · ${demoN} demo hidden`:'')
511      + (skipped?` · ${skipped} malformed document${skipped===1?'':'s'} skipped`:'')
512      + (cloudStatus?` · cloud: ${cloudStatus}`:'');
513    const db=document.getElementById('demoBtn');
514    if(db){ db.textContent=showDemo?'Hide demo data':`Show demo data (${demoN})`; db.style.display=demoN?'':'none'; }
515    const app=document.getElementById('app');
516    if(!recs.length){
517      app.innerHTML=`<div class="card empty">
518        <h3>${demoN&&!showDemo?'No real readings yet':'The archive is empty'}</h3>
519        <p>Play <em>index.html</em> (the main site) in this same browser and every completed reading appears here automatically.<br>
520        Or press <b>Seed demo data</b> above to explore the dashboard with 14 generated profiles.</p></div>`;
521      return;
522    }
523    app.innerHTML = kpis(recs) + `
524      <div class="grid row3">
525        <div class="card"><h3>Verdicts</h3><div class="hint">which door the engine predicted, across all users</div>${donut(recs)}</div>
526        <div class="card"><h3>Thread averages</h3><div class="hint">population mean per thread — split by gender when both present</div>${threadChart(recs)}</div>
527        <div class="card"><h3>Gender lens</h3><div class="hint">which door each gender reached, and on every Mirror item what they want against what they say is expected of them</div>${genderLens(recs)}</div>
528        <div class="card"><h3>Readiness distribution</h3><div class="hint">the gate sits at 45 — below it, path advice is overridden</div>${readinessHist(recs)}</div>
529      </div>` + tableCard(recs);
530  }
531  /* ── login ────────────────────────────────────────────────────
532     The password is verified by Google's Identity Toolkit, not by this
533     page. Nothing here can be bypassed by editing the JavaScript: the
534     Firestore rules only release data to a request carrying a valid ID
535     token for the admin account. The friendly "Impulse" user id is
536     mapped to the account's email address. */
537  const ADMIN_EMAIL='ghousuddin.d@gmail.com';
538  const ADMIN_USER='impulse';                 // typed user id, compared lowercase
539  const TOKEN_KEY='bridge_admin_token';
540  
541  function openDashboard(){
542    document.getElementById('gate').style.display='none';
543    document.querySelector('.wrap').classList.add('on');
544    render();
545    fetchCloud().then(render);
546  }
547  async function signIn(email,password){
548    const r=await fetch('https://identitytoolkit.googleapis.com/v1/accounts:signInWithPassword?key='+CLOUD.apiKey,{
549      method:'POST',headers:{'Content-Type':'application/json'},
550      body:JSON.stringify({email,password,returnSecureToken:true})
551    });
552    const j=await r.json();
553    if(j.error) throw j.error;
554    return j;
555  }
556  function showGate(msg){
557    session=null;
558    try{ sessionStorage.removeItem(SESSION_KEY); sessionStorage.removeItem(TOKEN_KEY); }catch(e){}
559    document.querySelector('.wrap').classList.remove('on');
560    document.getElementById('gate').style.display='';
561    const err=document.getElementById('gerr'); if(err) err.textContent=msg||'';
562    const u=document.getElementById('uid'); if(u) u.focus();
563  }
564  async function tryLogin(ev){
565    ev.preventDefault();
566    const u=document.getElementById('uid').value.trim().toLowerCase();
567    const p=document.getElementById('pwd').value;
568    const err=document.getElementById('gerr');
569    const btn=document.getElementById('gbtn');
570    err.textContent=''; btn.disabled=true; btn.textContent='Checking\u2026';
571    try{
572      if(u!==ADMIN_USER) throw {message:'INVALID_LOGIN_CREDENTIALS'};
573      const j=await signIn(ADMIN_EMAIL,p);
574      keepSession({idToken:j.idToken,refreshToken:j.refreshToken,exp:Date.now()+N(j.expiresIn,3600)*1000});
575      openDashboard();
576    }catch(e){
577      const m=(e&&e.message)||'';
578      err.textContent = /INVALID_LOGIN_CREDENTIALS|INVALID_PASSWORD|EMAIL_NOT_FOUND/.test(m)
579        ? 'That user ID and password do not match.'
580        : /TOO_MANY_ATTEMPTS/.test(m)
581        ? 'Too many attempts. Wait a few minutes and try again.'
582        : 'Could not reach the sign-in service. Check your connection.';
583      document.getElementById('pwd').value='';
584      document.getElementById('pwd').focus();
585    }finally{ btn.disabled=false; btn.textContent='Enter'; }
586    return false;
587  }
588  function logout(){
589    session=null;
590    try{ sessionStorage.removeItem(SESSION_KEY); sessionStorage.removeItem(TOKEN_KEY); }catch(e){}
591    location.reload();
592  }
593  /* resume a session in this tab — the token is re-validated by the
594     database on the first read, so a forged one gets nothing */
595  (function(){
596    let x=null;
597    try{ x=JSON.parse(sessionStorage.getItem(SESSION_KEY)||'null'); }catch(e){}
598    if(!x){ let t=null; try{ t=sessionStorage.getItem(TOKEN_KEY); }catch(e){} if(t) x={idToken:t,refreshToken:null,exp:Date.now()+60000}; }
599    if(x&&x.idToken){ session=x; openDashboard(); }
600    else { const u=document.getElementById('uid'); if(u) u.focus(); }
601  })();
602  
```

---

### 8.9 · `test/engine.test.mjs` — automated tests

```js
  1  // Tests for the scoring engine at the heart of Impulse — score(), convene(),
  2  // and admin.html's independent explain() — run against the real source files,
  3  // not a reimplementation, so a change to the shipped formula is what gets
  4  // tested. Uses only Node built-ins (node:test, node:vm): no dependencies,
  5  // consistent with the project's own zero-dependency philosophy.
  6  //
  7  // Run with: node --test test/
  8  
  9  import { test } from 'node:test';
 10  import assert from 'node:assert/strict';
 11  import { readFileSync } from 'node:fs';
 12  import { fileURLToPath } from 'node:url';
 13  import path from 'node:path';
 14  import vm from 'node:vm';
 15  
 16  const __dirname = path.dirname(fileURLToPath(import.meta.url));
 17  const root = path.join(__dirname, '..');
 18  
 19  function slice(src, startMarker, endMarker) {
 20    const s = src.indexOf(startMarker);
 21    if (s === -1) throw new Error('start marker not found: ' + startMarker);
 22    const e = src.indexOf(endMarker, s);
 23    if (e === -1) throw new Error('end marker not found: ' + endMarker);
 24    return src.slice(s, e);
 25  }
 26  
 27  // Pulls just the pure scoring logic out of index.html — the eight threads,
 28  // the three-door formulas (score), and the Council (convene) — skipping the
 29  // canvas/DOM-driven sections on either side of it entirely.
 30  function loadGameEngine() {
 31    const html = readFileSync(path.join(root, 'index.html'), 'utf8');
 32    const chunk = slice(html, '/* ── 1. THE THREADS', '/* ── 5. RENDER');
 33    const sandbox = { document: { getElementById: () => null }, console };
 34    vm.createContext(sandbox);
 35    vm.runInContext(
 36      chunk + '\nvar __exp = { score, convene, S, clamp, DOOR, THREADS, failure, theAsk, Q, MIRROR, INSTRUMENT_VERSION, HIST_Q, HIST_SKIP, histClean };',
 37      sandbox,
 38      { filename: 'index.html (extracted engine)' }
 39    );
 40    return sandbox.__exp;
 41  }
 42  
 43  // Pulls admin.html's independent "explain()" — a deliberately separate,
 44  // decomposed reimplementation of the same formula, used to show its
 45  // arithmetic in the dashboard's drill-down view.
 46  function loadAdminEngine() {
 47    const html = readFileSync(path.join(root, 'admin.html'), 'utf8');
 48    const chunk = slice(
 49      html,
 50      'const clamp=(v,a=0,b=100)=>Math.max(a,Math.min(b,v));',
 51      '/* ── storage ── */'
 52    );
 53    const sandbox = { console };
 54    vm.createContext(sandbox);
 55    vm.runInContext(
 56      chunk + '\nvar __exp = { explain, clamp, THREADS, DOORC, DOORN };',
 57      sandbox,
 58      { filename: 'admin.html (extracted engine)' }
 59    );
 60    return sandbox.__exp;
 61  }
 62  
 63  function freshTraits(overrides) {
 64    return Object.assign(
 65      { AUT: 50, KIN: 50, ANX: 40, AVO: 40, AMB: 50, REG: 50, PRS: 0, RDY: 50 },
 66      overrides
 67    );
 68  }
 69  
 70  test('score(): the three doors always normalise to ~100%', () => {
 71    const { score, S } = loadGameEngine();
 72    Object.assign(S.T, freshTraits({ AUT: 70, KIN: 30, AMB: 60, REG: 60 }));
 73    const r = score();
 74    const sum = r.pct.love + r.pct.arranged + r.pct.bridge;
 75    assert.ok(Math.abs(sum - 100) < 1e-6, `door shares should sum to 100, got ${sum}`);
 76  });
 77  
 78  test('score(): high self-authorship + low kinship leans toward the Chosen', () => {
 79    const { score, S } = loadGameEngine();
 80    Object.assign(S.T, freshTraits({ AUT: 90, KIN: 15, AMB: 70, REG: 70, PRS: 5 }));
 81    const r = score();
 82    assert.equal(r.rank[0], 'love');
 83  });
 84  
 85  test('score(): high kinship + low self-authorship leans toward the Given', () => {
 86    const { score, S } = loadGameEngine();
 87    Object.assign(S.T, freshTraits({ AUT: 15, KIN: 90, AMB: 20, REG: 20, PRS: 5 }));
 88    const r = score();
 89    assert.equal(r.rank[0], 'arranged');
 90  });
 91  
 92  test('score(): high self-authorship AND high kinship, held together, favors the Bridge', () => {
 93    const { score, S } = loadGameEngine();
 94    Object.assign(S.T, freshTraits({ AUT: 75, KIN: 75, AMB: 70, REG: 50, PRS: 5 }));
 95    const r = score();
 96    assert.equal(r.rank[0], 'bridge');
 97  });
 98  
 99  test('score(): confidence label matches the documented gap thresholds (Clear >14, Leaning 6-14, Split <6)', () => {
100    const { score, S } = loadGameEngine();
101    Object.assign(S.T, freshTraits());
102    const r = score();
103    if (r.gap > 14) assert.equal(r.conf, 'Clear');
104    else if (r.gap > 6) assert.equal(r.conf, 'Leaning');
105    else assert.equal(r.conf, 'Split');
106  });
107  
108  test('score(): inherited pressure taxes love and bridge but never arranged, so arranged\'s share rises as it climbs', () => {
109    const { score, S } = loadGameEngine();
110    Object.assign(S.T, freshTraits({ AUT: 60, KIN: 40, PRS: 0 }));
111    const base = score();
112    Object.assign(S.T, freshTraits({ AUT: 60, KIN: 40, PRS: 80 }));
113    const taxed = score();
114    // arranged's raw score is untouched by PRS while love's and bridge's both
115    // fall, so — regardless of how the three shares interact — arranged's
116    // normalised share must strictly increase.
117    assert.ok(
118      taxed.pct.arranged > base.pct.arranged,
119      `arranged's share should rise as inherited pressure rises (untaxed door), got ${base.pct.arranged} -> ${taxed.pct.arranged}`
120    );
121  });
122  
123  test('convene(): Readiness vetoes the verdict below the 45 gate', () => {
124    const { score, convene, S } = loadGameEngine();
125    Object.assign(S.T, freshTraits({ AUT: 70, KIN: 30, AMB: 60, REG: 60, RDY: 30 }));
126    const C = convene(score());
127    assert.equal(C.vetoed, true);
128    assert.equal(C.reports.find(a => a.id === 'readiness').veto, true);
129  });
130  
131  test('convene(): readiness above the gate does not veto', () => {
132    const { score, convene, S } = loadGameEngine();
133    Object.assign(S.T, freshTraits({ AUT: 70, KIN: 30, AMB: 60, REG: 60, RDY: 80 }));
134    const C = convene(score());
135    assert.equal(C.vetoed, false);
136  });
137  
138  test('convene(): every agent report carries a relevance, and readiness is always seated', () => {
139    const { score, convene, S } = loadGameEngine();
140    Object.assign(S.T, freshTraits({ AUT: 55, KIN: 45, RDY: 80 }));
141    const C = convene(score());
142    assert.equal(C.reports.length, 5);
143    for (const a of C.reports) {
144      assert.ok(Number.isFinite(a.rel), `${a.id} should report a numeric relevance`);
145    }
146    assert.equal(C.reports.find(a => a.id === 'readiness').seated, true);
147  });
148  
149  test('engine parity: admin.html\'s explain() reproduces index.html\'s score() exactly', () => {
150    const game = loadGameEngine();
151    const admin = loadAdminEngine();
152    const T = { AUT: 62, KIN: 41, ANX: 35, AVO: 48, AMB: 57, REG: 44, PRS: 22, RDY: 68 };
153    Object.assign(game.S.T, T);
154    const r = game.score();
155    const ex = admin.explain(T, game.INSTRUMENT_VERSION);
156    for (const door of ['love', 'arranged', 'bridge']) {
157      assert.ok(
158        Math.abs(r.pct[door] - ex.pct[door]) < 1e-9,
159        `${door} share drifted between index.html and admin.html: game=${r.pct[door]} admin=${ex.pct[door]}`
160      );
161    }
162  });
163  
164  // ── Calibration (instrument v2.0) ─────────────────────────────────────────
165  // These tests guard the item-to-trait table itself. An audit of v1 found
166  // regret fed by only four items, readiness moved by every item, and 18 of 20
167  // scenarios moving three or more traits at once. v2 fixed that; these keep
168  // it fixed.
169  
170  const SCORED = ['AUT', 'KIN', 'ANX', 'AVO', 'AMB', 'REG', 'RDY'];
171  const START = { AUT: 50, KIN: 50, ANX: 40, AVO: 40, AMB: 50, REG: 50, RDY: 50 };
172  
173  function traitsMovedBy(q) {
174    const moved = new Set();
175    for (const o of q.o) for (const k of Object.keys(o.w || {})) if (SCORED.includes(k)) moved.add(k);
176    return moved;
177  }
178  
179  test('calibration: no scenario moves more than two traits', () => {
180    const { Q } = loadGameEngine();
181    for (const q of Q) {
182      const n = traitsMovedBy(q).size;
183      assert.ok(n <= 2, `"${q.t.slice(0, 50)}…" moves ${n} traits`);
184    }
185  });
186  
187  test('calibration: readiness is moved only by its own items in Chapter VI', () => {
188    const { Q } = loadGameEngine();
189    for (const q of Q) {
190      if (traitsMovedBy(q).has('RDY')) {
191        assert.equal(q.ch, 5, `"${q.t.slice(0, 50)}…" moves RDY outside Chapter VI`);
192        assert.equal(traitsMovedBy(q).size, 1, 'a readiness item should move readiness only');
193      }
194    }
195  });
196  
197  test('calibration: every scored trait is fed by at least four scenarios', () => {
198    const { Q } = loadGameEngine();
199    for (const k of SCORED) {
200      const n = Q.filter(q => traitsMovedBy(q).has(k)).length;
201      assert.ok(n >= 4, `${k} is fed by only ${n} scenarios`);
202    }
203  });
204  
205  test('calibration: each trait can reach both ends of the scale from its starting value', () => {
206    const { Q } = loadGameEngine();
207    for (const k of SCORED) {
208      let up = 0, down = 0;
209      for (const q of Q) {
210        const vals = q.o.map(o => (o.w && o.w[k]) || 0);
211        up += Math.max(0, ...vals);
212        down += Math.min(0, ...vals);
213      }
214      assert.ok(START[k] + up >= 85, `${k} tops out at ${START[k] + up}`);
215      assert.ok(START[k] + down <= 15, `${k} bottoms out at ${START[k] + down}`);
216    }
217  });
218  
219  test('calibration: the Mirror measures the gap only, and acceptance items carry no weights', () => {
220    const { Q, MIRROR, INSTRUMENT_VERSION } = loadGameEngine();
221    assert.equal(INSTRUMENT_VERSION, '3.1');
222    assert.equal(MIRROR.length, 6);
223    for (const m of MIRROR) assert.equal(m.w, undefined, 'a Mirror item should not move any trait directly');
224    const acc = Q.filter(q => q.acc);
225    assert.equal(acc.length, 2);
226    for (const q of acc) {
227      assert.equal(traitsMovedBy(q).size, 0, 'acceptance is recorded, never scored');
228      for (const o of q.o) assert.ok(Number.isInteger(o.v) && o.v >= 0 && o.v <= 3);
229    }
230  });
231  
232  
233  // ── The two views: the 3D world (default) and the classic questions ─────
234  // Both live in index.html and share one engine. The 3D world must answer,
235  // record the Mirror and save exactly as the classic view does, and a switch
236  // must resume the same reading at the first unanswered item.
237  
238  const html = () => readFileSync(path.join(root, 'index.html'), 'utf8');
239  
240  test('two views: the 3D world answers, records the Mirror and saves like the classic view', () => {
241    const h = html();
242    const world = slice(h, 'const W3D = (()=>{', '/* ═══════════════════════════════════════════════════════════════\n   THE SWITCH');
243    const bare = s => s.replace(/\s+/g, '');
244    for (const line of ['apply(o.w);', 'if(q.acc) S.acc[q.acc]=o.v;', 'S.answers.push({q:q.t, a:o.t});', 'answered++; progress();',
245                        'S.T.PRS=clamp(avg*1.55);', 'S.coh=clamp(S.coh-S.T.PRS*0.28);', 'saveRecord(r,f,C)'])
246      assert.ok(bare(world).includes(bare(line)), '3D world is missing: ' + line);
247    assert.ok(bare(h).includes(bare('S.T.PRS = clamp(avg*1.55);')), 'classic Mirror formula changed');
248    assert.ok(!/saveRecord3D|function saveRecord\(/.test(world), 'the 3D world must save through the shared saveRecord()');
249    assert.ok(h.includes('v:INSTRUMENT_VERSION, src:PLAY_MODE, switched:SWITCHES,'), 'every reading records which view it finished in');
250  });
251  
252  test('two views: a switch resumes at the first unanswered item', () => {
253    const h = html();
254    const chunk = slice(h, '/* ── 1. THE THREADS', '/* ── 5. RENDER') + slice(h, '/* ── MODE: progress position', '/* ── end MODE position');
255    const sandbox = { document: { getElementById: () => null }, console };
256    vm.createContext(sandbox);
257    vm.runInContext(chunk + '\nvar __p = { S, Q, MIRROR, position };', sandbox);
258    const { S, Q, MIRROR, position } = sandbox.__p;
259    assert.deepEqual({ ...position() }, { ch: 0, idx: 0 });
260    const ch = c => Q.filter(q => q.ch === c);
261    ch(0).forEach(q => S.answers.push({ q: q.t, a: q.o[0].t }));
262    ch(1).slice(0, 2).forEach(q => S.answers.push({ q: q.t, a: q.o[1].t }));
263    assert.deepEqual({ ...position() }, { ch: 1, idx: 2 });
264    ch(1).slice(2).forEach(q => S.answers.push({ q: q.t, a: q.o[0].t }));
265    ch(2).forEach(q => S.answers.push({ q: q.t, a: q.o[0].t }));
266    S.mirrors.push({ t: MIRROR[0].t, a: 10, b: 60, d: 50 });
267    assert.deepEqual({ ...position() }, { ch: 3, idx: 1 });
268    while (S.mirrors.length < 6) S.mirrors.push({ t: 'x', a: 0, b: 0, d: 0 });
269    ch(4).forEach(q => S.answers.push({ q: q.t, a: q.o[0].t }));
270    ch(5).forEach(q => S.answers.push({ q: q.t, a: q.o[0].t }));
271    assert.deepEqual({ ...position() }, { ch: 6, idx: 0 });
272  });
273  
274  test('two views: the 3D world is the default, the classic view is a fallback', () => {
275    const h = html();
276    assert.ok(h.includes("if(m!=='classic') m='3d';"), '3D must be the default view');
277    assert.ok(h.includes("if(m==='3d' && !W3D.ensure()){ m='classic'; NO3D=true; }"), 'no WebGL must fall back to the classic view');
278    assert.ok(h.includes('<script src="vendor/three.min.js"></script>'));
279  });
280  
281  // ── Calibration v3.0 (6 December 2026) ────────────────────────────────────
282  
283  test('v3 fairness: a neutral respondent gets all three doors within 1.5 points of a third', () => {
284    const { score, S } = loadGameEngine();
285    Object.assign(S.T, { AUT: 50, KIN: 50, ANX: 40, AVO: 40, AMB: 50, REG: 50, PRS: 0, RDY: 50 });
286    const r = score();
287    for (const d of ['love', 'arranged', 'bridge'])
288      assert.ok(Math.abs(r.pct[d] - 100 / 3) < 1.5, `${d} at neutral is ${r.pct[d].toFixed(1)}%`);
289    assert.equal(r.conf, 'Split', 'a neutral respondent carries no profile, so the honest result is Split');
290  });
291  
292  test('v3 decoupling: no scenario ties Self-Authorship and Kinship in one direction', () => {
293    const { Q } = loadGameEngine();
294    // For each scenario, sum AUT×KIN over its options. A large negative sum means
295    // the item can only move the two threads apart, which builds a correlation
296    // into the instrument that no respondent put there.
297    let total = 0;
298    for (const q of Q) {
299      if (!q.o) continue;
300      const s = q.o.reduce((a, o) => a + (o.w && o.w.AUT || 0) * (o.w && o.w.KIN || 0), 0);
301      assert.ok(Math.abs(s) <= 40, `scenario "${q.t.slice(0, 40)}…" has AUT×KIN sum ${s}`);
302      total += s;
303    }
304    assert.ok(Math.abs(total) <= 40, `AUT×KIN summed over all scenarios is ${total}`);
305  });
306  
307  test('legacy parity: admin.html explains a v2.0 reading with the v2.0 formula', () => {
308    const admin = loadAdminEngine();
309    const T = { AUT: 50, KIN: 50, ANX: 40, AVO: 40, AMB: 50, REG: 50, PRS: 0, RDY: 50 };
310    const old = admin.explain(T, '2.0');
311    assert.ok(Math.abs(old.pct.bridge - 38.6) < 0.1, `v2 neutral bridge should stay 38.6, got ${old.pct.bridge}`);
312    const none = admin.explain(T);
313    assert.ok(Math.abs(none.pct.bridge - 38.6) < 0.1, 'a reading with no version is v1/v2 and keeps the old formula');
314  });
315  
316  // ── Delivery of readings and the admin dashboard (8 Dec 2026) ───────────
317  // Readings were reaching the database but not always the dashboard. These
318  // tests pin the fixes: send before local storage, an outbox with retry, the
319  // 3D reading saved on the last answer, and a dashboard that renews its
320  // session, pages correctly, escapes text and skips malformed documents.
321  
322  test('delivery: a reading is sent before local storage is touched, and a failed send waits in an outbox', () => {
323    const h = readFileSync(path.join(root, 'index.html'), 'utf8');
324    const save = slice(h, 'function saveRecord(', '\nfunction councilPanel');
325    assert.ok(save.indexOf('sendToCloud(rec)') > -1 && save.indexOf('sendToCloud(rec)') < save.indexOf('localStorage.setItem'),
326      'sendToCloud must run before the local save, so a browser that blocks storage still delivers');
327    for (const s of ["const OUTBOX_KEY='bridge_outbox_v1'", 'function flushOutbox(', "window.addEventListener('online',flushOutbox)",
328                     'keepalive:true', 'r.status===409', 'setTimeout(flushOutbox,1500)'])
329      assert.ok(h.includes(s), 'missing: ' + s);
330    assert.ok(!/archived to the central database/.test(h), 'the reader must not be told a reading was archived before it was');
331  });
332  
333  test('delivery: the 3D reading is saved as soon as the last item is answered', () => {
334    const h = readFileSync(path.join(root, 'index.html'), 'utf8');
335    assert.ok(h.includes('if(ci===5&&!RES) finalizeReading();'), 'nextStation must save the reading after the last answer');
336    const doors = slice(h, 'function enterDoors(){', 'function openDoor(){');
337    assert.ok(doors.includes('if(!RES) finalizeReading();') && !doors.includes('saveRecord('), 'entering the doors must not save a second time');
338  });
339  
340  test('dashboard: renews its session, pages safely, escapes text and skips malformed documents', () => {
341    const a = readFileSync(path.join(root, 'admin.html'), 'utf8');
342    for (const s of ['securetoken.googleapis.com/v1/token', "'&pageToken='+encodeURIComponent(token)", 'if(out.length) cloudRecs=out;',
343                     "showGate('Your session has expired. Please sign in again.')", 'const esc=v=>', 'const isDemo='])
344      assert.ok(a.includes(s), 'admin.html is missing: ' + s);
345    // the validator, run for real
346    const chunk = slice(a, 'const esc=v=>', 'const viewOf=');
347    const sb = {}; vm.createContext(sb);
348    vm.runInContext(chunk + '\nvar __v={validRec,esc};', sb);
349    const { validRec, esc } = sb.__v;
350    const T = { AUT: 1, KIN: 2, ANX: 3, AVO: 4, AMB: 5, REG: 6, PRS: 7, RDY: 8 };
351    const good = { id: 'rabc123', T, pct: { love: 30, arranged: 30, bridge: 40 }, rank: ['bridge', 'love', 'arranged'], ts: '2026-12-08T10:00:00Z' };
352    assert.equal(validRec(good), true);
353    assert.equal(validRec({ ...good, pct: { love: 'x', arranged: 30, bridge: 40 } }), false, 'non-numeric shares must be skipped');
354    assert.equal(validRec({ ...good, id: "r'1" }), false, 'unsafe ids must be skipped');
355    assert.equal(validRec({ ...good, rank: ['love', 'love', 'nope'] }), false);
356    assert.equal(validRec(null), false);
357    assert.equal(esc('Zama <3 & "co"'), 'Zama &lt;3 &amp; &quot;co&quot;');
358    for (const raw of ['${rec.name} —', '${r.name||', '${a.q}', '${m.t}</span>'])
359      assert.ok(!a.includes(raw), 'unescaped text still rendered: ' + raw);
360  });
361  
362  // ── The PDF copy (8 Dec 2026) ───────────────────────────────────────────
363  // When a reading is complete, a PDF copy downloads by itself, in both views.
364  
365  test('pdf: a complete reading downloads its PDF copy by itself, in both views', () => {
366    const h = readFileSync(path.join(root, 'index.html'), 'utf8');
367    const fin = slice(h, 'function finish(){', '\nfunction ');
368    assert.ok(fin.includes('autoPDF({r,top,f,C,ask})'), 'the Questions view must start the PDF on finishing');
369    const fr = slice(h, 'function finalizeReading(){', '\nfunction ');
370    assert.ok(fr.includes('autoPDF(RES)'), 'the 3D world must start the PDF as soon as the last item is answered');
371    assert.ok(!h.includes('onclick="window.print()"'), 'no manual save button is needed any more');
372  });
373  
374  test('pdf: the file written is a valid PDF with one page per drawn page', () => {
375    const h = readFileSync(path.join(root, 'index.html'), 'utf8');
376    const code = slice(h, '/* ── 6b. THE PDF COPY', '/* ── end PDF COPY ── */');
377    // a tiny real JPEG (1x1, white)
378    const jpg = '/9j/4AAQSkZJRgABAQEASABIAAD/2wBDAP//////////////////////////////////////////////////////////////////////////////////////wgALCAABAAEBAREA/8QAFBABAAAAAAAAAAAAAAAAAAAAAP/aAAgBAQABPxA=';
379    const fake = { width: 1240, height: 1754, toDataURL: () => 'data:image/jpeg;base64,' + jpg };
380    const sb = { TextEncoder, Blob, atob, URL, document: { querySelectorAll: () => [] } };
381    vm.createContext(sb);
382    vm.runInContext(code + '\nvar __pdf = pdfFromCanvases;', sb);
383    return sb.__pdf([fake, fake, fake]).arrayBuffer().then(buf => {
384      const b = Buffer.from(buf), s = b.toString('latin1');
385      assert.ok(s.startsWith('%PDF-1.4') && s.trimEnd().endsWith('%%EOF'));
386      assert.equal((s.match(/\/Type \/Page /g) || []).length, 3);
387      // every xref offset must point at the start of its object
388      const start = +s.slice(s.lastIndexOf('startxref') + 9).trim().split('\n')[0];
389      const rows = s.slice(start).split('\n').slice(3).filter(l => / 00000 n $/.test(l));
390      rows.forEach((l, i) => assert.ok(s.startsWith((i + 1) + ' 0 obj', +l.slice(0, 10)), 'bad xref for object ' + (i + 1)));
391      assert.equal(rows.length, 3 + 3 * 3 - 1);
392    });
393  });
394  
395  
396  // ── v3.1: optional relationship history (17 December 2026) ──────────────
397  // Three optional questions on the Threshold, recorded for research only.
398  // They must never move a trait or a door, must always offer a way out,
399  // and must not ask anything about sexual history.
400  
401  test('history: optional questions are recorded, never scored, and always skippable', () => {
402    const { score, S, HIST_Q, HIST_SKIP, histClean } = loadGameEngine();
403    assert.equal(HIST_Q.length, 3);
404    for (const x of HIST_Q) assert.ok(x.o.includes(HIST_SKIP), x.k + ' must offer "Prefer not to say"');
405    const words = JSON.stringify(HIST_Q).toLowerCase();
406    for (const w of ['sex', 'sexual', 'partner count', 'virgin', 'physical']) assert.ok(!words.includes(w), 'history must not ask about: ' + w);
407    // the reading is identical whatever is (or is not) answered
408    S.T = freshTraits({ AUT: 66, KIN: 41, PRS: 22 });
409    S.hist = { rel: '', len: '', love: '' };
410    const a = JSON.stringify(score(S.T));
411    S.hist = { rel: 'Four or more', len: 'Over 2 years', love: 'Yes' };
412    const b = JSON.stringify(score(S.T));
413    assert.equal(a, b, 'relationship history must not change any door');
414    // only listed answers are kept
415    assert.deepEqual({ ...histClean({ rel: 'One', len: '<b>x</b>', love: 'Yes', extra: 1 }) }, { rel: 'One', len: '', love: 'Yes' });
416    assert.deepEqual({ ...histClean(null) }, { rel: '', len: '', love: '' });
417  });
418  
419  test('history: both views ask it on the Threshold and the reading saves it', () => {
420    const h = html();
421    const world = slice(h, 'const W3D = (()=>{', '/* ═══════════════════════════════════════════════════════════════\n   THE SWITCH');
422    assert.ok(world.includes('${histHTML(true)}') && world.includes('histWire('), 'the 3D Threshold must ask it');
423    const classic = h.replace(world, '');
424    assert.ok(classic.includes('${histHTML(false)}') && classic.includes('histWire();'), 'the classic Threshold must ask it');
425    assert.ok(h.includes('hist:histClean(S.hist),'), 'saveRecord must store the cleaned answers');
426    assert.equal((h.match(/S\.hist=\{rel:'',len:'',love:''\};/g) || []).length, 2, 'both Thresholds reset it');
427    const admin = readFileSync(path.join(root, 'admin.html'), 'utf8');
428    assert.ok(admin.includes('function histLine(rec)') && admin.includes('${histLine(rec)}'), 'the dashboard shows it');
429  });
```

---

## 9. Running the project

**Locally** — download the repository and open `index.html` in any modern browser. No
server, no install, no build step. Run `npm test` (Node 18 or later) for the tests,. `index.html` needs `vendor/three.min.js` beside it for the 3D world; without it the Questions view opens. The game works fully offline; only cloud submission and
the dashboard's cloud pull require a connection.

**Deployed** — push to a GitHub repository, then Settings → Pages → Deploy from branch →
`main` / root. The site is live at `https://<username>.github.io/<repo>/`.

**Re-pointing at a different Firebase project** — see the README for the five-step
procedure (create project, enable Firestore, enable Email/Password auth, paste the project
ID and API key into both pages, publish the rules with your own admin UID).

---

*Impulse · The Bridge · calibration v3.0 · instrument v3.1 · listing generated 17 December 2026 · MIT Licence*
