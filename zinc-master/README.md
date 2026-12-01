# Zinc Master / Çinko Ustası

Starter kit for a bilingual (EN / TR) hot-dip galvanizing simulation game:

- an engine-agnostic TypeScript simulation core
- runtime-switchable localization
- a playable kettle-dip prototype

Design, architecture, formulas and the 4-week roadmap are in [docs/DESIGN.md](docs/DESIGN.md).

## Requirements

Node.js 22.18 or newer. Node runs the TypeScript files directly; there is no build step for the core, the demo or the tests.

## Run

```bash
npm install
```

```bash
npm test
```

```bash
npm run demo
```

`npm run demo` runs four jobs through the whole line and prints the QC report in English and Turkish. `npm run demo:tr` prints Turkish only.

### Web prototype

The bundled prototype is committed as `web/app.js`. Serve the folder over HTTP; ES modules do not load from `file://`.

```bash
npm run serve
```

Then open `http://localhost:8080`. After changing `src/`, rebuild the bundle:

```bash
npm run build:web
```

### Type-check

```bash
npm run typecheck
```

## Layout

```
src/core/      simulation core (pure TS, no DOM): lifecycle, tank, kettle, coating, standards
src/i18n/      createI18n() + dictionary loader
locales/       en.json, tr.json (identical key sets, enforced by tests)
src/demo/      CLI walkthrough
src/web/       kettle-dip prototype source → web/app.js
test/          node:test suites
docs/          DESIGN.md
```

Standards values (ISO 1461, ASTM A123, EN ISO 14713-2 vent guidance) are transcribed for gameplay. Verify them against the current editions before using the game for certified training.
