# IMPULSE · The Bridge — Design Document

**Impulse · v1.0**
*"If you have lost your path in love, Impulse shows you the direction — not the path."*
An emotional-analysis engine and game that reads a person's inner wiring and tells them which door — love marriage, arranged marriage, or the bridge between them — their psyche is actually built to survive.

---

## 0. The Premise (read this first)

Almost every "love vs arranged" quiz on the internet asks the wrong question. They ask *which one do you like more*. That is a preference, and preferences are cheap — they change with the last movie you watched.

This system asks a harder question:

> **Both doors lead to a room where something breaks. Which breakage can you live inside?**

Love marriage fails through **disillusionment**. You chose from a peak, and the peak flattens. The person you fought your family for becomes a person who leaves dishes in the sink. The story you told yourself stops being true, and you have no one to blame — you picked them.

Arranged marriage fails through **resignation**. You never had the peak, so nothing flattens. Instead a slow question builds: *is this all it was?* You did everything right. That is exactly what makes it hard to name as wrong.

Neither failure is worse. They are different *shapes of pain*, and human beings are not equally built for both. Some people can metabolise disillusionment and would be destroyed by resignation. Some are the reverse. **That is the actual finding this system produces.**

So the output is never "arranged marriage is better for you." The output is:

1. Which door your wiring fits
2. **How you will most likely fail inside it** (your failure mode)
3. What you must therefore look for in a person
4. And whether you are *ready for any door at all* — a separate question that most people skip

---

## 1. The Eight Threads

Everything the player does moves eight numbers, each 0–100. They are called Threads, not scores, because in the game they are drawn as threads of light.

### AUT — Self-Authorship
How much of the *meaning* of your marriage depends on you having chosen it yourself.

High AUT people are not necessarily rebels. They are people for whom an outcome loses value if it was handed to them. A high-AUT person given a perfect partner by their parents will, five years in, quietly grieve a decision they never got to make. A low-AUT person handed the same partner feels held, not handled.

*The test:* would you rather be right by accident or wrong by your own hand?

### KIN — Kinship Weight
How embedded you are in the family system, and — critically — whether that system reads as **resource** or **cage**.

This is the most misread thread. High KIN is not weakness. A person with high KIN has a functioning support architecture; they marry into a net, not a void. Low KIN is not freedom either — it often means the net was never trustworthy. The engine tracks *sign* as well as magnitude: KIN measures pull, and a second signal (see PRS) measures whether that pull is warm or heavy.

### ANX — Anxious Attachment
Fear of abandonment. Reads meaning into silence. Confuses intensity with love, because intensity is the only proof that registers.

High ANX plus love marriage is the most volatile combination in this system. The chase feels like aliveness; the calm afterwards feels like loss.

### AVO — Avoidant Attachment
Deactivation under closeness. Needs distance to feel safe. Experiences a partner's need as a demand.

High AVO plus arranged marriage is the most *deceptively stable* combination — it can look like a good marriage for twenty years and be two people politely not knowing each other.

Security is derived, not asked for: `SEC = 100 − max(ANX, AVO)` softened by their overlap.

### AMB — Ambiguity Tolerance
Capacity to hold an unresolved question without needing to close it.

This maps directly onto the structural difference between the two paths:

| | Front-loaded | Back-loaded |
|---|---|---|
| **Love marriage** | discovery, chemistry, uncertainty | certainty (or its collapse) |
| **Arranged marriage** | certainty, structure, decision | discovery (or its absence) |

Low AMB people find love marriage's long unresolved middle unbearable. High AMB people find arranged marriage's early closure suffocating.

### REG — Regret Orientation
Whether you regret **action** or **inaction** more.

Psychology's most reliable finding here: in the short term people regret what they did; over a lifetime they overwhelmingly regret what they didn't do. But the *rate* of that flip varies enormously by person, and it is the single best predictor of whether someone will forgive themselves for choosing love.

