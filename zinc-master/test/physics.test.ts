import { test } from 'node:test';
import assert from 'node:assert/strict';
import { TankDip, treatmentRate, arrhenius, applyDip, initialSurface } from '../src/core/tank.ts';
import { KettleDip, DEFAULT_CONTROLS, heatTau, recommendedDwellS } from '../src/core/kettle.ts';
import { etaFilmUm, computeCoating, inspect } from '../src/core/coating.ts';
import { iso1461, astmA123, sandelin, requiredVentDiameterMm } from '../src/core/standards.ts';
import { PARTS, KETTLE, LINE, runLine, withVents } from '../src/core/scenarios.ts';
import type { TankConfig } from '../src/core/tank.ts';

const pickle: TankConfig = { kind: 'pickle', tempC: 22, conc: 130, contaminant: 40, inhibitor: 0.8 };

test('Arrhenius: warmer acid works faster, iron-loaded acid slower', () => {
  assert.ok(arrhenius(30, 45, 22) > 1 && arrhenius(15, 45, 22) < 1);
  assert.ok(treatmentRate({ ...pickle, contaminant: 150 }) < treatmentRate(pickle));
  assert.ok(treatmentRate({ ...pickle, conc: 60 }) < treatmentRate(pickle));
});

test('immersion timer: top of the part gets less dose than the bottom', () => {
  const d = new TankDip(pickle, PARTS.ibeam).runFor(600);
  assert.equal(d.phase, 'done');
  assert.ok(d.fullImmersionS >= 600 && d.fullImmersionS <= 606, `timer ${d.fullImmersionS}`);
  assert.ok(d.doseTopMin < d.doseBottomMin);
  assert.ok(d.uniformity > 0.9 && d.uniformity < 1);
});

test('pickling: longer removes more scale; grease shields the steel', () => {
  const part = PARTS.ibeam, clean = { ...initialSurface(part), oil: 0 };
  const short = applyDip(clean, new TankDip(pickle, part).runFor(600), part);
  const long = applyDip(clean, new TankDip(pickle, part).runFor(2400), part);
  const greasy = applyDip({ ...clean, oil: 0.8 }, new TankDip(pickle, part).runFor(2400), part);
  assert.ok(long.scale < short.scale);
  assert.ok(greasy.scale > long.scale * 5);
});

test('over-pickling without inhibitor embrittles high-strength steel', () => {
  const bolt = { ...PARTS.ibeam, tensileMPa: 1040 };
  const s0 = { ...initialSurface(bolt), oil: 0 };
  const noInh = applyDip(s0, new TankDip({ ...pickle, inhibitor: 0 }, bolt).runFor(7200), bolt);
  const inh = applyDip(s0, new TankDip(pickle, bolt).runFor(7200), bolt);
  assert.ok(noInh.hydrogenRisk > 0.3);
  assert.ok(inh.hydrogenRisk < noInh.hydrogenRisk);
});

test('heat-up: thicker steel needs a longer dwell; boiling fades as steel heats', () => {
  assert.ok(heatTau(25) > heatTau(3) * 8);
  assert.ok(recommendedDwellS(25, 450) > recommendedDwellS(6, 450));
  const s = { ...initialSurface(PARTS.ibeam), moisture: 0 };
  const k = new KettleDip(PARTS.ibeam, s, KETTLE, DEFAULT_CONTROLS);
  k.start(); while (k.phase === 'entering') k.step(0.25);
  const early = k.boil;
  while (k.dwellS < k.recommendedDwellS) k.step(0.25);
  assert.ok(early > 0.3 && k.boil < 0.02);
});

test('Landau–Levich: faster withdrawal and colder bath → thicker free zinc; Bi thins it', () => {
  assert.ok(etaFilmUm(4, 450, 0) > etaFilmUm(1.5, 450, 0));
  assert.ok(etaFilmUm(1.8, 440, 0) > etaFilmUm(1.8, 455, 0));
  assert.ok(etaFilmUm(1.8, 450, 0.1) < etaFilmUm(1.8, 450, 0));
  const e = etaFilmUm(1.8, 450, 0.07);
  assert.ok(e > 8 && e < 30, `η ${e}`);
});

