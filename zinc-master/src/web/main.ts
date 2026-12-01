/**
 * Kettle-dip prototype (browser). Drives the real simulation core:
 * pre-treatment line → KettleDip (entry, heat-up, boil, skim, withdrawal) → coating → QC.
 * Every string comes from the TR/EN dictionaries; switching language re-renders in place.
 */
import { createI18n } from '../i18n/i18n.ts';
import type { Locale } from '../i18n/i18n.ts';
import { DICTS } from '../i18n/locales.ts';
import { PARTS, LINE, KETTLE, withVents } from '../core/scenarios.ts';
import { TankDip, applyDip, initialSurface } from '../core/tank.ts';
import { KettleDip, DEFAULT_CONTROLS } from '../core/kettle.ts';
import { computeCoating, fettle, inspect } from '../core/coating.ts';
import type { CoatingResult, Inspection } from '../core/coating.ts';
import type { SteelPart, SurfaceCondition } from '../core/types.ts';
import { requiredVentDiameterMm } from '../core/standards.ts';

const $ = <T extends HTMLElement>(s: string): T => document.querySelector(s) as T;
const store = { get: (k: string): string | null => { try { return localStorage.getItem(k); } catch { return null; } }, set: (k: string, v: string): void => { try { localStorage.setItem(k, v); } catch { /* private mode */ } } };

const i18n = createI18n(DICTS, (store.get('zm-lang') as Locale) || (navigator.language.startsWith('tr') ? 'tr' : 'en'));
const t = i18n.t;

interface Ui { part: string; vent: number; ni: boolean; skipDegrease: boolean; skipDry: boolean; entry: number; angle: number; withdraw: number; vib: number; drain: number; bath: number; speed: number }
const ui: Ui = { part: 'ibeam', vent: 0, ni: true, skipDegrease: false, skipDry: false, entry: 4, angle: 12, withdraw: 1.8, vib: 0.3, drain: 12, bath: 450, speed: 6 };

let dip: KettleDip | null = null;
let surface: SurfaceCondition | null = null;
let result: { coating: CoatingResult; insp: Inspection; part: SteelPart } | null = null;
let seed = 1;

function currentPart(): SteelPart {
  const p = PARTS[ui.part];
  return p.hollow ? withVents(p, ui.vent) : p;
}

/** Pre-treatment is run instantly with the reference line (the kettle is the focus of this prototype). */
function pretreat(part: SteelPart): SurfaceCondition {
  let s = initialSurface(part);
  for (const step of LINE) {
    if (ui.skipDegrease && step.stage === 'DEGREASED') continue;
    if (ui.skipDry && step.stage === 'DRIED') continue;
    s = applyDip(s, new TankDip(step.tank, part).runFor(step.holdS, 2), part);
  }
  return s;
}

function startDip(): void {
  const part = currentPart();
  surface = pretreat(part);
  result = null;
  dip = new KettleDip(part, surface, { ...KETTLE, tempC: ui.bath, ni: ui.ni ? 0.05 : 0, ash: 0.45 }, { ...DEFAULT_CONTROLS, entrySpeedMpm: ui.entry, entryAngleDeg: ui.angle, withdrawSpeedMpm: ui.withdraw, vibration: ui.vib, drainAngleDeg: ui.drain });
  dip.start();
  render();
}
function finish(): void {
  if (!dip) return;
  const o = dip.outcome();
  const c = computeCoating({ ...o, surface: { ...o.surface, passivated: true } }, 'water');
  if (!c.scrapped) fettle(c);
  result = { coating: c, insp: inspect(c, o.part, seed++), part: o.part };
  render();
}

