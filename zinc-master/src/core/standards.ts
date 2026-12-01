/**
 * Standards tables used by gameplay.
 *
 * Values are transcribed for gameplay purposes from EN ISO 1461 (Tables 3–4),
 * ASTM A123/A123M (Table 1) and EN ISO 14713-2 design guidance. Verify them
 * against the current editions with your QA lead before using the game for
 * certified training material.
 */

export interface ThicknessRequirement {
  standard: 'ISO 1461' | 'ASTM A123';
  /** human readable band, e.g. "> 6 mm" */
  band: string;
  /** minimum local thickness, µm (ISO) / one grade below average (ASTM) */
  localMinUm: number;
  /** minimum mean thickness, µm */
  meanMinUm: number;
}

/** EN ISO 1461 – Table 3 (articles not centrifuged) and Table 4 (centrifuged). */
export function iso1461(thicknessMm: number, centrifuged = false, threadDiameterMm?: number): ThicknessRequirement {
  const r = (band: string, localMinUm: number, meanMinUm: number): ThicknessRequirement => ({ standard: 'ISO 1461', band, localMinUm, meanMinUm });
  if (centrifuged) {
    if (threadDiameterMm !== undefined) {
      if (threadDiameterMm > 20) return r('thread Ø > 20 mm', 45, 55);
      if (threadDiameterMm > 6) return r('thread Ø 6–20 mm', 35, 45);
      return r('thread Ø < 6 mm', 20, 25);
    }
    return thicknessMm >= 3 ? r('≥ 3 mm', 45, 55) : r('< 3 mm', 35, 45);
  }
  if (thicknessMm > 6) return r('> 6 mm', 70, 85);
  if (thicknessMm > 3) return r('> 3 – ≤ 6 mm', 55, 70);
  if (thicknessMm >= 1.5) return r('≥ 1.5 – ≤ 3 mm', 45, 55);
  return r('< 1.5 mm', 35, 45);
}

/** ASTM A123 coating grades (µm). "One grade below" is used for the individual-specimen minimum. */
export const ASTM_GRADES = [35, 45, 50, 55, 60, 65, 75, 80, 85, 100] as const;

/** ASTM A123 Table 1 – structural shapes & plate, and pipe & tubing. */
export function astmA123(category: 'structural' | 'pipe', thicknessMm: number): ThicknessRequirement {
  const bands = ['< 1.6 mm', '1.6 – < 3.2 mm', '3.2 – 4.8 mm', '> 4.8 – < 6.4 mm', '≥ 6.4 mm'];
  const grades = category === 'structural' ? [45, 65, 75, 85, 100] : [45, 45, 75, 75, 75];
  const t = thicknessMm;
  const i = t < 1.6 ? 0 : t < 3.2 ? 1 : t <= 4.8 ? 2 : t < 6.4 ? 3 : 4;
  const grade = grades[i];
  const gi = (ASTM_GRADES as readonly number[]).indexOf(grade);
  return { standard: 'ASTM A123', band: bands[i], meanMinUm: grade, localMinUm: ASTM_GRADES[Math.max(0, gi - 1)] };
}

export type SandelinClass = 'hypo' | 'peak' | 'sebisty' | 'hyper';

/** Si equivalent (Si + 2.5·P) and the reactivity band it falls into. */
export function sandelin(si: number, p: number): { siEq: number; cls: SandelinClass } {
  const siEq = si + 2.5 * p;
  const cls: SandelinClass = siEq < 0.03 ? 'hypo' : siEq <= 0.12 ? 'peak' : siEq <= 0.25 ? 'sebisty' : 'hyper';
  return { siEq, cls };
}

/**
 * Minimum vent / drain hole diameter for a hollow section (one hole per end),
 * EN ISO 14713-2 style guidance. Tuned starting values for gameplay.
 */
export function requiredVentDiameterMm(outerDiameterMm: number): number {
  if (outerDiameterMm <= 25) return 10;
  if (outerDiameterMm <= 50) return 12;
  if (outerDiameterMm <= 100) return 16;
  if (outerDiameterMm <= 150) return 20;
  if (outerDiameterMm <= 200) return 25;
  return 30;
}

/** Physical constants for molten zinc near 450 °C. */
export const ZINC = { density: 6570, viscosityPaS: 3.5e-3, surfaceTensionNm: 0.78, meltingC: 419.5 } as const;
export const STEEL = { density: 7850, specificHeat: 600 } as const;