High REG (inaction-regretting) → the unchosen door haunts them. They must choose.
Low REG (action-regretting) → the wrong choice haunts them. They must be guided.

### PRS — Gendered Pressure Delta
**The core original mechanic of this system.** See §3.

Not "what do you believe about gender." Instead: the measured *gap* between what you want and what you believe is expected of someone of your gender. PRS is that gap, in absolute points.

### RDY — Readiness
Emotional availability, self-knowledge, life stability. Deliberately **orthogonal to path**.

A person can be a textbook love-marriage temperament and completely unready to marry anyone. Conflating these is the most common failure of every tool in this space. Here, RDY gates the result: below 45, the verdict opens with *neither door yet*, and the path reading becomes advisory rather than prescriptive.

---

## 2. The Three Doors

Two doors is a false frame. The engine scores three.

### Door I — The Chosen (love marriage)
You need the decision to be yours. You will pay a real price for that, and you have to know the price before you pay it.

### Door II — The Given (arranged marriage)
You draw strength from structure and from being held by a system larger than you. Certainty first, intimacy earned after.

### Door III — The Bridge (assisted / hybrid)
Family opens the door; you walk through it or you don't. Veto power without the burden of the entire search.

This is where most real modern answers land, and almost no existing tool models it. The Bridge is not a compromise or a fence-sit — it is a genuine third architecture with its own distinct failure mode (*paralysis*: infinite optionality with a permanent safety net, so no choice ever becomes final).

**Scoring**

```
SEC   = 100 − max(ANX, AVO) + 8
SEC_L = 100 − (0.65·AVO + 0.45·ANX)

love     = 0.30·AUT + 0.20·AMB + 0.20·REG + 0.15·(100−KIN) + 0.15·SEC_L  − 0.14·PRS
arranged = 0.30·KIN + 0.20·(100−AMB) + 0.20·(100−REG) + 0.15·(100−AUT) + 0.15·SEC
bridge   = 0.45·min(AUT,KIN) + 0.25·(100−|AUT−KIN|) + 0.15·AMB + 0.15·SEC − 0.05·PRS
```

Two deliberate asymmetries:

- **Insecurity is priced differently per door.** Avoidance weighs heavier against the Chosen (an unstructured search punishes withdrawal); anxiety weighs heavier against the Given (structure without chosen-ness starves the anxious). Using one flat security term would have systematically pushed every insecure person toward love, which is wrong.
- **Inherited pressure taxes only the doors that require standing against the room.** The Chosen pays 0.14·PRS, the Bridge 0.05·PRS, the Given nothing — because the Given is the door the room already approves of.

The `min(AUT, KIN)` term is the important one: the Bridge only scores high when a person genuinely holds **both** the need to choose and the need to belong. It cannot be reached by being lukewarm about both — that produces a low score on all three doors, which the engine reports honestly as *"you have not yet decided what you want, and that is the finding."*

The three are then normalised to percentages, with a **confidence band** derived from separation:

- gap > 14 points → *Clear*
- gap 6–14 → *Leaning*
- gap < 6 → *Split* — and a Split result is treated as a real, reportable outcome, not a failure to measure

*Calibrated against six simulated archetype playthroughs; all three doors are reachable and the band spread is genuine rather than always-Clear.*

### Coherence
A hidden ninth number. Tracks contradiction between answers that should co-vary. Low coherence is not noise — it is the signature of someone genuinely torn, usually between what they want and what they were raised to want. The report names this directly.

---

## 3. The Mirror — the gender mechanic

This is the part the project brief asked for and the part no quiz does properly.

The naive approach — "do you think men should propose?" — measures nothing but a person's willingness to sound modern. Everyone passes. It's a mirror that only shows you your good side.

**Our approach:** ask the same scenario twice, side by side, on two sliders.

> **A.** What *you* would actually want here.
> **B.** What you believe is expected of *a person of your gender* here.