/* ---------- rendering ---------- */
function controlsHTML(): string {
  const part = PARTS[ui.part];
  const sl = (k: keyof Ui, label: string, min: number, max: number, step: number, unit: string): string =>
    `<label class="ctl"><span>${label}</span><input type="range" id="c-${k}" data-k="${k}" min="${min}" max="${max}" step="${step}" value="${ui[k]}"><output>${i18n.num(ui[k] as number, step < 1 ? 1 : 0)} ${unit}</output></label>`;
  const busy = !!dip && dip.phase !== 'done' && dip.phase !== 'blowout';
  return `<fieldset ${busy ? 'disabled' : ''}>
    <label class="ctl"><span>${t('hud.part')}</span><select id="c-part" data-k="part">${Object.keys(PARTS).map(k => `<option value="${k}" ${ui.part === k ? 'selected' : ''}>${t('parts.' + k)}</option>`).join('')}</select></label>
    ${part.hollow ? `<label class="ctl"><span>${t('hud.vents')}</span><select id="c-vent" data-k="vent">${[0, 8, requiredVentDiameterMm(part.hollow.outerDiameterMm)].map(d => `<option value="${d}" ${ui.vent === d ? 'selected' : ''}>${d ? `Ø${d} mm × 2` : '—'}</option>`).join('')}</select></label>` : ''}
    <label class="chk"><input type="checkbox" id="c-ni" data-k="ni" ${ui.ni ? 'checked' : ''}> ${t('hud.nickel')} 0,05 %</label>
    <label class="chk"><input type="checkbox" id="c-skipDegrease" data-k="skipDegrease" ${ui.skipDegrease ? 'checked' : ''}> ✗ ${t('stages.degrease.name')}</label>
    <label class="chk"><input type="checkbox" id="c-skipDry" data-k="skipDry" ${ui.skipDry ? 'checked' : ''}> ✗ ${t('stages.dry.name')}</label>
    ${sl('bath', t('hud.temperature'), 435, 465, 1, t('units.c'))}
    ${sl('entry', t('hud.entrySpeed'), 1, 8, 0.5, t('units.mpm'))}
    ${sl('angle', t('hud.entryAngle'), 0, 30, 1, t('units.deg'))}
    ${sl('withdraw', t('hud.withdrawSpeed'), 0.8, 5, 0.1, t('units.mpm'))}
    ${sl('vib', t('hud.vibration'), 0, 1, 0.1, '')}
    ${sl('drain', t('hud.drainAngle'), 0, 30, 1, t('units.deg'))}
  </fieldset>`;
}
function hudHTML(): string {
  if (!dip) return `<p class="hint">${t('stages.kettle.desc')}</p>`;
  const d = dip, boil = d.boil, ready = d.readyToWithdraw;
  const g = (k: string, v: string, cls = ''): string => `<div class="gauge ${cls}"><small>${k}</small><b>${v}</b></div>`;
  const msg = d.phase === 'blowout' ? t('msg.blowout') : d.phase === 'dwelling' ? (ready ? (d.kettle.ash > 0.25 ? t('msg.skimFirst') : t('msg.boilStopped')) : t('msg.stillBoiling')) : d.spatter ? t('msg.spatter') : '';
  return `<div class="gauges">${g(t('hud.dwell'), `${i18n.num(d.dwellTimerS, 0)} ${t('units.s')}`)}${g(t('hud.steelTemp'), `${i18n.num(d.steelC, 0)} ${t('units.c')}`, 'hot')}${g(t('hud.boil'), i18n.pct(boil * 100, 0), boil > 0.03 ? 'warn' : 'ok')}${g(t('hud.ash'), i18n.pct(d.kettle.ash * 100, 0), d.kettle.ash > 0.25 ? 'warn' : 'ok')}${g(t('hud.immersed'), i18n.pct(d.immersed * 100, 0))}</div>
    <p class="phase ${d.phase === 'blowout' ? 'crit' : ''}">${t('phases.' + d.phase)}${msg ? ' · ' + msg : ''}</p>`;
}
function resultHTML(): string {
  if (!result) return '';
  const { coating: c, insp: q } = result;
  if (c.scrapped) return `<section class="card crit"><h2>${t('defects.blowout')}</h2><p>${t('msg.blowout')}</p><p class="fix">${t('fixes.venting')}</p></section>`;
  const swatch = c.appearance === 'matte' ? '#9da3a7' : c.appearance === 'spangled' ? 'linear-gradient(135deg,#eef2f4,#cfd7db 40%,#f6f8f9 60%,#c5ced3)' : '#dfe5e8';
  const req = [q.iso, q.astm].filter(Boolean).map(r => `<li>${t('qc.required', { standard: r!.standard, band: i18n.dec(r!.band), local: r!.localMinUm, mean: r!.meanMinUm })} → <b class="${r!.pass ? 'ok' : 'crit'}">${t(r!.pass ? 'qc.pass' : 'qc.fail')}</b></li>`).join('');
  return `<section class="card"><div class="row"><h2>${t('qc.title')}</h2><span class="stars" aria-label="${q.stars}/3">${'★'.repeat(q.stars)}<span class="off">${'★'.repeat(3 - q.stars)}</span></span></div>
    <div class="row"><span class="swatch" style="background:${swatch}"></span><div><b>${t('appearance.' + c.appearance)}</b><br><span class="muted">${t('results.steel')}: ${t('sandelin.' + c.sandelin.cls)} (Si+${i18n.num(2.5)}P ${i18n.num(c.sandelin.siEq, 3)})</span></div></div>
    <div class="layers">${(['gamma', 'delta', 'zeta', 'eta'] as const).map(k => `<i class="ly ${k}" style="flex:${Math.max(0.2, c.phases[k])}" title="${k}">${c.phases[k] > c.totalUm * 0.12 ? { gamma: 'Γ', delta: 'δ', zeta: 'ζ', eta: 'η' }[k] : ''}</i>`).join('')}</div>
    <p>${t('results.alloy')} ${i18n.num(c.alloyUm, 0)} + ${t('results.eta')} ${i18n.num(c.etaUm, 0)} = <b>${t('results.total')} ${i18n.num(c.totalUm, 0)} ${t('units.um')}</b></p>
    <p class="mono">${t('qc.readings')}: ${q.readings.join(' · ')} — ${t('qc.mean')} ${i18n.num(q.meanUm, 0)}, ${t('qc.min')} ${q.minUm}</p>
    <ul class="req">${req}</ul>
    <p>${t('results.pickup')}: ${i18n.pct(c.zinc.pickupPct)} · ${t('qc.score')}: ${q.score}</p>
    ${c.defects.length ? `<ul class="defects">${c.defects.map(d => `<li class="${d.severity}"><b>${t('severity.' + d.severity)} · ${t('defects.' + d.code)}${d.areaPct ? ` (${i18n.pct(d.areaPct)})` : ''}</b><br>${t('causes.' + d.cause)}. <span class="fix">${t('fixes.' + d.cause)}</span></li>`).join('')}</ul>` : `<p class="ok">✓ ${t('qc.noDefects')}</p>`}
  </section>`;
}
function render(): void {
  document.documentElement.lang = i18n.locale;
  document.title = `${t('app.title')} – ${t('app.subtitle')}`;
  $('#title').textContent = t('app.title');
  $('#subtitle').textContent = t('app.subtitle');
  $('#lang').innerHTML = (['en', 'tr'] as const).map(l => `<button data-lang="${l}" aria-pressed="${i18n.locale === l}">${t('lang.' + l)}</button>`).join('');
  $('#lang').setAttribute('aria-label', t('app.languageLabel'));
  $('#controls').innerHTML = controlsHTML();
  $('#hud').innerHTML = hudHTML();
  const busy = !!dip && dip.phase !== 'done' && dip.phase !== 'blowout';
  $('#actions').innerHTML = `<button id="b-start" ${busy ? 'disabled' : ''}>${dip && !busy ? t('actions.reset') : t('actions.start')}</button><button id="b-skim" ${dip?.phase === 'dwelling' ? '' : 'disabled'}>${t('actions.skim')}</button><button id="b-withdraw" class="hot" ${dip?.phase === 'dwelling' ? '' : 'disabled'}>${t('actions.withdraw')}</button>
    <span class="speed">${[1, 6, 15].map(v => `<button data-speed="${v}" aria-pressed="${ui.speed === v}">${v}×</button>`).join('')}</span>`;
  $('#result').innerHTML = resultHTML();
}
function liveUpdate(): void { $('#hud').innerHTML = hudHTML(); }

