/**
 * Galvanizing kettle dip: entry, heat-up, dwell timer, skimming, withdrawal.
 *
 * Heat-up (lumped capacitance, half-thickness, both faces wetted):
 *     τ = ρ·c·(t/2) / h_eff          h_eff ≈ 800 W/m²K (zinc freezes on the cold steel first, then remelts)
 *     T_steel(t) = T_bath − (T_bath − T_0)·e^(−t/τ)
 * "Boiling" (flux salts decomposing) is proportional to the remaining temperature gap,
 * so it fades exactly when the steel reaches bath temperature – the visual cue for the
 * player to withdraw – plus a minimum Fe–Zn reaction time (MIN_REACTION_MIN) above 420 °C, during
 * which a faint residual boil remains.
 *
 * The Fe–Zn reaction runs while the steel is above 420 °C and submerged; it is tracked at the
 * mid-height of the part (enters at ½ of the entry time, leaves at ½ of the withdrawal time).
 */
import type { SteelPart, SurfaceCondition, KettleState } from './types.ts';
import { STEEL, requiredVentDiameterMm } from './standards.ts';

export interface DipControls {
  /** m/min – slow entry heats the first-entered end long before the last one (distortion) */
  entrySpeedMpm: number;
  /** degrees from horizontal – lets air and flux gas escape */
  entryAngleDeg: number;
  /** m/min – controls the free-zinc (η) film thickness */
  withdrawSpeedMpm: number;
  /** jig vibration 0..1 during withdrawal – sheds excess zinc */
  vibration: number;
  /** drainage angle of the jig, degrees */
  drainAngleDeg: number;
  /** seconds in air between leaving the kettle and the quench tank */
  quenchDelayS: number;
}
export const DEFAULT_CONTROLS: DipControls = { entrySpeedMpm: 4, entryAngleDeg: 12, withdrawSpeedMpm: 1.8, vibration: 0.3, drainAngleDeg: 12, quenchDelayS: 40 };

export type KettlePhase = 'ready' | 'entering' | 'dwelling' | 'withdrawing' | 'done' | 'blowout';

export const H_EFF = 800;
export const PREHEAT_C = 40;

/** Heat-up time constant in seconds for a section thickness in mm. */
export const heatTau = (thicknessMm: number): number => STEEL.density * STEEL.specificHeat * (thicknessMm / 2000) / H_EFF;
/** Minimum Fe–Zn reaction above 420 °C before withdrawal, minutes. */
export const MIN_REACTION_MIN = 1.5;
/** Dwell until the steel is within 5 K of the bath AND the minimum reaction time is met. */
export function recommendedDwellS(thicknessMm: number, bathC: number, startC = PREHEAT_C): number {
  const tau = heatTau(thicknessMm);
  const hot = tau * Math.log((bathC - startC) / 5);
  const reacting = tau * Math.log((bathC - startC) / Math.max(1, bathC - 420));
  return Math.max(hot, reacting + MIN_REACTION_MIN * 60);
}

/** Vent adequacy: 1 = meets guidance at both ends; < 0.25 = effectively sealed. */
export function ventScore(part: SteelPart): number {
  if (!part.hollow) return 1;
  const need = Math.PI * (requiredVentDiameterMm(part.hollow.outerDiameterMm) / 2) ** 2;
  const at = (end: 'top' | 'bottom'): number => part.hollow!.vents.filter(v => v.end === end).reduce((a, v) => a + Math.PI * (v.diameterMm / 2) ** 2, 0) / need;
  return Math.min(at('top'), at('bottom'), 1.5);
}

export interface DipEvent { atS: number; code: 'blowout' | 'spatter' | 'skim' | 'immersed' | 'withdrawStart' | 'done'; }

export interface DipOutcome {
  part: SteelPart;
  surface: SurfaceCondition;
  bathC: number;
  kettle: KettleState;
  controls: DipControls;
  /** time the part was fully immersed before withdrawal started, s */
  dwellS: number;
  recommendedDwellS: number;
  /** Fe–Zn reaction minutes at the part's mid-height */
  reactionMin: number;
  /** steel temperature at withdrawal start (mid-height), °C */
  steelTempAtWithdrawC: number;
  /** bath surface ash coverage when the part came out, 0..1 */
  ashAtWithdraw: number;
  entryTimeS: number;
  ventScore: number;
  blowout: boolean;
  spatter: boolean;
}

export class KettleDip {
  readonly part: SteelPart;
  readonly surface: SurfaceCondition;
  readonly kettle: KettleState;
  readonly controls: DipControls;
  readonly tau: number;
  readonly recommendedDwellS: number;
  readonly vents: number;
  phase: KettlePhase = 'ready';
  t = 0;
  immersed = 0;           // fraction of height below the zinc surface
  steelC = PREHEAT_C;     // mid-height steel temperature
  reactionMin = 0;
  dwellS = 0;
  entryTimeS = 0;
  ashAtWithdraw = 0;
  spatter = false;
  readonly events: DipEvent[] = [];
  private withdrawStartC = PREHEAT_C;