The player sets both. The engine records the **delta**.

```
PRS = mean(|A − B|) across all Mirror scenarios
```

What this produces:

| Delta | Reading |
|---|---|
| **Near zero, high B** | Aligned-traditional. You want what you were taught to want. Genuinely low-friction — this is not a problem, and the report says so plainly. |
| **Near zero, low B** | Aligned-progressive. Same alignment, different content. |
| **Wide** | **Friction.** You want one thing and carry another. Every marriage decision you make will be a negotiation with a room that isn't present. |

The Mirror is asked identically to every player. Nothing is gendered by the engine — the player supplies the gendered content themselves, from their own lived expectation. The system stays descriptive of the person, never prescriptive about the gender.

**Why this matters for the verdict:** high PRS plus high AUT is the highest-conflict profile in the whole system — someone who needs to author their own life while carrying a loud inherited script. It also strongly predicts *which* failure mode fires. High PRS is not a defect; it's the cost line on the invoice, and the report prints it.

The six Mirror scenarios cover: who initiates, career vs relocation, financial asymmetry, emotional expression in conflict, the timeline clock, and family caregiving after marriage.

---

## 4. Structure of Play

Six chapters, 36 beats (30 scenarios and 6 Mirror items), about 12 minutes. No score is ever shown mid-game — the threads are drawn as light on the left edge, moving, unlabelled, so the player feels change without being able to game it.

**Chapter 0 — The Threshold**
Name, gender, age band. One slider: *how loudly does your family's opinion live in your head?* This is a calibration prime, not a question — it sets the emotional register.

**Chapter I — The House You Grew Up In** (5)
Kinship. Whether the family net is warm or heavy. KIN, with AUT as the only second thread.

**Chapter II — The Room With No Lights** (5)
Attachment. Conflict, silence, distance, jealousy, repair. ANX and AVO.

**Chapter III — The Fork** (7)
Autonomy and ambiguity. The unresolved middle. AUT and AMB (KIN as a second thread on two items).

**Chapter IV — The Mirror** (6)
The dual-slider mechanic. PRS, and nothing else: the sliders no longer nudge any other thread.

**Chapter V — Ten Years From Now** (6)
Regret. Written in future tense, second person — the player reads their own older self. REG only.

**Chapter VI — The Doorstep** (7)
Two family-acceptance questions (recorded, never scored), then five readiness items. RDY is measured here and nowhere else.

**The Verdict**
Radar of eight threads → three-door bars with confidence → narrative report.

---

## 5. The Report

Six sections, in this order deliberately:

1. **Your door** — with confidence, and the runner-up named, because the runner-up is where you'll drift under stress.
2. **Why** — the two or three threads that actually decided it, in plain language, with their numbers.
3. **Your failure mode** — the specific way this will most likely go wrong for *you*. The section people screenshot.
4. **Your ask** — what to look for in a person, phrased as findable qualities, not virtues.
5. **The invoice** — the price of your door, stated flatly. Every door has one. A reading that only lists benefits is flattery.
6. **Readiness** — separate, unflinching, and if low, it overrides everything above.

### Failure modes

| Condition | Name | Reading |
|---|---|---|
| Love + ANX>60 | **Disillusionment through intensity** | You'll mistake the chase for the love and find peace unbearable. |
| Love + PRS>35 | **The price you didn't read** | You'll win the fight and pay for it in instalments for a decade. |
| Arranged + AUT>60 | **The quiet resignation** | Nothing will be wrong. That will be the problem. |
| Arranged + AVO>60 | **Two polite strangers** | You'll build a functioning household and never be known inside it. |
| Bridge + AMB<40 | **Paralysis at the bridge** | Infinite options plus a permanent safety net means no choice ever becomes final. |
| Any + coherence<50 | **The unnamed fight** | You are arguing with someone who isn't in the room. Name them before you marry anyone. |
| Any + RDY<45 | **Neither door yet** | This is not a verdict against you. It is a verdict about timing. |