/* ---------- canvas ---------- */
const cv = $('#scene') as unknown as HTMLCanvasElement, cx = cv.getContext('2d')!;
const W = 640, H = 360;
function fit(): void { const dpr = Math.min(2, devicePixelRatio || 1), w = cv.clientWidth || W; cv.width = w * dpr; cv.height = w * H / W * dpr; cx.setTransform(w / W * dpr, 0, 0, w / W * dpr, 0, 0); }
addEventListener('resize', fit);
const css = (v: string): string => getComputedStyle(document.documentElement).getPropertyValue(v).trim();
let tt = 0, last = performance.now(), simAcc = 0, lastPhase = '';
const bubbles: Array<{ x: number; y: number; v: number; r: number }> = [];
function frame(now: number): void {
  const dt = Math.min(0.05, (now - last) / 1000); last = now; tt += dt;
  if (dip && dip.phase !== 'done' && dip.phase !== 'blowout' && dip.phase !== 'ready') {
    simAcc += dt * ui.speed;
    while (simAcc >= 0.1) { dip.step(0.1); simAcc -= 0.1; }
    if ((dip.phase as string) === 'done' || (dip.phase as string) === 'blowout') { finish(); }
    else if (dip.phase !== lastPhase) render();
    else if (Math.floor(tt * 6) !== Math.floor((tt - dt) * 6)) liveUpdate();
    lastPhase = dip.phase;
  }
  draw(dt);
  requestAnimationFrame(frame);
}
function draw(dt: number): void {
  const bg = css('--panel2'), ink = css('--ink');
  cx.fillStyle = bg; cx.fillRect(0, 0, W, H);
  const kx = 150, kw = 340, ky = 150, kh = 160, surfY = ky + 18;
  // furnace bricks
  cx.fillStyle = '#8d4a32'; cx.fillRect(kx - 26, ky - 8, kw + 52, kh + 20);
  cx.save(); cx.beginPath(); cx.rect(kx - 26, ky - 8, kw + 52, kh + 20); cx.clip(); cx.strokeStyle = 'rgba(0,0,0,.22)';
  for (let y = ky - 8; y < ky + kh + 12; y += 10) for (let x = kx - 26 + ((y / 10) % 2) * 8; x < kx + kw + 26; x += 16) cx.strokeRect(x, y, 16, 10);
  cx.restore();
  cx.fillStyle = '#30353a'; cx.fillRect(kx, ky, kw, kh);
  // molten zinc with ripples
  const g = cx.createLinearGradient(0, surfY, 0, ky + kh); g.addColorStop(0, '#e2e8eb'); g.addColorStop(1, '#98a3aa');
  cx.fillStyle = g; cx.beginPath(); cx.moveTo(kx + 3, ky + kh - 3);
  for (let x = kx + 3; x <= kx + kw - 3; x += 4) cx.lineTo(x, surfY + Math.sin(x * 0.07 + tt * 2.2) * 1.4 + Math.sin(x * 0.023 - tt * 1.3) * 1.1);
  cx.lineTo(kx + kw - 3, ky + kh - 3); cx.closePath(); cx.fill();
  cx.strokeStyle = 'rgba(232,130,40,.85)'; cx.lineWidth = 2; cx.beginPath();
  for (let x = kx + 3; x <= kx + kw - 3; x += 4) { const y = surfY + Math.sin(x * 0.07 + tt * 2.2) * 1.4 + Math.sin(x * 0.023 - tt * 1.3) * 1.1; x === kx + 3 ? cx.moveTo(x, y) : cx.lineTo(x, y); }
  cx.stroke(); cx.lineWidth = 1;
  // ash on the surface
  const ash = dip ? dip.kettle.ash : 0.45;
  cx.fillStyle = 'rgba(120,112,98,.85)';
  for (let i = 0; i < Math.round(ash * 90); i++) { const x = kx + 6 + ((i * 97) % (kw - 12)), w = 4 + (i * 7) % 9; cx.fillRect(x, surfY - 1 + Math.sin(i + tt) * 0.8, w, 2.4); }
  // part + crane
  const part = dip ? dip.part : currentPart();
  const ph = 120, pw = 190;
  const depth = dip ? dip.immersed : 0, topY = surfY - ph - 30 + depth * (ph + 36);
  const angle = (dip ? dip.controls.entryAngleDeg : ui.angle) * Math.PI / 180;
  const cxm = kx + kw / 2;
  cx.fillStyle = css('--muted'); cx.fillRect(0, 16, W, 5);
  cx.fillStyle = css('--steel'); cx.fillRect(cxm - 18, 12, 36, 13);
  cx.strokeStyle = ink; cx.beginPath(); cx.moveTo(cxm - 8, 25); cx.lineTo(cxm - pw / 2 + 10, topY - 8); cx.moveTo(cxm + 8, 25); cx.lineTo(cxm + pw / 2 - 10, topY - 8); cx.stroke();
  cx.save(); cx.translate(cxm, topY); cx.rotate(angle * 0.35);
  cx.fillStyle = '#c96f1d'; cx.fillRect(-pw / 2, -10, pw, 6);
  const done = result && !result.coating.scrapped, matte = done && result!.coating.appearance === 'matte';
  const steel = done ? (matte ? '#9da3a7' : '#dbe2e6') : dip ? '#aeb6b9' : '#5c544e';
  cx.fillStyle = steel; cx.strokeStyle = 'rgba(0,0,0,.35)';
  if (part.hollow) { for (let i = 0; i < 3; i++) { cx.fillRect(-pw / 2 + 8, 6 + i * 26, pw - 16, 18); cx.strokeRect(-pw / 2 + 8, 6 + i * 26, pw - 16, 18); } }
  else { cx.fillRect(-pw / 2 + 8, 4, pw - 16, 10); cx.fillRect(-pw / 2 + 8, ph - 24, pw - 16, 10); cx.fillRect(-10, 4, 20, ph - 18); cx.strokeRect(-pw / 2 + 8, 4, pw - 16, ph - 18); }
  if (done && result!.coating.defects.some(d => d.code === 'bareSpots')) { cx.fillStyle = '#3c3430'; for (let i = 0; i < 8; i++) cx.fillRect(-pw / 2 + 20 + i * 20, 20 + (i % 3) * 22, 7, 5); }
  if (done && !matte) for (let i = 0; i < 9; i++) { cx.fillStyle = `rgba(255,255,255,${0.5 + 0.5 * Math.sin(tt * 5 + i * 1.7)})`; cx.fillRect(-pw / 2 + 16 + i * 19, 8 + (i % 4) * 22, 2, 2); }
  cx.restore();
  // zinc in front of the immersed part
  if (depth > 0) { cx.fillStyle = 'rgba(200,208,213,.93)'; cx.fillRect(kx + 3, surfY + 3, kw - 6, ky + kh - surfY - 6); }
  // boiling bubbles + fume
  const boil = dip ? dip.boil : 0;
  if (dip && depth > 0.2 && Math.random() < boil * 1.4) bubbles.push({ x: cxm + (Math.random() - 0.5) * pw, y: surfY + 4, v: 20 + Math.random() * 30, r: 2 + Math.random() * 4 * boil });
  for (const b of bubbles) { b.y -= b.v * dt; b.r += dt * 6; cx.fillStyle = `rgba(240,240,236,${Math.max(0, 0.6 - (surfY - b.y) / 120)})`; cx.beginPath(); cx.arc(b.x, b.y, b.r, 0, 7); cx.fill(); }
  while (bubbles.length && bubbles[0].y < surfY - 110) bubbles.shift();
  if (dip?.phase === 'blowout') { for (let i = 0; i < 24; i++) { const a = i / 24 * Math.PI, r = 40 + (tt * 160) % 180; cx.fillStyle = '#e2e8eb'; cx.fillRect(cxm + Math.cos(a) * r, surfY - Math.sin(a) * r, 4, 4); } }
  cx.fillStyle = ink; cx.font = '600 12px system-ui, sans-serif'; cx.textAlign = 'center';
  cx.fillText(`${t('stages.kettle.name')} · ${i18n.num(dip ? dip.kettle.tempC : ui.bath, 0)} ${t('units.c')}`, cxm, ky + kh + 26);
}

