/**
 * Pre-treatment tank physics: hoist immersion, immersion timer and treatment dose.
 *
 * Model
 * -----
 *  submerged fraction  f(t) = clamp(depth(t) / partHeight, 0, 1)
 *  treatment rate      k    = k_conc · k_temp(Arrhenius) · k_contamination      (1.0 = reference bath)
 *  dose (minutes)      D    = ∫ k · wet(t) dt / 60     – tracked separately for the bottom
 *                                                      (wet first, longest) and the top of the part.
 *  surface response    x_remaining = x_0 · exp(−D / τ)  – first-order removal, τ per soil type.
 *
 * The top of the part always gets the smallest dose, so it governs the result.
 * The bottom–top dose ratio is exposed as "uniformity" for the UI.
 */
import type { SteelPart, SurfaceCondition, ScaleType } from './types.ts';

export type TankKind = 'degrease' | 'rinse' | 'pickle' | 'flux' | 'dry' | 'quench';

export interface TankConfig {
  kind: TankKind;
  tempC: number;
  /** degrease: g/L concentrate · pickle: free acid g/L · flux: total salts g/L */
  conc: number;
  /** degrease: oil g/L · pickle / flux: Fe g/L · rinse: µS/cm ÷ 1000 */
  contaminant: number;
  /** pickling inhibitor dosage 0..1 */
  inhibitor?: number;
  acid?: 'HCl' | 'H2SO4';
  /** flux density °Bé and pH */
  densityBe?: number;
  pH?: number;
  /** quench tank contains a chromium-free passivation agent */
  passivation?: boolean;
}

const R = 8.314;
export const arrhenius = (tempC: number, eaKJ: number, refC: number): number =>
  Math.exp(-(eaKJ * 1000 / R) * (1 / (tempC + 273.15) - 1 / (refC + 273.15)));
const clamp = (v: number, a: number, b: number): number => Math.max(a, Math.min(b, v));

/** Rate multiplier of a bath relative to its reference operating point (1.0). */
export function treatmentRate(t: TankConfig): number {
  switch (t.kind) {
    case 'degrease':
      return Math.pow(Math.max(t.conc, 0) / 40, 0.7) * arrhenius(t.tempC, 30, 70) * (1 - Math.min(0.8, t.contaminant / 15));
    case 'pickle':
      if (t.acid === 'H2SO4') return Math.pow(Math.max(t.conc, 0) / 150, 0.8) * arrhenius(t.tempC, 55, 70) * (t.contaminant <= 80 ? 1 : Math.max(0.15, 1 - (t.contaminant - 80) / 50));
      return Math.pow(Math.max(t.conc, 0) / 120, 0.8) * arrhenius(t.tempC, 45, 22) * (t.contaminant <= 120 ? 1 : Math.max(0.15, 1 - (t.contaminant - 120) / 60));
    case 'flux': {
      const be = t.densityBe ?? 15, ph = t.pH ?? 4.5;
      const fBe = be < 12 ? 1 - (12 - be) * 0.08 : be > 18 ? 1 - (be - 18) * 0.04 : 1;
      const fPh = ph < 4.2 ? 1 - (4.2 - ph) * 0.4 : ph > 4.8 ? 1 - (ph - 4.8) * 0.25 : 1;
      return clamp(fBe * fPh * arrhenius(t.tempC, 20, 60), 0.05, 1.3);
    }
    case 'dry': return Math.max(0, (t.tempC - 30) / 70);
    default: return 1;
  }
}

export type DipPhase = 'idle' | 'lowering' | 'immersed' | 'raising' | 'draining' | 'done';

export interface HoistSpec {
  /** m/s */
  lowerSpeed: number;
  raiseSpeed: number;
  /** drip time over the tank after lifting, s */
  drainS: number;
}
export const DEFAULT_HOIST: HoistSpec = { lowerSpeed: 0.15, raiseSpeed: 0.12, drainS: 20 };

/**
 * One dip of a jig into one tank, advanced with step(dt).
 * Doubles as the in-game immersion timer: `fullImmersionS` is what the
 * diegetic tank gauge shows; `doseBottomMin` / `doseTopMin` feed the chemistry.
 */
export class TankDip {
  readonly tank: TankConfig;
  readonly heightM: number;
  readonly hoist: HoistSpec;
  readonly rate: number;
  phase: DipPhase = 'idle';
  /** depth of the part's bottom below the liquid surface, m (negative = above) */
  depthM = -0.3;
  elapsedS = 0;
  fullImmersionS = 0;
  doseBottomMin = 0;
  doseTopMin = 0;
  private drainLeft = 0;

  constructor(tank: TankConfig, part: Pick<SteelPart, 'heightM'>, hoist: HoistSpec = DEFAULT_HOIST) {
    this.tank = tank; this.heightM = part.heightM; this.hoist = hoist; this.rate = treatmentRate(tank);
  }

