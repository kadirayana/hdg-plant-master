/**
 * Shared domain types for the Zinc Master simulation core.
 * Pure data – no engine, DOM or framework dependencies, so the same core can
 * drive a web client (Three.js / Pixi), a Godot/Unity port reference, or tests.
 */

export type SteelCategory = 'structural' | 'pipe' | 'fastener' | 'frame' | 'guardrail';

/** What is on the steel when it arrives. Coverage values are 0..1 fractions of surface. */
export type ScaleType = 'light' | 'rust' | 'millscale' | 'laserOxide';

export interface IncomingSurface {
  /** oil / grease coverage, 0..1 */
  oil: number;
  /** oxide coverage (mill scale, rust), 0..1 */
  scale: number;
  scaleType: ScaleType;
  /** paint / marker / weld slag: acid cannot remove it, only blasting can */
  paint: boolean;
}

export interface Vent {
  /** which end of the hollow section, as hung on the jig */
  end: 'top' | 'bottom';
  diameterMm: number;
}

export interface HollowSection {
  outerDiameterMm: number;
  vents: Vent[];
}

export interface SteelPart {
  id: string;
  /** i18n key suffix, e.g. 'ibeam' -> parts.ibeam */
  kind: string;
  category: SteelCategory;
  /** governing (thickest) section thickness in mm – controls heat-up time */
  thicknessMm: number;
  /** thinnest section in mm – thin/thick mix drives warpage */
  minThicknessMm: number;
  /** vertical extent when hung on the jig, metres */
  heightM: number;
  massKg: number;
  /** coated surface area, m² */
  areaM2: number;
  /** steel chemistry, wt % (from the mill test certificate) */
  si: number;
  p: number;
  /** tensile strength, MPa (≥ 1000 MPa is susceptible to hydrogen embrittlement) */
  tensileMPa: number;
  centrifuged: boolean;
  threadDiameterMm?: number;
  hollow?: HollowSection;
  surface: IncomingSurface;
}

/** Surface condition carried from tank to tank. All fractions 0..1. */
export interface SurfaceCondition {
  oil: number;
  scale: number;
  paint: boolean;
  /** flux film coverage */
  flux: number;
  /** remaining water film */
  moisture: number;
  /** flux scorched in an over-hot dryer */
  fluxBurn: number;
  /** acid dragged forward (rinse quality) */
  acidCarry: number;
  /** iron carried into the kettle with the flux film, g/L equivalent */
  fluxFe: number;
  /** base metal eaten by over-pickling, µm */
  baseMetalLossUm: number;
  /** hydrogen embrittlement risk 0..1 */
  hydrogenRisk: number;
  passivated: boolean;
  blasted: boolean;
}

export interface KettleState {
  tempC: number;
  /** bath additions, wt % */
  ni: number;
  al: number;
  bi: number;
  /** bottom dross, tonnes */
  drossT: number;
  /** kettle working capacity, tonnes of zinc */
  capacityT: number;
  /** ash coverage of the bath surface 0..1 – grows over time, reset by skimming */
  ash: number;
}

export type Severity = 'minor' | 'major' | 'critical';

export type DefectCode =
  | 'bareSpots' | 'ashInclusion' | 'drossPimples' | 'runsIcicles' | 'dullGrey'
  | 'flaking' | 'whiteRust' | 'blowout' | 'airTrap' | 'spatter' | 'warpage'
  | 'hydrogenEmbrittlement' | 'roughSurface' | 'thinCoating';

export type CauseCode =
  | 'degreasing' | 'pickling' | 'blasting' | 'fluxing' | 'drying' | 'aluminium'
  | 'dross' | 'skimming' | 'withdrawal' | 'temperature' | 'steelChemistry'
  | 'venting' | 'passivation' | 'overPickling' | 'dwell' | 'entry';

export interface Defect {
  code: DefectCode;
  severity: Severity;
  cause: CauseCode;
  /** affected surface, % – where it makes sense */
  areaPct?: number;
}
