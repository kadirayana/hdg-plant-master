/**
 * Coating & quality model.
 *
 * Alloy layer (Γ + δ + ζ), µm:
 *     d_alloy = A · f(T) · t_r^n
 *     A    = 34 + 2·min(t_steel, 25)                       (thick steel holds heat → more growth)
 *     n    = 0.5 (parabolic, diffusion-controlled)  ·  0.9 Sandelin peak without Ni  ·  0.8 hyper-Sandelin
 *     f(T) = exp((T − 450)/60)  normal steel        ·  exp((T − 450)/18)  reactive steel
 *     t_r  = reaction minutes at mid-height + post-withdrawal growth while air cooling (thick parts)
 *
 * Free-zinc layer (η), µm – Landau–Levich drag-out for a withdrawn plate, calibrated ×2:
 *     h = 2 · 0.94 · (μ·v)^(2/3) / (σ^(1/6) · (ρ·g)^(1/2))
 *     μ rises when the bath is cold; Bi improves drainage (empirical factor); vibration sheds excess;
 *     reactive steel consumes η.
 *
 * Surface-prep score (0..1):
 *     S = (1 − oil)·(1 − scale)·flux·(1 − fluxBurn)·(Al > 0.007 % ? 0.85 : 1)
 *     bare area % = max(0, 0.95 − S) · 60      → ISO 1461 allows repair up to 0.5 % of the surface.
 */
import type { Defect, CauseCode, SteelPart } from './types.ts';
import type { DipOutcome } from './kettle.ts';
import { ZINC, sandelin, iso1461, astmA123 } from './standards.ts';
import type { ThicknessRequirement, SandelinClass } from './standards.ts';
import { createRng } from './rng.ts';

export interface CoatingResult {
  alloyUm: number;
  etaUm: number;
  totalUm: number;
  phases: { gamma: number; delta: number; zeta: number; eta: number };
  appearance: 'spangled' | 'bright' | 'matte';
  sandelin: { siEq: number; cls: SandelinClass };
  reactive: boolean;
  prepScore: number;
  defects: Defect[];
  zinc: { coatingKg: number; dripKg: number; drossKg: number; ashKg: number; totalKg: number; pickupPct: number };
  scrapped: boolean;
}

const clamp = (v: number, a: number, b: number): number => Math.max(a, Math.min(b, v));

/**
 * Free-zinc film in µm for withdrawal speed v (m/min).
 * Landau–Levich gives the entrained film; bismuth is applied as an empirical drainage
 * factor (it improves run-off of excess zinc in practice), not through σ – in pure
 * Landau–Levich a lower surface tension would *thicken* the film.
 */
export function etaFilmUm(vMpm: number, bathC: number, biPct: number): number {
  const v = vMpm / 60;
  const mu = ZINC.viscosityPaS * Math.exp((450 - bathC) * 0.012);
  const h = 0.94 * Math.pow(mu * v, 2 / 3) / (Math.pow(ZINC.surfaceTensionNm, 1 / 6) * Math.sqrt(ZINC.density * 9.81));
  const biDrainage = 1 - Math.min(0.15, 1.5 * Math.max(0, biPct));
  return 2 * h * 1e6 * biDrainage;
}

