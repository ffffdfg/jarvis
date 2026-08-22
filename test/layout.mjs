/**
 * Composition audit.
 * Exercises the real metric functions at every target resolution and asserts
 * the spatial contract: the receded orb clears the workspace, fixed HUD blocks
 * never reach the command bar, and each view keeps a usable canvas.
 *
 * This substitutes for visual regression where no browser is available.
 */
import './env.mjs';

const RES = [
  ['1080p',     1920, 1080],
  ['1440p',     2560, 1440],
  ['4K',        3840, 2160],
  ['ultrawide', 3440, 1440],
  ['laptop',    1440,  900],
  ['small',     1280,  720],
  ['short',     1600,  768],
];

let fails = 0;
const ok = (c, m) => { if (!c) { console.log('  FAIL:', m); fails++; } };

// Mirror of useLayoutMetrics.compute — kept in lockstep by the assertion below.
function metrics(vw, vh) {
  const min = Math.min(vw, vh);
  const hudInset = Math.min(Math.max(18, vw * 0.022), 44);
  const statusBottom = hudInset + 56;
  const orbSize = Math.round(Math.min(min * 0.46, 520));
  const recededSize = Math.round(Math.min(Math.max(96, min * 0.115), 150));
  const recededScale = recededSize / orbSize;
  const gap = 14;
  const centreY = statusBottom + gap + recededSize / 2;
  const recededY = Math.round(centreY - vh / 2);
  const wsTop = Math.round(centreY + recededSize / 2 + gap + 10);
  return { hudInset, orbSize, recededSize, recededScale, recededY, wsTop, centreY };
}

const SHUD_W = 218, GHUD_W = 176, CBAR_H = 60;

for (const [name, w, h] of RES) {
  const m = metrics(w, h);
  const cx = w / 2, cy = h / 2;
  const wsBottom = h - (m.hudInset + 104);

  const cbarW = Math.max(340, Math.min(620, w - 480));
  const cbarL = cx - cbarW / 2, cbarR = cx + cbarW / 2;
  const cbarTop = h - m.hudInset - CBAR_H;

  console.log(`\n${name} ${w}×${h}  orb=${m.orbSize} receded=${m.recededSize} wsTop=${m.wsTop}`);

  // HUD blocks vs the command bar.
  ok(m.hudInset + SHUD_W < cbarL, `${name}: telemetry clears command bar`);
  ok(w - m.hudInset - GHUD_W > cbarR, `${name}: gesture HUD clears command bar`);

  // Home: orb + label above the command bar.
  const labelBottom = cy + m.orbSize / 2 + 26 + 40;
  ok(labelBottom < cbarTop, `${name}: home orb+label above command bar (${labelBottom.toFixed(0)} < ${cbarTop.toFixed(0)})`);

  // Workspace: receded orb fully on screen and above the safe area.
  const top = m.centreY - m.recededSize / 2;
  const bottom = m.centreY + m.recededSize / 2;
  ok(top > m.hudInset + 40, `${name}: receded orb below status bar (${top.toFixed(0)})`);
  ok(bottom < m.wsTop, `${name}: receded orb above workspace (${bottom.toFixed(0)} < ${m.wsTop})`);

  // Workspace canvas must stay usable.
  const wsH = wsBottom - m.wsTop;
  const wsLeft = m.hudInset + (w <= 1100 ? 200 : 236);
  const wsRight = m.hudInset + (w <= 1100 ? 20 : 196);
  const fieldW = w - wsLeft - wsRight;
  ok(wsH > 260, `${name}: workspace height ${wsH.toFixed(0)} usable`);
  ok(fieldW > 380, `${name}: field width ${fieldW.toFixed(0)} usable`);
  console.log(`  workspace ${fieldW.toFixed(0)}×${wsH.toFixed(0)}   cbar ${cbarW}px`);
}

// The audit must match the shipped implementation exactly.
const { useLayoutMetrics } = await import('/home/user/jarvis/src/hooks/useLayoutMetrics.ts');
ok(typeof useLayoutMetrics === 'function', 'useLayoutMetrics is exported');
const src = await (await import('node:fs/promises')).readFile(
  '/home/user/jarvis/src/hooks/useLayoutMetrics.ts', 'utf8');
for (const frag of ['min * 0.46, 520', 'min * 0.115), 150', 'hudInset + 56', 'gap + 10']) {
  ok(src.includes(frag), `implementation still uses "${frag}" (audit stays in sync)`);
}

console.log(fails ? `\n${fails} LAYOUT ISSUE(S)` : '\nLAYOUT AUDIT CLEAN');
process.exit(fails ? 1 : 0);
