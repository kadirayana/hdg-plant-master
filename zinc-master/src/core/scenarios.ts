/**
 * Sample parts, a reference pre-treatment line and a one-call "run the whole line"
 * helper. Used by the CLI demo, the web prototype and the tests.
 */
import type { SteelPart, KettleState, SurfaceCondition } from './types.ts';
import { TankDip, applyDip, initialSurface, blast } from './tank.ts';
import type { TankConfig } from './tank.ts';
import { KettleDip, DEFAULT_CONTROLS } from './kettle.ts';
import type { DipControls } from './kettle.ts';
import { computeCoating, fettle, inspect } from './coating.ts';
import type { CoatingResult, Inspection } from './coating.ts';
import { PartLifecycle } from './lifecycle.ts';
import type { PartState } from './lifecycle.ts';

const base = { centrifuged: false, tensileMPa: 510, surface: { oil: 0.3, scale: 1, scaleType: 'millscale', paint: false } } as const;

export const PARTS: Record<string, SteelPart> = {
  ibeam: { ...base, surface: { ...base.surface }, id: 'P-IB', kind: 'ibeam', category: 'structural', thicknessMm: 10.7, minThicknessMm: 7.1, heightM: 1.4, massKg: 1270, areaM2: 29, si: 0.012, p: 0.006 },
  tube: { ...base, surface: { ...base.surface, oil: 0.5, scaleType: 'rust' }, id: 'P-TB', kind: 'tube', category: 'pipe', thicknessMm: 5, minThicknessMm: 5, heightM: 2, massKg: 410, areaM2: 26, si: 0.015, p: 0.004, hollow: { outerDiameterMm: 114, vents: [] } },
  reactivePlate: { ...base, surface: { ...base.surface }, id: 'P-RP', kind: 'reactivePlate', category: 'structural', thicknessMm: 20, minThicknessMm: 20, heightM: 1.2, massKg: 1500, areaM2: 19, si: 0.06, p: 0.012 }
};

/** Reference line at its design operating point. */
export const LINE: Array<{ stage: PartState; tank: TankConfig; holdS: number }> = [
  { stage: 'DEGREASED', tank: { kind: 'degrease', tempC: 70, conc: 40, contaminant: 2 }, holdS: 600 },
  { stage: 'RINSED_1', tank: { kind: 'rinse', tempC: 20, conc: 0, contaminant: 0 }, holdS: 60 },
  { stage: 'PICKLED', tank: { kind: 'pickle', tempC: 22, conc: 130, contaminant: 40, inhibitor: 0.8, acid: 'HCl' }, holdS: 2400 },
  { stage: 'RINSED_2', tank: { kind: 'rinse', tempC: 20, conc: 0, contaminant: 0 }, holdS: 60 },
  { stage: 'FLUXED', tank: { kind: 'flux', tempC: 60, conc: 280, contaminant: 1, densityBe: 15, pH: 4.5 }, holdS: 120 },
  { stage: 'DRIED', tank: { kind: 'dry', tempC: 100, conc: 0, contaminant: 0 }, holdS: 180 }
];

export const KETTLE: KettleState = { tempC: 450, ni: 0.05, al: 0.004, bi: 0.07, drossT: 1, capacityT: 350, ash: 0.4 };

export interface RunOptions {
  /** stages the player skipped */
  skip?: PartState[];
  /** override hold times per stage, s */
  hold?: Partial<Record<PartState, number>>;
  blast?: boolean;
  kettle?: Partial<KettleState>;
  controls?: Partial<DipControls>;
  /** dwell as a multiple of the recommended dwell (1 = withdraw when boiling stops) */
  dwellFactor?: number;
  skim?: boolean;
  passivation?: boolean;
  fettle?: boolean;
  seed?: number;
}

export interface RunResult { lifecycle: PartLifecycle; surface: SurfaceCondition; dip: KettleDip; coating: CoatingResult; inspection: Inspection }

export function runLine(part: SteelPart, opt: RunOptions = {}): RunResult {
  const lc = new PartLifecycle();
  let t = 0;
  let s = initialSurface(part);
  lc.transition('PREPPED', t);
  if (opt.blast) s = blast(s);
  for (const step of LINE) {
    if (opt.skip?.includes(step.stage)) continue;
    const dip = new TankDip(step.tank, part).runFor(opt.hold?.[step.stage] ?? step.holdS);
    s = applyDip(s, dip, part);
    t += dip.elapsedS;
    lc.transition(step.stage, t);
  }
  const kd = new KettleDip(part, s, { ...KETTLE, ...opt.kettle }, { ...DEFAULT_CONTROLS, ...opt.controls });
  const o = kd.runAuto(kd.recommendedDwellS * (opt.dwellFactor ?? 1), { skimBeforeWithdraw: opt.skim ?? true });
  t += kd.t;
  lc.transition('GALVANIZED', t);
  if (o.blowout) {
    lc.transition('BLOWN_OUT', t);
    const coating = computeCoating(o);
    return { lifecycle: lc, surface: s, dip: kd, coating, inspection: inspect(coating, part, opt.seed ?? 1) };
  }
  const quenched = { ...o, surface: { ...o.surface, passivated: opt.passivation ?? true } };
  lc.transition('QUENCHED', t += 60);
  const coating = computeCoating(quenched, 'water');
  if (opt.fettle ?? true) { t += fettle(coating) * 60; lc.transition('FETTLED', t); }
  const inspection = inspect(coating, part, opt.seed ?? 1);
  lc.transition('INSPECTED', t += 300);
  lc.transition(inspection.passed ? 'DELIVERED' : 'REJECTED', t);
  return { lifecycle: lc, surface: s, dip: kd, coating, inspection };
}

/** Add a correctly sized vent at both ends of a hollow part (the receiving-stage drill task). */
export function withVents(part: SteelPart, diameterMm: number): SteelPart {
  if (!part.hollow) return part;
  return { ...part, hollow: { ...part.hollow, vents: [{ end: 'top', diameterMm }, { end: 'bottom', diameterMm }] } };
}