export function computeCoating(o: DipOutcome, quench: 'water' | 'air' = 'water'): CoatingResult {
  const { part, surface: s, kettle: k, controls: c } = o;
  const sd = sandelin(part.si, part.p);
  const niOk = k.ni >= 0.035;
  const reactive = (sd.cls === 'peak' && !niOk) || sd.cls === 'hyper';
  const defects: Defect[] = [];
  const add = (d: Defect): void => { defects.push(d); };

  if (o.blowout) {
    add({ code: 'blowout', severity: 'critical', cause: 'venting' });
    return { alloyUm: 0, etaUm: 0, totalUm: 0, phases: { gamma: 0, delta: 0, zeta: 0, eta: 0 }, appearance: 'matte', sandelin: sd, reactive, prepScore: 0, defects, zinc: { coatingKg: 0, dripKg: 0, drossKg: 0, ashKg: 0, totalKg: 0, pickupPct: 0 }, scrapped: true };
  }

  // ---- alloy layer ----
  const t = part.thicknessMm;
  let A = 34 + 2 * Math.min(t, 25), n = 0.5, tSens = 60;
  if (sd.cls === 'peak') { if (niOk) { A *= 1.1; n = 0.55; } else { A *= 1.6; n = 0.9; tSens = 18; } }
  if (sd.cls === 'sebisty') { A *= 1.1; n = 0.55; }
  if (sd.cls === 'hyper') { A *= 1 + (sd.siEq - 0.25) * 3; n = 0.8; tSens = 18; }
  const postMin = (quench === 'air' ? 3 : o.controls.quenchDelayS / 60) * Math.min(1, t / 15) * 0.5;
  const tr = Math.max(0, o.reactionMin + postMin);
  const alloy = A * Math.exp((o.bathC - 450) / tSens) * Math.pow(tr, n) * (s.blasted ? 1.15 : 1) * (s.baseMetalLossUm > 8 ? 1.08 : 1);

  // ---- free zinc (η) ----
  let eta = etaFilmUm(c.withdrawSpeedMpm, o.bathC, k.bi) * (1 - 0.3 * clamp(c.vibration, 0, 1));
  if (c.drainAngleDeg < 10) eta *= 1.4;
  if (reactive) eta *= 0.15;
  const airConsume = (quench === 'air' ? 3 : c.quenchDelayS / 60) * (t / 15) * 4;
  eta = Math.max(0, eta - airConsume);
  const total = alloy + eta;
  const phases = { gamma: alloy * 0.04, delta: alloy * (reactive ? 0.2 : 0.38), zeta: alloy * (reactive ? 0.76 : 0.58), eta };

  // ---- surface preparation → bare spots ----
  const fOil = 1 - s.oil, fScale = 1 - s.scale, fFlux = s.flux, fBurn = 1 - s.fluxBurn, fAl = k.al > 0.007 ? 0.85 : 1;
  const prep = fOil * fScale * fFlux * fBurn * fAl;
  const bare = Math.max(0, 0.95 - prep) * 60;
  if (bare > 0.01) {
    const factors: Array<[CauseCode, number]> = [['degreasing', fOil], [s.paint || part.surface.scaleType === 'laserOxide' ? 'blasting' : 'pickling', fScale], ['fluxing', fFlux], ['drying', fBurn], ['aluminium', fAl]];
    const cause = factors.sort((a, b) => a[1] - b[1])[0][0];
    add({ code: 'bareSpots', severity: bare > 0.5 ? 'critical' : bare > 0.05 ? 'major' : 'minor', cause, areaPct: +bare.toFixed(2) });
  }
  if (o.spatter) add({ code: 'spatter', severity: 'major', cause: 'drying' });
  if (part.hollow && o.ventScore < 1) add({ code: 'airTrap', severity: 'major', cause: 'venting' });
  else if (part.hollow && c.entryAngleDeg < 5) add({ code: 'airTrap', severity: 'minor', cause: 'entry' });
  if (o.ashAtWithdraw > 0.25) add({ code: 'ashInclusion', severity: o.ashAtWithdraw > 0.6 ? 'major' : 'minor', cause: 'skimming' });
  if (k.drossT > k.capacityT * 0.012) add({ code: 'drossPimples', severity: 'minor', cause: 'dross' });
  if (c.withdrawSpeedMpm > 2.5 || c.drainAngleDeg < 10 || o.bathC < 440) add({ code: 'runsIcicles', severity: 'minor', cause: o.bathC < 440 ? 'temperature' : 'withdrawal' });
  if (eta < 5) add({ code: 'dullGrey', severity: 'minor', cause: 'steelChemistry' });
  if (total > 250 || (reactive && alloy > 200)) add({ code: 'flaking', severity: 'critical', cause: 'steelChemistry' });
  if (s.hydrogenRisk > 0.3) add({ code: 'hydrogenEmbrittlement', severity: 'critical', cause: 'overPickling' });
  if (s.baseMetalLossUm > 8) add({ code: 'roughSurface', severity: 'minor', cause: 'overPickling' });
  if (quench === 'water' && !s.passivated) add({ code: 'whiteRust', severity: 'minor', cause: 'passivation' });
  if (part.thicknessMm / part.minThicknessMm >= 3 && o.entryTimeS > 30) add({ code: 'warpage', severity: 'major', cause: 'entry' });

  // ---- zinc balance (kg) ----
  const coatingKg = part.areaM2 * total * 7.14 / 1000;
  const dripKg = part.areaM2 * eta * 7.14 / 1000 * (defects.some(d => d.code === 'runsIcicles') ? 0.6 : 0.15);
  const drossKg = part.massKg / 1000 * (2.2 + s.fluxFe * 1.4 + Math.max(0, o.bathC - 455) * 0.45);
  const ashKg = part.massKg / 1000 * (6 + o.ashAtWithdraw * 6) * (k.al >= 0.002 && k.al <= 0.006 ? 0.8 : 1);
  const totalKg = coatingKg + dripKg + drossKg + ashKg;

  return {
    alloyUm: alloy, etaUm: eta, totalUm: total, phases,
    appearance: eta < 5 ? 'matte' : k.bi < 0.02 && eta > 12 ? 'spangled' : 'bright',
    sandelin: sd, reactive, prepScore: prep, defects,
    zinc: { coatingKg, dripKg, drossKg, ashKg, totalKg, pickupPct: totalKg / part.massKg * 100 },
    scrapped: false
  };
}