---

## 6. What this system refuses to do

Stated as design constraints, because they were easy to violate:

- **It never says one path is better.** Only which one *this person* is built for.
- **It never assigns traits by gender.** The Mirror mechanic makes the player supply their own expectation; the engine only measures the gap.
- **It never treats tradition as backwardness or modernity as progress.** Aligned-traditional is reported as a low-friction strength.
- **It never flatters.** Every door gets an invoice.
- **It never claims prediction.** This is a structured mirror. It tells you what you already told it, arranged so you can finally see the shape. The last line of the report says exactly that.

---

## 7. The Council — six agents, a router, and a synthesiser

The arithmetic in §2 produces a number. The council produces an *argument*. Both run on every reading, and — this is the point — **they are allowed to disagree in front of the reader**.

### The agents

| Agent | Reads | Leans toward |
|---|---|---|
| **Attachment** | Chapter II — anxious/avoidant wiring, conflict behaviour | Anxious → Bridge (needs two guarantees). Avoidant → Given (structure without intimacy on demand). Fearful → abstains, raises alarm. |
| **Kinship** | Chapter I — family as net vs cage, cost of disapproval | High KIN + high AUT → Bridge. High KIN alone → Given. Low KIN → Chosen. |
| **Mirror** | Chapter IV — the want/expectation gap | High PRS + high AUT → Bridge (love is not wrong, it is *expensive*). High PRS + low AUT → Given. |
| **Regret** | Chapter V — which regret you can forgive | Inaction-regretting → Chosen. Action-regretting → Given. |
| **Readiness** | Chapter VI — its own five items | Never leans. **Holds the veto.** |

