# Zinc Master / Çinko Ustası – Design & Architecture

Hot-dip galvanizing simulation and factory management game, bilingual (EN / TR) from day one.
This document covers deliverables 1–4. Deliverable 5 (starter code) lives in `src/` and is described at the end.

---

## 1. Tech stack recommendation

**Recommendation: web-first TypeScript.** Use Vite + TypeScript, with Three.js (or React Three Fiber) for the 2.5D/3D line, Rapier (WASM) for crane and jig physics, and Web Audio (Howler.js) for sound. Keep the simulation core engine-agnostic: it is the code in `src/core/`.

| | **Web: TS + Three.js / R3F** | **Godot 4** | **Unity 6** |
|---|---|---|---|
| Deployment | Link in a browser. No install, works on locked-down training PCs and LMS portals. Itch.io and Steam (Electron/Tauri) later. | Native exports are excellent. Web export works for GDScript projects; C# projects could not export to web in Godot 4.x (check current status). | Native exports are excellent. WebGL builds are large (tens of MB) and slow to load. |
| Physics | Rapier WASM is good enough for the crane swing, chain sway and jig collisions. Fluids are faked in shaders. | Built-in 3D physics (Jolt available). | PhysX, the most mature option. |
| Shaders & VFX | GLSL / TSL. Zinc ripples, rust → pickled → spangle transitions and steam particles are all straightforward. | Visual and text shaders, good GPU particles. | Shader Graph + VFX Graph, the best tooling. |
| Localization | JSON dictionaries, runtime switch, Intl number formatting (done here). | CSV/PO translation server, solid. | Localization package, solid but heavier. |
| Team ramp-up | Largest hiring pool, fastest iteration (hot reload). | Small and free, GDScript is easy. | Biggest game-dev ecosystem; licence and seat costs. |
| Reuse of existing work | The existing HDG Plant Master game in this repo is already JS. | Port needed. | Port needed. |

**Why web for this audience:** engineering students, metallurgy enthusiasts and industrial training programs value a link that opens anywhere over console-grade graphics. Stylised 2.5D isometric with good shaders fits the brief and runs on integrated GPUs.

**Exit strategy:** `src/core/` is pure TypeScript with no DOM or engine imports, a fixed time step and a seeded RNG. If you later move to Unity or Godot for a Steam/console version, port the formulas 1:1 and use the 24 tests as the acceptance suite.

---

## 2. System architecture & state machine

### Layers

```mermaid
flowchart TB
  subgraph Presentation["Presentation (swappable)"]
    R[Three.js / Pixi scene<br/>shaders, particles] --- UI[HUD, radial menus,<br/>EN | TR toggle] --- AU[Audio]
  end
  subgraph Game["Game systems"]
    CT[Contracts & deadlines] --- EC[Economy: LME zinc,<br/>chemicals, gas] --- UP[Upgrades / tech tree] --- SF[Safety & ESG score]
  end
  subgraph Core["Simulation core (src/core, pure TS, tested)"]
    LC[PartLifecycle<br/>state machine] --> TK[TankDip<br/>immersion physics] --> KT[KettleDip<br/>heat-up, boil, skim] --> CO[Coating & defects] --> QC[Inspection<br/>ISO 1461 / ASTM A123]
  end
  I18N[i18n: en.json / tr.json]
  Presentation -->|commands| Game -->|commands| Core
  Core -->|events + state snapshots| Game -->|view models| Presentation
  I18N -.-> Presentation
```

- **Fixed time step.** The sim advances in 0.1–0.5 s ticks, decoupled from rendering, which interpolates. This keeps replays, saves and tests deterministic.
- **Commands in, events out.** The UI never mutates simulation state. It sends commands (`dip.start()`, `dip.skim()`, `dip.withdraw()`) and renders snapshots and events (`blowout`, `spatter`, `immersed` …).
- **Seeded RNG** (`rng.ts`) for gauge noise and procedural contracts, so a bug report can include a seed.
- **Save format:** plain JSON of part lifecycles, tank states, kettle state and economy. Every core type is serialisable data.

### Steel item lifecycle

```mermaid
stateDiagram-v2
  [*] --> RAW
  RAW --> PREPPED: vent/drain holes drilled, jigged
  PREPPED --> DEGREASED --> RINSED_1 --> PICKLED --> RINSED_2 --> FLUXED --> DRIED --> GALVANIZED
  GALVANIZED --> BLOWN_OUT: sealed hollow section
  GALVANIZED --> QUENCHED --> FETTLED --> INSPECTED
  INSPECTED --> DELIVERED: pass
  INSPECTED --> REJECTED: fail
  REJECTED --> STRIPPED: strip zinc in acid (rework)
  STRIPPED --> RINSED_2
  DELIVERED --> [*]
  BLOWN_OUT --> [*]
```