  get submergedFraction(): number { return clamp(this.depthM / this.heightM, 0, 1); }
  /** 0..1 – top dose / bottom dose; low values mean an uneven treatment */
  get uniformity(): number { return this.doseBottomMin > 0 ? this.doseTopMin / this.doseBottomMin : 1; }

  start(): void { if (this.phase === 'idle') this.phase = 'lowering'; }
  /** Player releases the hoist button / timer runs out. */
  raise(): void { if (this.phase === 'lowering' || this.phase === 'immersed') this.phase = 'raising'; }

  step(dt: number): void {
    if (this.phase === 'idle' || this.phase === 'done') return;
    this.elapsedS += dt;
    const target = this.heightM + 0.2;
    if (this.phase === 'lowering') { this.depthM = Math.min(target, this.depthM + this.hoist.lowerSpeed * dt); if (this.depthM >= target) this.phase = 'immersed'; }
    else if (this.phase === 'raising') { this.depthM -= this.hoist.raiseSpeed * dt; if (this.depthM <= -0.3) { this.depthM = -0.3; this.phase = 'draining'; this.drainLeft = this.hoist.drainS; } }
    else if (this.phase === 'draining') { this.drainLeft -= dt; if (this.drainLeft <= 0) this.phase = 'done'; }
    const k = this.rate * dt / 60;
    if (this.depthM > 0) this.doseBottomMin += k;
    if (this.depthM >= this.heightM) { this.doseTopMin += k; this.fullImmersionS += dt; }
  }

  /** Convenience for tests / auto-cranes: hold fully immersed for holdS seconds. */
  runFor(holdS: number, dt = 0.5): this {
    this.start();
    while (this.phase === 'lowering') this.step(dt);
    for (let t = 0; t < holdS; t += dt) this.step(dt);
    this.raise();
    while (this.phase !== 'done') this.step(dt);
    return this;
  }
}

/** Time constant (minutes at reference rate) for removing each oxide type. */
export const SCALE_TAU: Record<ScaleType, number> = { light: 3, rust: 7, millscale: 10, laserOxide: 30 };

export function initialSurface(part: SteelPart): SurfaceCondition {
  return {
    oil: part.surface.oil, scale: part.surface.scale, paint: part.surface.paint, flux: 0, moisture: 0, fluxBurn: 0,
    acidCarry: 0, fluxFe: 0, baseMetalLossUm: 0, hydrogenRisk: 0, passivated: false, blasted: false
  };
}

/** Abrasive blasting removes everything acid cannot (paint, slag, laser oxide). */
export function blast(s: SurfaceCondition): SurfaceCondition {
  return { ...s, paint: false, scale: s.scale * 0.05, oil: s.oil * 0.5, blasted: true };
}

/**
 * Apply a finished dip to the surface. Uses the TOP dose (worst case) for
 * removal, as the top of the part spends the least time in the bath.
 */
export function applyDip(prev: SurfaceCondition, dip: TankDip, part: SteelPart): SurfaceCondition {
  const s: SurfaceCondition = { ...prev };
  const D = dip.doseTopMin, t = dip.tank;
  switch (t.kind) {
    case 'degrease':
      s.oil = prev.oil * Math.exp(-D / 3);
      s.moisture = 1;
      break;
    case 'rinse':
      s.acidCarry = prev.acidCarry * Math.exp(-D / 0.25);
      s.moisture = 1;
      break;
    case 'pickle': {
      // grease shields the oxide from the acid; paint is untouched
      const eff = D * (1 - 0.85 * prev.oil);
      const tau = SCALE_TAU[part.surface.scaleType] * (prev.blasted ? 0.3 : 1);
      s.scale = prev.paint ? Math.max(prev.scale, 0.6) : prev.scale * Math.exp(-eff / tau);
      const over = Math.max(0, eff - 3 * tau) / tau;          // dose beyond ~95 % removal
      const inh = t.inhibitor ?? 0;
      s.baseMetalLossUm = prev.baseMetalLossUm + over * 6 * (1 - 0.9 * inh);
      const susceptible = part.tensileMPa >= 1000 ? 1 : 0.05;
      s.hydrogenRisk = clamp(prev.hydrogenRisk + over * 0.08 * (1 - 0.9 * inh) * susceptible, 0, 1);
      s.acidCarry = 1;
      s.moisture = 1;
      break;
    }
    case 'flux': {
      // film quality only – oil / scale / paint are accounted for separately in the prep score
      s.flux = (1 - Math.exp(-D / 0.4)) * (1 - 0.3 * prev.acidCarry);
      s.fluxFe = t.contaminant;
      s.moisture = 1;
      break;
    }
    case 'dry': {
      const minutes = dip.fullImmersionS / 60;
      s.moisture = prev.moisture * Math.exp(-D * 1.6);
      if (t.tempC > 130) s.fluxBurn = clamp(prev.fluxBurn + (t.tempC - 130) * 0.02 * minutes, 0, 1);
      break;
    }
    case 'quench':
      s.passivated = !!t.passivation;
      break;
  }
  return s;
}