/* ---------- events ---------- */
document.addEventListener('click', e => {
  const b = (e.target as HTMLElement).closest('button'); if (!b) return;
  if (b.dataset.lang) { i18n.setLocale(b.dataset.lang as Locale); return; }
  if (b.dataset.speed) { ui.speed = +b.dataset.speed; render(); return; }
  if (b.id === 'b-start') { if (dip && (dip.phase === 'done' || dip.phase === 'blowout')) { dip = null; result = null; render(); } else startDip(); }
  if (b.id === 'b-skim' && dip) { dip.skim(); liveUpdate(); }
  if (b.id === 'b-withdraw' && dip) { dip.withdraw(); render(); }
});
document.addEventListener('input', e => {
  const el = e.target as HTMLInputElement, k = el.dataset.k as keyof Ui | undefined; if (!k) return;
  if (el.type === 'range') { (ui as unknown as Record<string, number>)[k] = +el.value; const o = el.parentElement!.querySelector('output'); if (o) o.textContent = `${i18n.num(+el.value, +el.step < 1 ? 1 : 0)} ${o.textContent!.split(' ').slice(1).join(' ')}`; }
});
document.addEventListener('change', e => {
  const el = e.target as HTMLInputElement, k = el.dataset.k as keyof Ui | undefined; if (!k) return;
  const r = ui as unknown as Record<string, string | number | boolean>;
  if (el.type === 'checkbox') r[k] = el.checked; else if (k === 'part') { ui.part = el.value; ui.vent = 0; } else if (el.tagName === 'SELECT') r[k] = +el.value;
  render();
});
i18n.onChange(l => { store.set('zm-lang', l); render(); });

fit(); render(); requestAnimationFrame(frame);