Implemented in `src/core/lifecycle.ts`:

- **Forward-only** along the line. Going backwards throws `TransitionError`, which is a programming error.
- **Skipping is allowed** for every stage except `GALVANIZED` and `INSPECTED`. A skip is a player mistake, not a code error. It is recorded in `lifecycle.skipped` and shows up later as a defect: skip drying → spatter, skip degreasing → bare spots blamed on oil.
- **Rework loop:** `REJECTED → STRIPPED → RINSED_2 → …`, counted in `reworkCount` for cost and reputation.

### Physics and quality formulas

All constants are gameplay-calibrated against typical plant practice and covered by tests. They are **not** certified engineering values.

| System | Model | Code |
|---|---|---|
| Hoist immersion | `f(t) = clamp(depth / partHeight, 0, 1)`. Bottom and top doses are integrated separately; the top gets the least, and `uniformity = top / bottom`. | `TankDip` |
| Bath activity | `k = (C/C_ref)^n · exp(−Ea/R · (1/T − 1/T_ref)) · contamination factor`. HCl: Ea 45 kJ/mol, T_ref 22 °C; Fe above 120 g/L kills the rate. Degreaser: Ea 30 kJ/mol, T_ref 70 °C. | `treatmentRate` |
| Soil / oxide removal | First order: `x = x₀ · e^(−D/τ)`. τ: light 3, rust 7, mill scale 10, laser oxide 30 min. Grease shields oxide: `D_eff = D · (1 − 0.85·oil)`. | `applyDip` |
| Over-pickling | Dose beyond 3τ eats base metal (µm). Hydrogen risk = `over · 0.08 · (1 − 0.9·inhibitor)`, applied fully only for steels ≥ 1000 MPa. | `applyDip` |
| Drying | `moisture = e^(−1.6·D)`, with D scaled by `(T − 30)/70`. Flux burns above 130 °C. | `applyDip` |
| Steel heat-up | Lumped capacitance: `τ = ρ·c·(t/2)/h_eff`, with h_eff = 800 W/m²K. `T(t) = T_b − (T_b − T₀)·e^(−t/τ)`. | `heatTau` |
| Boil & withdraw cue | Boil ∝ `(T_b − 5 − T)/(T_b − 5 − T₀)`, plus a faint residual until 1.5 min of Fe–Zn reaction above 420 °C. "Ready" = hot through **and** minimum reaction met. | `KettleDip.boil`, `readyToWithdraw` |
| Blowout / air trap | Vent adequacy = Σ vent area per end ÷ area required by section diameter (EN ISO 14713-2 style guidance). Below 0.25 → blowout once 30 % immersed; below 1 → air trap. | `ventScore` |
| Alloy layers Γ+δ+ζ | `d = A · f(T) · t_r^n`, with `A = 34 + 2·min(t, 25)`. Normal steel: n 0.5, f = `e^((T−450)/60)`. Sandelin peak without Ni: A·1.6, n 0.9, f = `e^((T−450)/18)`. Hyper-Sandelin: n 0.8. Ni ≥ 0.035 % tames the peak. | `computeCoating` |
| Free zinc η | Landau–Levich drag-out `h = 0.94·(μv)^(2/3) / (σ^(1/6)·(ρg)^(1/2))`, calibrated ×2. A cold bath raises μ; Bi improves drainage (empirical factor); vibration sheds 30 %; reactive steel consumes η → matte grey. | `etaFilmUm` |
| Bare spots | Prep score `S = (1−oil)·(1−scale)·flux·(1−burn)·(Al > 0.007 % ? 0.85 : 1)`. Bare area % = `max(0, 0.95 − S)·60`. Above 0.5 % → critical (beyond the ISO 1461 repair allowance). The cause is the weakest factor. | `computeCoating` |
| Other defects | Ash inclusion (no skim before withdrawal), dross pimples, runs/icicles (> 2.5 m/min, drain angle < 10° or bath < 440 °C), flaking (> 250 µm or reactive alloy > 200 µm), white rust (no passivation), warpage (thick/thin ≥ 3 and slow entry), spatter (wet steel). | `computeCoating` |
| Zinc balance | Coating kg = area × µm × 7.14 g/m²µm, plus drips, dross (2.2 + 1.4·flux Fe kg/t) and ash. Pick-up % feeds the economy. | `computeCoating` |
| QC | 10 magnetic gauge readings (CV 7 %, 14 % on reactive steel; bare spots read ≈ 0). ISO 1461 local and mean minimums; ASTM A123 grade and one grade lower for the individual minimum. Score and stars. | `inspect` |

---

## 3. Localization system