test('textbook line delivers an ISO 1461 compliant, defect-free beam', () => {
  const r = runLine(PARTS.ibeam);
  assert.equal(r.lifecycle.state, 'DELIVERED');
  assert.ok(r.inspection.iso.pass);
  assert.equal(r.coating.defects.length, 0);
  assert.equal(r.inspection.stars, 3);
});

test('withdrawing before the boiling stops gives a thin, rejected coating', () => {
  const r = runLine(PARTS.ibeam, { dwellFactor: 0.25 });
  assert.ok(!r.inspection.iso.pass);
  assert.ok(r.coating.defects.some(d => d.code === 'thinCoating'));
});

test('skipping degreasing produces bare spots blamed on degreasing', () => {
  const r = runLine(PARTS.ibeam, { skip: ['DEGREASED'] });
  const bare = r.coating.defects.find(d => d.code === 'bareSpots');
  assert.ok(bare && bare.cause === 'degreasing');
  assert.equal(r.lifecycle.state, 'REJECTED');
});

test('Sandelin: reactive steel without nickel → thick, matte, flaking; nickel fixes it', () => {
  assert.equal(sandelin(0.06, 0.012).cls, 'peak');
  const noNi = runLine(PARTS.reactivePlate, { kettle: { ni: 0 } });
  const ni = runLine(PARTS.reactivePlate);
  assert.ok(noNi.coating.totalUm > ni.coating.totalUm * 1.8);
  assert.equal(noNi.coating.appearance, 'matte');
  assert.ok(noNi.coating.defects.some(d => d.code === 'flaking'));
  assert.ok(!ni.coating.defects.some(d => d.code === 'flaking'));
});

test('venting: sealed tube blows out, correctly vented tube passes', () => {
  assert.equal(runLine(PARTS.tube).lifecycle.state, 'BLOWN_OUT');
  const ok = runLine(withVents(PARTS.tube, requiredVentDiameterMm(114)));
  assert.equal(ok.lifecycle.state, 'DELIVERED');
  const small = runLine(withVents(PARTS.tube, 12));
  assert.ok(small.coating.defects.some(d => d.code === 'airTrap'));
});

test('skipping the drying oven causes spatter; no skim causes ash inclusion', () => {
  assert.ok(runLine(PARTS.ibeam, { skip: ['DRIED'] }).coating.defects.some(d => d.code === 'spatter'));
  assert.ok(runLine(PARTS.ibeam, { skim: false, kettle: { ash: 0.6 } }).coating.defects.some(d => d.code === 'ashInclusion'));
});

test('standards tables', () => {
  assert.deepEqual([iso1461(8).localMinUm, iso1461(8).meanMinUm], [70, 85]);
  assert.deepEqual([iso1461(2).localMinUm, iso1461(2).meanMinUm], [45, 55]);
  assert.equal(iso1461(8, true, 20).meanMinUm, 45);
  assert.equal(astmA123('structural', 10).meanMinUm, 100);
  assert.equal(astmA123('structural', 10).localMinUm, 85);
  assert.equal(astmA123('pipe', 5).meanMinUm, 75);
});

test('a player who withdraws exactly when the boiling stops gets an ISO 1461 coating', () => {
  for (const part of [PARTS.ibeam, PARTS.reactivePlate, withVents(PARTS.tube, 20), { ...PARTS.ibeam, thicknessMm: 3, minThicknessMm: 3 }]) {
    let s = initialSurface(part);
    for (const st of LINE) s = applyDip(s, new TankDip(st.tank, part).runFor(st.holdS, 2), part);
    const k = new KettleDip(part, { ...s, passivated: true }, KETTLE, DEFAULT_CONTROLS);
    k.start();
    while (!k.readyToWithdraw) k.step(0.1);
    assert.ok(k.boil === 0);
    k.skim(); k.withdraw(); while (k.phase === 'withdrawing') k.step(0.1);
    const q = inspect(computeCoating(k.outcome()), part, 3);
    assert.ok(q.iso.pass, `${part.kind} ${part.thicknessMm} mm: ${q.meanUm} µm`);
  }
});