/** Fettling: grinders/files remove drips, spikes and loose (minor) ash. Embedded ash stays. Returns minutes spent. */
export function fettle(r: CoatingResult): number {
  const removable = (d: Defect): boolean => d.code === 'runsIcicles' || (d.code === 'ashInclusion' && d.severity === 'minor');
  const n = r.defects.filter(removable).length;
  r.defects = r.defects.filter(d => !removable(d));
  return 4 + n * 6;
}

export interface Inspection {
  readings: number[];
  meanUm: number;
  minUm: number;
  iso: ThicknessRequirement & { pass: boolean };
  astm?: ThicknessRequirement & { pass: boolean };
  passed: boolean;
  /** 0..100 */
  score: number;
  stars: 0 | 1 | 2 | 3;
}

/** Magnetic gauge readings (ISO 2178) + visual scan → accept / reject. */
export function inspect(r: CoatingResult, part: SteelPart, seed = 1): Inspection {
  const rng = createRng(seed);
  const cv = r.reactive ? 0.14 : 0.07;
  const bare = r.defects.find(d => d.code === 'bareSpots');
  const bareReadings = bare ? Math.min(3, Math.ceil((bare.areaPct ?? 0) / 4)) : 0;
  const readings = Array.from({ length: 10 }, (_, i) => i < bareReadings ? Math.round(rng.next() * 8) : Math.max(5, Math.round(r.totalUm * (1 + rng.normal(0, cv)))));
  for (let i = readings.length - 1; i > 0; i--) { const j = Math.floor(rng.next() * (i + 1)); [readings[i], readings[j]] = [readings[j], readings[i]]; }
  const meanUm = readings.reduce((a, b) => a + b, 0) / readings.length, minUm = Math.min(...readings);
  const isoReq = iso1461(part.thicknessMm, part.centrifuged, part.threadDiameterMm);
  const iso = { ...isoReq, pass: meanUm >= isoReq.meanMinUm && minUm >= isoReq.localMinUm };
  const astmCat = part.category === 'pipe' ? 'pipe' : part.category === 'structural' || part.category === 'frame' || part.category === 'guardrail' ? 'structural' : null;
  const astm = astmCat ? (() => { const q = astmA123(astmCat, part.thicknessMm); return { ...q, pass: meanUm >= q.meanMinUm && minUm >= q.localMinUm }; })() : undefined;
  if (!iso.pass && !r.scrapped && !r.defects.some(d => d.code === 'thinCoating')) r.defects.push({ code: 'thinCoating', severity: 'critical', cause: meanUm < isoReq.meanMinUm * 0.8 ? 'dwell' : 'temperature' });
  const crit = r.defects.some(d => d.severity === 'critical');
  const passed = iso.pass && !crit && !r.scrapped;
  const pen = r.defects.reduce((a, d) => a + (d.severity === 'critical' ? 40 : d.severity === 'major' ? 15 : 5), 0);
  const score = r.scrapped ? 0 : clamp(100 - pen, 0, 100);
  const stars: Inspection['stars'] = !passed ? (score >= 40 ? 1 : 0) : score >= 95 ? 3 : score >= 80 ? 2 : 1;
  return { readings, meanUm, minUm, iso, astm, passed, score, stars };
}
