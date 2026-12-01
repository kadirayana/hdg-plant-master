/**
 * Steel item lifecycle – an explicit, data-driven state machine.
 *
 *   RAW → PREPPED → DEGREASED → RINSED_1 → PICKLED → RINSED_2 → FLUXED → DRIED
 *       → GALVANIZED → QUENCHED → FETTLED → INSPECTED → DELIVERED
 *                                              ↘ REJECTED → STRIPPED → RINSED_2 (rework loop)
 *   GALVANIZED can also end in BLOWN_OUT (trapped air / moisture, part scrapped).
 *
 * Players are allowed to skip stages – that is a gameplay mistake, not a code
 * error. Skips are recorded and later turned into defects by the coating model
 * (e.g. skipping DRIED → spatter; skipping PICKLED → bare spots).
 */

export const STATES = [
  'RAW', 'PREPPED', 'DEGREASED', 'RINSED_1', 'PICKLED', 'RINSED_2', 'FLUXED', 'DRIED',
  'GALVANIZED', 'QUENCHED', 'FETTLED', 'INSPECTED', 'DELIVERED', 'REJECTED', 'STRIPPED', 'BLOWN_OUT'
] as const;
export type PartState = (typeof STATES)[number];

/** Forward production order. Skipping is allowed only across these stages. */
const LINE: PartState[] = ['RAW', 'PREPPED', 'DEGREASED', 'RINSED_1', 'PICKLED', 'RINSED_2', 'FLUXED', 'DRIED', 'GALVANIZED', 'QUENCHED', 'FETTLED', 'INSPECTED'];
/** Stages that may be skipped (with consequences). GALVANIZED and INSPECTED never. */
const SKIPPABLE = new Set<PartState>(['PREPPED', 'DEGREASED', 'RINSED_1', 'PICKLED', 'RINSED_2', 'FLUXED', 'DRIED', 'QUENCHED', 'FETTLED']);

/** Explicit non-linear edges. */
const EXTRA: Partial<Record<PartState, PartState[]>> = {
  GALVANIZED: ['BLOWN_OUT'],
  INSPECTED: ['DELIVERED', 'REJECTED'],
  REJECTED: ['STRIPPED'],
  STRIPPED: ['RINSED_2']
};

export interface TransitionRecord<P = unknown> {
  from: PartState;
  to: PartState;
  atS: number;
  skipped: PartState[];
  payload?: P;
}

export class TransitionError extends Error {}

export function canTransition(from: PartState, to: PartState): { ok: boolean; skipped: PartState[] } {
  if (EXTRA[from]?.includes(to)) return { ok: true, skipped: [] };
  const a = LINE.indexOf(from), b = LINE.indexOf(to);
  if (a < 0 || b < 0 || b <= a) return { ok: false, skipped: [] };
  const skipped = LINE.slice(a + 1, b);
  return { ok: skipped.every(s => SKIPPABLE.has(s)), skipped };
}

export class PartLifecycle<P = unknown> {
  state: PartState = 'RAW';
  readonly history: TransitionRecord<P>[] = [];
  /** every stage skipped at least once (drives defect causes) */
  readonly skipped = new Set<PartState>();
  reworkCount = 0;
  private listeners: Array<(r: TransitionRecord<P>) => void> = [];

  onTransition(fn: (r: TransitionRecord<P>) => void): () => void {
    this.listeners.push(fn);
    return () => { this.listeners = this.listeners.filter(l => l !== fn); };
  }

  transition(to: PartState, atS: number, payload?: P): TransitionRecord<P> {
    const { ok, skipped } = canTransition(this.state, to);
    if (!ok) throw new TransitionError(`Illegal transition ${this.state} → ${to}`);
    if (to === 'STRIPPED') this.reworkCount++;
    skipped.forEach(s => this.skipped.add(s));
    const rec: TransitionRecord<P> = { from: this.state, to, atS, skipped, payload };
    this.state = to;
    this.history.push(rec);
    this.listeners.forEach(l => l(rec));
    return rec;
  }

  get terminal(): boolean { return this.state === 'DELIVERED' || this.state === 'BLOWN_OUT'; }
}