- `locales/en.json` and `locales/tr.json`: nested dictionaries with identical key sets. A test fails on any mismatch or empty string.
- Keys follow `domain.item[.field]`: `stages.pickle.name`, `defects.bareSpots`, `causes.degreasing`, `fixes.degreasing`, `glossary.dross.def`.
- `createI18n()` (`src/i18n/i18n.ts`) provides:
  - `t(key, params)` with `{param}` interpolation
  - `num()` (1.5 ↔ 1,5), `pct()` (2.5% ↔ %2,5) and `dec()` for decimals inside fixed strings
  - English fallback for missing keys
  - `setLocale()` with `onChange()` subscribers, so the UI re-renders in place without a restart; the prototype persists the choice
- **Rules for writers:**
  - Never concatenate translated fragments; use one key with parameters.
  - Never put units in code; use `units.*` (TR: `m/dk`, `sn`).
  - Turkish percentages put `%` before the number.
- **Terminology (as specified):** Pickling ↔ Asitle Dağlama · Fluxing ↔ Flakslama · Zinc ash ↔ Çinko Külü · Dross ↔ Mat (Cüruf) · White rust ↔ Beyaz Pas · Venting hole ↔ Hava Tahliye Deliği · Coating thickness ↔ Kaplama Kalınlığı (Mikron). Glossary entries also list common shop-floor aliases (dekapaj, dross, sert çinko) so either vocabulary is recognised.
- The in-game encyclopedia is `glossary.*`: 14 entries to start (term + science explanation per language).

---

## 4. MVP roadmap (4-week sprint plan)

Four weeks gets you to a **public web beta** of the core loop. "Full release" needs the post-MVP items below. That estimate assumes a small team: one or two developers, one artist, part-time domain QA.

| Week | Goal | Deliverables | Exit criteria |
|---|---|---|---|
| **1 · Graybox core** | Prove the loop is fun with boxes | Core sim + tests (**done in this repo**). Graybox scene: line of tanks, crane on a rail, the part as a box. Kettle-dip prototype (**done: `web/`**). EN/TR switch. | Dip one part start to finish in both languages; 24 tests green. |
| **2 · Full line** | Every stage interactive | Crane control (hold-to-lower, release-to-raise, sway via Rapier). Receiving stage: 2.5D part viewer with a drill tool for vent holes. Tank HUD gauges (temp, conc, Fe, timer). Bath consumption between batches. Fettling mini-task. QC tools: gauge-placement mini-game and visual scanner. | A new player completes 3 part types (I-beam, tube, guardrail) unaided. |
| **3 · Factory layer** | Reasons to keep playing | Procedural contracts (deadline, steel grade, required standard ISO 1461 / ASTM A123, penalty clause). Economy (zinc ingots at LME + premium, acid, flux, gas). Upgrades: bigger kettle, dual hoist, scrubber, neutralization, centrifuge. Safety streak & ESG score. Art pass: shaders (zinc ripples, rust → pickled → spangle), steam and acid vapour particles. Audio pass. | A 30-minute session has goals, money and visible plant growth. |
| **4 · Beta** | Shippable | Onboarding (first contract as tutorial). Balancing pass with a galvanizing engineer. TR/EN proofread by native speakers. Accessibility (key remap, colour-blind-safe defect markers, reduced motion). Save/load, telemetry (opt-in), performance budget on integrated GPUs. Web release + feedback form. | 10 external testers finish the tutorial; zero blocker bugs; load < 5 s. |

**Post-MVP:** campaign and career mode, multiple plants, spin (centrifuge) line gameplay, kettle maintenance and breach events, VR/Steam builds, instructor dashboard for training programs (scenario editor, exportable scores).

---

## 5. Starter code (deliverable 5)

| File | What it demonstrates |
|---|---|
| `src/core/tank.ts` | Dipping-tank physics: hoist lowering/raising, immersion timer, Arrhenius bath activity, dose → surface response |
| `src/core/kettle.ts` | Kettle dip: entry speed and angle, steel heat-up, boil cue, ash build-up and skimming, withdrawal, blowout |
| `src/core/coating.ts` | Coating-quality calculation: alloy growth, Landau–Levich η, defects with causes, zinc balance, ISO/ASTM inspection |
| `src/core/lifecycle.ts` | Steel item state machine |
| `src/core/standards.ts` | ISO 1461, ASTM A123, Sandelin, vent sizing tables |
| `src/i18n/` + `locales/` | Runtime TR/EN localization |
| `src/demo/cli.ts` | Four jobs through the whole line, printed in EN and TR |
| `src/web/main.ts` → `web/` | Playable kettle-dip prototype with a live EN/TR toggle |
| `test/` | 24 tests: physics behaviour, standards tables, state machine, dictionary parity |
