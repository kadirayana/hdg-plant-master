/**
 * CLI walkthrough: runs three jobs through the full line and prints a localized
 * QC report. `npm run demo` (EN + TR side by side) or `npm run demo:tr`.
 */
import { createI18n } from '../i18n/i18n.ts';
import type { I18n, Locale } from '../i18n/i18n.ts';
import { DICTS } from '../i18n/locales.ts';
import { PARTS, runLine, withVents } from '../core/scenarios.ts';
import type { RunOptions, RunResult } from '../core/scenarios.ts';
import type { SteelPart } from '../core/types.ts';

const arg = process.argv.find(a => a.startsWith('--lang='));
const langs: Locale[] = arg ? [arg.slice(7) as Locale] : ['en', 'tr'];

const jobs: Array<{ part: SteelPart; opt: RunOptions; note: string }> = [
  { part: PARTS.ibeam, opt: {}, note: 'textbook dip' },
  { part: PARTS.reactivePlate, opt: { kettle: { ni: 0 } }, note: 'reactive steel, no nickel in the bath' },
  { part: withVents(PARTS.tube, 20), opt: { skip: ['DEGREASED', 'DRIED'], dwellFactor: 0.4, controls: { withdrawSpeedMpm: 4 } }, note: 'rushed: no degreasing, no drying, early & fast withdrawal' },
  { part: PARTS.tube, opt: {}, note: 'hollow tube without vent holes' }
];

function report(i: I18n, part: SteelPart, r: RunResult): string {
  const u = (k: string): string => i.t('units.' + k);
  const c = r.coating, q = r.inspection, lines: string[] = [];
  lines.push(`■ ${i.t('parts.' + part.kind)}  →  ${i.t('states.' + r.lifecycle.state)}`);
  if (c.scrapped) { lines.push('  ' + i.t('msg.blowout')); return lines.join('\n'); }
  lines.push(`  ${i.t('results.steel')}: ${i.t('sandelin.' + c.sandelin.cls)} (Si+2.5P = ${i.num(c.sandelin.siEq, 3)})`);
  lines.push(`  ${i.t('hud.dwell')}: ${i.num(r.dip.dwellS, 0)} ${u('s')}  ·  ${i.t('hud.recommended')}: ${i.num(r.dip.recommendedDwellS, 0)} ${u('s')}`);
  lines.push(`  ${i.t('results.alloy')} ${i.num(c.alloyUm, 0)} + ${i.t('results.eta')} ${i.num(c.etaUm, 0)} = ${i.t('results.total')} ${i.num(c.totalUm, 0)} ${u('um')}  ·  ${i.t('results.appearance')}: ${i.t('appearance.' + c.appearance)}`);
  lines.push(`  ${i.t('qc.readings')}: ${q.readings.join(' ')}  (${i.t('qc.mean')} ${i.num(q.meanUm, 0)}, ${i.t('qc.min')} ${q.minUm})`);
  for (const req of [q.iso, q.astm]) if (req) lines.push(`  ${i.t('qc.required', { standard: req.standard, band: i.dec(req.band), local: req.localMinUm, mean: req.meanMinUm })} → ${i.t(req.pass ? 'qc.pass' : 'qc.fail')}`);
  lines.push(`  ${i.t('results.pickup')}: ${i.pct(c.zinc.pickupPct)}  ·  ${i.t('qc.score')}: ${q.score}  ${'★'.repeat(q.stars)}${'☆'.repeat(3 - q.stars)}`);
  if (!c.defects.length) lines.push('  ✓ ' + i.t('qc.noDefects'));
  for (const d of c.defects) lines.push(`  ! [${i.t('severity.' + d.severity)}] ${i.t('defects.' + d.code)}${d.areaPct ? ` (${i.pct(d.areaPct)})` : ''} – ${i.t('causes.' + d.cause)}. ${i.t('fixes.' + d.cause)}`);
  return lines.join('\n');
}

const i18n = createI18n(DICTS, langs[0]);
jobs.forEach((job, k) => {
  const r = runLine(job.part, { ...job.opt, seed: 11 + k });
  console.log(`\n=== Job ${k + 1}: ${job.note} ===`);
  for (const l of langs) { i18n.setLocale(l); console.log(`[${l.toUpperCase()}]\n` + report(i18n, job.part, r)); }
});
