import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createI18n, flattenKeys } from '../src/i18n/i18n.ts';
import { DICTS } from '../src/i18n/locales.ts';

test('en and tr dictionaries have exactly the same keys', () => {
  const en = flattenKeys(DICTS.en).sort(), tr = flattenKeys(DICTS.tr).sort();
  assert.deepEqual(tr.filter(k => !en.includes(k)), [], 'keys only in tr');
  assert.deepEqual(en.filter(k => !tr.includes(k)), [], 'keys only in en');
});

test('no empty translations', () => {
  for (const l of ['en', 'tr'] as const) {
    const i = createI18n(DICTS, l);
    for (const k of flattenKeys(DICTS[l])) assert.ok(i.t(k).trim().length > 0, `${l}:${k}`);
  }
});

test('required industry terminology', () => {
  const i = createI18n(DICTS, 'tr');
  assert.equal(i.t('stages.pickle.name'), 'Asitle Dağlama');
  assert.equal(i.t('stages.flux.name'), 'Flakslama');
  assert.equal(i.t('glossary.whiteRust.term'), 'Beyaz pas');
  assert.equal(i.t('glossary.ventingHole.term'), 'Hava tahliye deliği');
  assert.equal(i.t('glossary.coatingThickness.term'), 'Kaplama kalınlığı (mikron)');
});

test('runtime switch notifies subscribers and reformats numbers', () => {
  const i = createI18n(DICTS, 'en');
  const seen: string[] = [];
  const off = i.onChange(l => seen.push(l));
  assert.equal(i.t('actions.skim'), 'Skim ash');
  assert.equal(i.num(1.5), '1.5');
  i.setLocale('tr');
  assert.equal(i.t('actions.skim'), 'Külü sıyır');
  assert.equal(i.num(1.5), '1,5');
  assert.equal(i.pct(2.5), '%2,5');
  off(); i.setLocale('en');
  assert.deepEqual(seen, ['tr']);
});

test('interpolation and fallbacks', () => {
  const i = createI18n(DICTS, 'tr');
  assert.equal(i.t('qc.required', { standard: 'ISO 1461', band: '> 6 mm', local: 70, mean: 85 }), 'ISO 1461 > 6 mm: yerel ≥ 70 µm, ortalama ≥ 85 µm');
  assert.equal(i.t('does.not.exist'), 'does.not.exist');
});
