import { test } from 'node:test';
import assert from 'node:assert/strict';
import { PartLifecycle, canTransition, TransitionError } from '../src/core/lifecycle.ts';

test('happy path through the whole line', () => {
  const lc = new PartLifecycle();
  for (const s of ['PREPPED', 'DEGREASED', 'RINSED_1', 'PICKLED', 'RINSED_2', 'FLUXED', 'DRIED', 'GALVANIZED', 'QUENCHED', 'FETTLED', 'INSPECTED', 'DELIVERED'] as const) lc.transition(s, 0);
  assert.equal(lc.state, 'DELIVERED');
  assert.equal(lc.skipped.size, 0);
  assert.ok(lc.terminal);
});

test('skipping stages is allowed but recorded', () => {
  const lc = new PartLifecycle();
  lc.transition('PICKLED', 0);
  assert.deepEqual([...lc.skipped], ['PREPPED', 'DEGREASED', 'RINSED_1']);
  lc.transition('GALVANIZED', 1);
  assert.ok(lc.skipped.has('DRIED') && lc.skipped.has('FLUXED'));
});

test('cannot go backwards or skip galvanizing / inspection', () => {
  assert.equal(canTransition('PICKLED', 'DEGREASED').ok, false);
  assert.equal(canTransition('DRIED', 'INSPECTED').ok, false);
  assert.equal(canTransition('RAW', 'DELIVERED').ok, false);
  const lc = new PartLifecycle();
  lc.transition('FLUXED', 0);
  assert.throws(() => lc.transition('PICKLED', 1), TransitionError);
});

test('rework loop: rejected → stripped → back to rinse', () => {
  const lc = new PartLifecycle();
  lc.transition('GALVANIZED', 0); lc.transition('INSPECTED', 1); lc.transition('REJECTED', 2);
  lc.transition('STRIPPED', 3); lc.transition('RINSED_2', 4); lc.transition('FLUXED', 5);
  assert.equal(lc.reworkCount, 1);
  assert.equal(lc.state, 'FLUXED');
});

test('blowout is terminal', () => {
  const lc = new PartLifecycle();
  lc.transition('GALVANIZED', 0); lc.transition('BLOWN_OUT', 0);
  assert.ok(lc.terminal);
  assert.equal(canTransition('BLOWN_OUT', 'INSPECTED').ok, false);
});