  constructor(part: SteelPart, surface: SurfaceCondition, kettle: KettleState, controls: DipControls = DEFAULT_CONTROLS) {
    this.part = part; this.surface = surface; this.kettle = { ...kettle }; this.controls = controls;
    this.tau = heatTau(part.thicknessMm);
    this.recommendedDwellS = recommendedDwellS(part.thicknessMm, kettle.tempC);
    this.vents = ventScore(part);
  }

  /** 0..1 – flux-gas "boil" on the surface; reaches 0 when the steel is within 5 K of the bath. */
  get boil(): number {
    if (this.immersed <= 0) return 0;
    const Tb = this.kettle.tempC, thermal = Math.max(0, (Tb - 5 - this.steelC) / (Tb - 5 - PREHEAT_C));
    const reacting = this.reactionMin < MIN_REACTION_MIN ? 0.06 * (1 - this.reactionMin / MIN_REACTION_MIN) : 0;
    return Math.max(thermal, reacting);
  }
  /** The player's withdraw cue: boiling has stopped (hot through AND minimum reaction met). */
  get readyToWithdraw(): boolean { return this.phase === 'dwelling' && this.steelC >= this.kettle.tempC - 5 && this.reactionMin >= MIN_REACTION_MIN; }
  /** Dwell timer the HUD shows (counts from full immersion). */
  get dwellTimerS(): number { return this.dwellS; }

  start(): void { if (this.phase === 'ready') { this.phase = 'entering'; if (this.surface.moisture > 0.08) { this.spatter = true; this.log('spatter'); } } }
  /** Skimming tool: clears zinc ash from the surface. */
  skim(): void { this.kettle.ash = 0; this.log('skim'); }
  withdraw(): void { if (this.phase === 'dwelling' || this.phase === 'entering') { this.phase = 'withdrawing'; this.ashAtWithdraw = this.kettle.ash; this.withdrawStartC = this.steelC; this.log('withdrawStart'); } }

  step(dt: number): void {
    if (this.phase === 'ready' || this.phase === 'done' || this.phase === 'blowout') return;
    this.t += dt;
    const h = this.part.heightM, Tb = this.kettle.tempC;
    if (this.phase === 'entering') {
      this.immersed = Math.min(1, this.immersed + this.controls.entrySpeedMpm / 60 / h * dt);
      this.entryTimeS += dt;
      if (this.part.hollow && this.vents < 0.25 && this.immersed >= 0.3) { this.phase = 'blowout'; this.log('blowout'); return; }
      if (this.immersed >= 1) { this.phase = 'dwelling'; this.log('immersed'); }
    } else if (this.phase === 'dwelling') {
      this.dwellS += dt;
    } else if (this.phase === 'withdrawing') {
      this.immersed = Math.max(0, this.immersed - this.controls.withdrawSpeedMpm / 60 / h * dt);
      if (this.immersed <= 0) { this.phase = 'done'; this.log('done'); }
    }
    // ash slowly re-forms on the bath surface (oxide + spent flux)
    this.kettle.ash = Math.min(1, this.kettle.ash + dt * 0.004);
    // mid-height point: submerged when more than half the part is below the surface
    if (this.immersed >= 0.5) {
      this.steelC = Tb - (Tb - this.steelC) * Math.exp(-dt / this.tau);
      if (this.steelC > 420) this.reactionMin += dt / 60;
    }
  }

  /** Run with a fixed dwell (auto crane / tests). Returns the outcome. */
  runAuto(dwellS: number, opts: { skimBeforeWithdraw?: boolean } = {}, dt = 0.25): DipOutcome {
    this.start();
    while (this.phase === 'entering') this.step(dt);
    while (this.phase === 'dwelling' && this.dwellS < dwellS) this.step(dt);
    if (opts.skimBeforeWithdraw ?? true) this.skim();
    this.withdraw();
    while (this.phase === 'withdrawing') this.step(dt);
    return this.outcome();
  }

  outcome(): DipOutcome {
    return {
      part: this.part, surface: this.surface, bathC: this.kettle.tempC, kettle: this.kettle, controls: this.controls,
      dwellS: this.dwellS, recommendedDwellS: this.recommendedDwellS, reactionMin: this.reactionMin,
      steelTempAtWithdrawC: this.withdrawStartC, ashAtWithdraw: this.ashAtWithdraw, entryTimeS: this.entryTimeS,
      ventScore: this.vents, blowout: this.phase === 'blowout', spatter: this.spatter
    };
  }

  private log(code: DipEvent['code']): void { this.events.push({ atS: this.t, code }); }
}