Each returns four things: a **relevance** (how much this player's answers give it to weigh), a **lean**, a **confidence**, and — separately — a **concern**: the thing it is watching for even if the door goes its way.

### The Router

Not every agent matters to every player. The router computes relevance per agent and **seats** only those above 45; the rest are shown as *consulted, not seated*, with the reason stated in plain language. A player whose want and expectation barely diverge genuinely has little for the Mirror agent to weigh, and the report says so rather than manufacturing an insight.

Readiness is always seated.

### The Synthesiser

Weighted vote across seated agents: `weight = relevance × confidence`. Then one of four outcomes, in priority order:

1. **Veto** — readiness below the gate. The door stands; the year does not.
2. **Dissent** — the council's weighted lean differs from the arithmetic. Both are printed. The reader gets the arithmetic as their door and the council as their warning.
3. **Split** — agents agree on the door but two of them wanted different things. The tension is named, with what each was protecting.
4. **No quorum** — no seated agent found its domain loud enough to argue. Reported honestly as an enviable result rather than dressed up as unanimity.

The synthesiser never overrules the arithmetic. It is a second opinion that is permitted to be uncomfortable — which is the only kind worth printing.

*Verified across seven simulated archetypes: all three leans reachable, routing genuinely varies by player, and veto / dissent / split / no-quorum each fire.*

## 8. Calibration v2.0 (16 November 2026)

An audit of the first item-to-thread table found four defects. The table was rebuilt; the door formulas in §2 were **not** changed.

| Defect found in v1 | v1 | v2 |
|---|---|---|
| Scenarios moving three or more threads at once | 18 of 20 | 0 of 30 |
| Scenarios feeding Regret | 4 | 6 |
| Scenarios moving Readiness | 20 of 20 | 5, all in Chapter VI |
| Mirror sliders also nudging other threads | 3 of 6 | 0 of 6 |

**Checked by simulation** — 20,000 respondents answering at random, same seed for both versions:

| | v1 | v2 |
|---|---|---|
| Kinship stuck at 0 or 100 | 28.1% | 0.0% |
| Self-Authorship stuck at 0 or 100 | 9.8% | 0.0% |
| Worst thread stuck at an end | 28.1% (KIN) | 0.7% (ANX) |
| Strongest built-in correlation of Readiness with another thread | 0.42 | 0.01 |
| Strongest built-in correlation between any two threads | 0.50 (AUT–KIN) | 0.44 (AUT–KIN) |
| Mean of each thread under random answers, distance from its start | up to 30.7 points (KIN) | at most 5.7 points (KIN) |
| Random answers returned as "Split" | 41.2% | 60.8% |
| Largest saved record (database limit 20,000 characters) | 6,668 | 8,081 |

Random answers carry no profile, so "Split" is the correct result for them; the rise from 41% to 61% is the instrument refusing more often to invent a verdict.

**What v2 did not fix, stated plainly:**

- **AUT and KIN are still tied together by construction (0.44).** Four scenarios offer options that raise one and lower the other. The Bridge door needs both high, so this coupling works against it.
- **The door formulas favour the Bridge at neutral.** A respondent sitting exactly at every starting value gets Bridge 38.6%, Given 31.2%, Chosen 30.2%, because the balance term pays out whenever AUT equals KIN at any level. The weights are still theory-derived and set by hand; they can only be corrected against real outcome data.
- **Under random answers the Chosen door wins 12.7% of the time**, the Given 39.3% and the Bridge 48.1%.
- **The readiness gate at 45 is not validated.** Random answering falls below it 43% of the time.
- Nothing here is psychometric validation. Simulation shows the arithmetic behaves; it says nothing about whether the threads measure what they are named for.

**Family acceptance.** Two items ask how the family would respond to a self-chosen partner and how much that matters. They are stored (`acc.expected`, `acc.importance`, each 0–3), shown back in one report card, and never scored: there is no evidence-based weight to give them yet. They were added because Arif & Fatima (2015) found that choice marriages with parental acceptance were as satisfying as arranged ones, and only choice marriages without acceptance scored lower.

**Versioning.** Every saved reading carries `v:"2.0"`. Readings with no `v` field are version 1. The two must not be pooled in any analysis.

**Where the research now places this project.** A three-category marriage typology already exists in the literature (Arif & Fatima, 2015), so the Bridge is original as a scoring term, not as a category. The larger comparative studies (Nepal, Chengdu) lean toward better marital quality where the person had a say, so "the literature does not converge" overstates it. A study of 11,196 couples (Joel et al., 2020) found a person's own traits explain about 21% of relationship quality and that change over time is nearly unpredictable, which is why the refusal already listed in §6 — it never claims prediction — is now also stated on the opening screen.

---

## 9. Data storage & administration

Every completed reading is archived automatically to the browser's local storage under the key `bridge_records_v1`. One record per playthrough:

```
{ id, v, src, switched, ts, name, gender, age, familyVolume,
  T:{AUT,KIN,ANX,AVO,AMB,REG,PRS,RDY}, coh, external,
  pct:{love,arranged,bridge}, rank, gap, conf, fail,
  mirrors:[{t,a,b,d}×6], answers:[{q,a}×30],
  acc:{expected,importance}, council:{...} }
```

No server, no accounts, nothing leaves the device. `the-bridge-admin.html`, opened in the same browser, reads the same archive and shows: KPI cards (totals, door split, avg readiness, avg pressure), a verdict donut, per-thread population averages with a men/women comparison when both are present, a readiness histogram against the 45-point gate, and a per-user table with full drill-down — all eight threads, all three door scores, every mirror gap, every answer given, and a term-by-term arithmetic table showing exactly how the engine computed each door score for that user (the "how the engine predicted it" view; the dashboard mirrors the engine formula and its output is verified identical to the game's recorded shares).

Archives move between devices via Export / Import JSON in the dashboard header; import de-duplicates by record id. Seed-demo generates 14 plausible profiles through the real engine for exploring the dashboard before real data exists.

### Delivery and the dashboard (8 December 2026)

Readings were reaching the database but not always the dashboard. The faults found and fixed:

| Where | Fault | Fix |
|---|---|---|
| Dashboard | Sign-in tokens last one hour; after that the cloud load failed silently and showed nothing | Session renews itself with the refresh token; if it cannot, the sign-in screen returns with a message |
| Dashboard | One malformed document (any visitor can write) crashed the whole table | Strict check of every record; malformed ones are skipped and counted |
| Dashboard | Past 300 documents the page token was sent unencoded and the whole load failed | Token encoded; pages that arrived are kept even if a later one fails |
| Dashboard | Submitted text was inserted as HTML | All submitted text is escaped |
| Dashboard | Demo profiles mixed with real readings (476 demo against 2 real in one export) | Demo hidden by default; show and remove buttons |
| Survey | In the 3D world a reading was saved only after walking into the last light | Saved the moment the last question is answered |
| Survey | If browser storage was blocked, the reading was never sent | Sent first, stored second |
| Survey | A failed send was never retried, and the page still said "archived" | Outbox with automatic retry; honest status message |
| Survey | A very long name could push a reading over the database's size limit | Name capped at 60 characters |
| Database | Published rules were the July ones and accepted any document | The shape-checked rules in `firestore.rules` published on 8 December |

Later the same day the reader also gets a **PDF copy** of their reading. It is made in their browser the moment the reading is complete (the last answer in the 3D world, the verdict in the Questions view) and downloaded automatically; nothing extra is sent anywhere. The pages are drawn on a canvas, so names in any script print correctly, and wrapped in a small PDF written in the page's own code (no library). It covers the door and the three shares, the eight threads with their notes, why, the failure mode, the ask, the invoice, family acceptance, readiness, every Mirror item and the council's note, and closes with the reflection-not-prediction statement.

## 10. Files

| File | What |
|---|---|
| `index.html` | The survey in two views: the 3D world (default) and the Questions view (see §11) |
| `world.html` | Redirect to `index.html?mode=3d`, for old links |
| `admin.html` | Admin dashboard: sign-in, archive, charts, per-user drill-down, term-by-term scoring |
| `vendor/three.min.js` | three.js r128 (MIT), the only library, used by the 3D world |
| `test/engine.test.mjs` | 21 automated tests |
| `firestore.rules` | Database security rules |
| `design.md` | This document |

## 11. Two views: the 3D world and the Questions view

The same instrument can be answered in two ways. **The 3D world** (5 December 2026) is a first-person walk through six rooms, one per chapter. **The Questions view** is the classic page. Since 5 December both live in `index.html`; the 3D world opens by default. Nothing about the measurement differs between them: the engine, the 30 scenarios, the six Mirror items, the scoring, the council and the saved record are those of calibration v2.0.

### Switching

- The opening page of each view has a two-part switch, *3D world · Questions*. During the survey, the 3D world has a *Questions view* button in its top bar, and the Questions view has a *3D world* button beside the theme toggle.
- A switch keeps the reading. The new view works out from the saved answers where the reading has got to (the first unanswered item) and resumes there, so nothing is asked twice and nothing is skipped.
- After a reading is finished, switching starts a new reading in the other view.
- The last view used is remembered in the browser. `?mode=classic` or `?mode=3d` in the address opens a view directly.
- If the browser cannot start WebGL, the Questions view opens and the switch is replaced by a short note.
- Every saved reading records `src` (the view it was finished in) and `switched` (how many times the reader switched during it).

### Rooms

| Chapter | Room | Answering | Hearts |
|---|---|---|---|
| Threshold | A sky of floating hearts | The same form as the classic page | — |
| I · The House You Grew Up In | A warm family house: dinner table with the good plates, wall of photographs, stairs, a closed door | Four answer cards float out of the heart | 5 |
| II · The Room With No Lights | Dark floor under stars, candles, an unmade bed, a phone that has not lit up | Cards | 5 |
| III · The Fork | Blossom path at sunset that splits toward a gold door left open and a violet door kept shut | Cards | 7 |
| IV · The Mirror | A hall of six mirrors | Two sliders; a rose figure (what I want) and a violet figure (what is expected) move in the glass, joined by a beam whose length is the gap | 6 |
| V · Ten Years From Now | A terrace over the sea at dawn, wisteria pergola, a table for two | Cards | 6 |
| VI · The Doorstep | A lantern-lit street at night ending at one front door | Cards | 7 |
| The doors | Three doors under the stars, each labelled with its share; the winning door glows | Walking to it opens it; if readiness is below 45 it opens only a crack | — |

### Interaction

- **Moving:** W A S D / arrows, drag to look, click or tap the floor to walk there, Space or the button to glide to the next heart; a joystick on touch screens.
- **Answering:** click a card, press 1–4, or switch to a plain list of buttons (the default on narrow touch screens).
- **Feedback:** petals burst from the chosen card, a flower of light grows where each answer was given, the rose and gold threads of light braid closer as the walk progresses, and the eight-thread rail in the corner moves.
- **Things to touch:** objects in each room (plates, photographs, candles, lanterns, mirrors) glow under the pointer and respond with a short line when touched. They do not affect the reading.
- **Sound:** a few soft synthesised tones; can be switched off.
- **Fallbacks:** reduced-motion settings are respected; if the browser cannot start WebGL, the page says so and links to the classic survey.

### Keeping the two views identical

- There is one engine in `index.html`; both views call it. The 3D world's `answer()` and `mirrorSet()` perform exactly the steps of the classic `pick()` and `mirrorNext()`, and both views save through the same `saveRecord()`.
- The two views' styles are scoped to `html.m3d` and `html.m2d`, and the 3D code lives inside one function scope, so neither view can change the other.
- Three tests enforce this. In addition, scripted play-throughs in a simulated browser ran the whole reading in the 3D world, the whole reading in the Questions view, and two mixed readings that switched 3D → Questions → 3D partway through. Every run saved exactly one record with all 30 answers and 6 Mirror pairs, in order, and its traits, coherence and door matched a replay of the same answers through the engine exactly.

### Not yet done

- The dashboard shows the view each reading was finished in, and the version and number of switches in each reading's details.
- Not yet tried on real phones; performance on low-end devices is unknown.
- Whether people answer differently in 3D than in the Questions view has not been studied. Until it is, analyse readings by `src`, and treat readings with `switched` above 0 as their own group.

---

*Impulse · The Bridge · built from scratch, v1.0*

## 12. Calibration v3.0 (6 December 2026): fairness and the gender lens

Every saved reading now carries `v:"3.0"`. Readings marked 2.0 or with no version keep their old formula in the admin drill-down, so their recorded shares still match. Do not pool v2 and v3 door shares in one analysis; the thread values are comparable except for Self-Authorship and Kinship (see the weight changes below).

### Two scoring terms re-centred

| Term | v2.0 | v3.0 | Why |
|---|---|---|---|
| Security used by the Chosen (SEC_L) | `100 − (0.65·AVO + 0.45·ANX)` | same `+ 12` | At the starting values SEC_L was 56 and SEC was 68, so the Chosen paid an insecurity cost that the respondent had not shown. The avoidance-heavy weighting is kept. |
| Balance term of the Bridge | `0.25·(100 − |AUT−KIN|)` | `0.25·(58 − |AUT−KIN|)` | The old term paid 25 points to anyone whose AUT equalled KIN at any level, including both low. |

A respondent at every starting value now reads Chosen 32.9%, Given 32.9%, Bridge 34.2% (v2: 30.2 / 31.2 / 38.6), and is reported as Split.

### Self-Authorship and Kinship decoupled

Four scenarios only offered options that pushed AUT and KIN in opposite directions. Their weights were changed so that each one also offers a "both" or a "one only" option. No wording was changed.

### Checked by simulation (20,000 random respondents, same seed)

| | v2.0 | v3.0 |
|---|---|---|
| AUT–KIN correlation built in by the items | −0.46 | −0.10 |
| Strongest built-in correlation between any two threads | 0.46 (AUT–KIN) | 0.34 (ANX–AVO) |
| Neutral respondent, largest distance from a third | 5.3 points | 0.9 points |
| Random answers returned as Split | 61.5% | 60.2% |
| Random winners, random Mirror sliders (Chosen / Given / Bridge) | 12.0 / 38.7 / 49.3 | 24.0 / 60.9 / 15.2 |
| Random winners, no Mirror gap | 19.1 / 30.2 / 50.7 | 43.7 / 44.2 / 12.1 |

The last two rows need reading with care. Random Mirror sliders produce an inherited-pressure score near 52, far higher than a real person would carry, and pressure taxes the Chosen by design, so the Given wins most random readings. With no pressure, the Chosen and the Given are now level. The Bridge wins less often because it now needs both needs genuinely high, not just equal, which is what §2 always said it should mean.

### The gender lens

- **In the game:** the Mirror card is now shown to every reader, with all six items drawn as two bars (what you want, what you believe is expected of your gender) and the gap. Before, it only appeared when the gap was wide.
- **In the admin dashboard:** a Gender lens card shows, for men, women and other, which door each group reached, average inherited pressure, and for every Mirror item the average want, the average expectation and the gap. Groups under 30 readings are flagged as too small to compare.

The engine still assigns nothing by gender. The lens only lays out what each group said about itself.

### Tests

21 tests (3 new): neutral fairness, AUT×KIN balance per scenario, and admin parity for v2.0 readings.

---

## 13. Instrument v3.1 (17 December 2026): optional relationship history

Three optional questions were added to the Threshold, in both views, below the family-volume slider:

| Key | Question | Answers |
|---|---|---|
| `rel` | Serious relationships before now | None · One · Two or three · Four or more · Prefer not to say |
| `len` | The longest one lasted | Not applicable · Under 6 months · 6 months to 2 years · Over 2 years · Prefer not to say |
| `love` | Have you been in love before | Yes · Not sure · No · Prefer not to say |

- **Never scored.** The answers do not move any thread, door, failure shape or council verdict. A test checks that the reading is identical whether they are answered or not.
- **Always optional.** Begin is enabled without them. Each has "Prefer not to say", and tapping a chosen answer again clears it.
- **No sexual history.** The source study's history scale included sexual items; those were left out on purpose for the cultural setting. A test checks the wording.
- **Saved as `hist`** in every reading, through `histClean()`, which keeps only the listed answers (an empty string means skipped). The record is stamped `v:"3.1"`. Door scoring is unchanged from v3.0, so v3.0 and v3.1 door shares can be pooled; only the history analysis starts at 3.1.
- **Dashboard:** the drill-down for each reading shows a "Story so far" line, or "skipped".

**Why.** Dussault, Hojjat & Boone (2013), *Social Behavior and Personality* 41(2), 283–294, found no main effect of gender on deceptive mate-attraction tactics but a significant gender × relationship-history interaction (123 US undergraduates). The research proposal (§6.4, §7.5a) uses these items for an exploratory test of whether past experience changes which path fits, and whether it does so differently for men and women. The study is about dating, not marriage choice, and is cited for that analytic point only.

**Checked.** 28 tests pass. Scripted play-throughs in a simulated browser (3D, Questions view, mixed with two switches, network down, all three answered, one skipped, one picked then cleared) each saved one record whose `hist` matched what was clicked, and whose scores matched a replay through the engine. The dashboard harness showed the line, showed "skipped", showed nothing for older readings, and escaped injected text.

