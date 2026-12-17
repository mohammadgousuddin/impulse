# Impulse · The Bridge

*"If you have lost your path in love, Impulse shows you the direction — not the path."*

An emotional-analysis game for the love-marriage / arranged-marriage question. It never asks which is better — it measures which failure you can survive, across eight psychological threads, and reads you one of three doors: **The Chosen** (love), **The Given** (arranged), or **The Bridge** (assisted / hybrid).

## Live site

Once GitHub Pages is enabled (see below):

| Page | URL |
|---|---|
| The Impulse (opens in the 3D world) | `https://<your-username>.github.io/impulse/` |
| Straight to the questions view | `https://<your-username>.github.io/impulse/?mode=classic` |
| Admin dashboard | `https://<your-username>.github.io/impulse/admin.html` |

## Files

| File | What |
|---|---|
| `index.html` | The survey, calibration v3.0 (instrument version 3.1, which adds three optional, unscored relationship-history questions on the Threshold), in **two views on one page**. It opens in the **3D world**: a first-person walk through six romantic rooms, one per chapter, ending at three doors. The **Questions** view is the classic page, with light and dark themes. A switch on the opening page, and a button at the top during the survey, moves between the two at any point; the answers carry over. Both views use one engine and save the same record, with `src` (`3d` or `classic`, the view it finished in) and `switched` (how many times the reader switched). If the browser cannot run 3D, the Questions view opens instead. |
| `world.html` | Redirects old links to `index.html?mode=3d`. |
| `vendor/three.min.js` | three.js r128 (MIT licence), the only library in the project, used by the 3D world. |
| `admin.html` | Admin dashboard. Reads the same archive: KPIs, charts, per-user drill-down, and a term-by-term breakdown of how the engine scored every user. Export / Import JSON, demo seed. |
| `test/engine.test.mjs` | 28 automated tests: 10 on the scoring engine, 5 on calibration v2, 3 on calibration v3 (fairness, decoupling, old-reading parity), 3 on the two views, 2 on delivery of readings, 1 on the dashboard, 2 on the PDF copy, 2 on the optional relationship-history questions. Run with `npm test`. |
| `design.md` | The full design document — the eight threads, the three-door scoring model, the Mirror gender-pressure mechanic, failure modes, and storage schema. |

## What this is, and is not

Impulse is a tool for reflection. It shows a person a pattern in their own answers. It has not been validated against real marriages and it does not predict how any marriage will turn out. Research on 11,196 couples (Joel et al., 2020) found that a person's own traits explain only about a fifth of relationship quality, which sets a ceiling on what any instrument of this kind could do.

## How the data works

Two layers:

1. **Cloud** — a finished reading is sent at once to a **Cloud Firestore** database (project `impulse-e6a58`), so the admin dashboard sees readings from every visitor, on any device. It is sent before anything else happens, so it still arrives from browsers that block local storage, and it is sent with `keepalive`, so it still goes if the tab is closing. In the 3D world it is sent the moment the last question is answered.
2. **Outbox** — if sending fails, the reading waits in the visitor's browser and is sent automatically on their next visit, or as soon as the connection returns. The reader is told plainly whether the reading was sent or is waiting.
3. **Local** — a copy is also kept in the visitor's own browser.
4. **Optional relationship history (v3.1)** — the Threshold asks three optional questions: serious relationships before now, the longest one, and whether the person has been in love before. Each has "Prefer not to say", and tapping a chosen answer again clears it. They are saved in the reading as `hist` for research only. They are never scored and never change the reading. Nothing about sexual history is asked. The idea comes from Dussault, Hojjat & Boone (2013), who found that relationship history changed how gender related to courtship behaviour.
5. **PDF copy for the reader** — as soon as the reading is complete, a PDF of the full reading is made in the reader's own browser and downloaded automatically (no button to press; it is not sent anywhere). Each page is drawn on a canvas, so names in any script print correctly. A "Download the PDF again" button is there in case the browser blocked the first download.

`admin.html` reads every page of the cloud archive and merges it with its own browser's copy, de-duplicating by record id. It renews its sign-in automatically (Firebase tokens last an hour), escapes all submitted text, and skips any malformed document instead of failing; the header says how many were skipped. Demo profiles made with **Seed demo data** are hidden unless **Show demo data** is pressed, and **Remove demo data** clears them. A **View** column shows whether each reading was finished in the 3D world or the Questions view. **Refresh** re-pulls from the cloud; **Export / Import JSON** moves an archive between machines.

### Security model

| Who | Can do |
|---|---|
| Any visitor | Submit a reading (`create`), only in the shape the survey makes |
| Signed-in admin only | Read the archive |
| Nobody | Edit or delete a reading |

Enforced by Firestore rules on the server — not by the page. Reading the archive requires a Firebase Authentication sign-in, so the data is not exposed even to someone who reads the page source or calls the database directly.

The admin login lives at `admin.html`. The session lasts until the tab is closed.

> The Firebase Web API key is visible in the page source. That is normal and expected for Firebase web apps — it identifies the project, it does not grant access. The security rules are what protect the data.

### Re-pointing this at your own Firebase project

1. [console.firebase.google.com](https://console.firebase.google.com) → create a project → **Firestore Database → Create database**.
2. **Authentication → Sign-in method → Email/Password → Enable**, then **Users → Add user** for your admin account.
3. **Project settings → General → Your apps → Web** to get the Project ID and Web API key.
4. In `index.html` and `admin.html`, set `CLOUD={projectId:'…',apiKey:'…'}`; in `admin.html` also set `ADMIN_UID` to the UID shown in the Users tab.
5. Publish the rules in `firestore.rules` under **Firestore → Rules**, with your own admin UID in place of the one there. They accept only well-shaped readings and let only the admin read them.

## Publish on GitHub Pages

1. Create a new repository on GitHub (e.g. `impulse`), public.
2. Upload everything in this folder (drag-and-drop works on github.com → "uploading an existing file"). Include `.nojekyll`.
3. Repository → **Settings → Pages** → Source: *Deploy from a branch* → Branch: `main`, folder `/ (root)` → Save.
4. Wait a minute. Your site is live at `https://<your-username>.github.io/impulse/`.

## Credits

Built from scratch — engine, scenarios, design and every 3D room. No frameworks; the only library is three.js for the 3D version, plus Google Fonts.
