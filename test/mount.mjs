/**
 * Mount-time smoke test.
 * Renders the real App into jsdom and fails on any console error or throw.
 * Catches the class of bug a typecheck cannot: bad hook order, null refs,
 * canvas/observer assumptions, crashes inside effects.
 *
 * WebGL is deliberately absent here, so this also exercises the orb's
 * Canvas2D fallback path.
 */
import { window } from './env.mjs';

const errors = [];
const origError = console.error;
console.error = (...a) => { errors.push(a.map(String).join(' ')); origError(...a); };
window.addEventListener('error', (e) => errors.push('window error: ' + e.message));

const React = (await import('react')).default;
const { createRoot } = await import('react-dom/client');
const { App } = await import('/home/user/jarvis/src/app/App.tsx');

globalThis.IS_REACT_ACT_ENVIRONMENT = true;
const root = createRoot(document.getElementById('jarvis-root'));
root.render(React.createElement(App));

// Let effects, the boot sequence and a few animation frames run.
await new Promise((r) => setTimeout(r, 1500));

const html = document.getElementById('jarvis-root').innerHTML;
const has = (sel, label) => {
  const found = document.querySelector(sel);
  console.log(found ? `ok  : ${label}` : `FAIL: ${label} (${sel})`);
  return !!found;
};

let fails = 0;
if (html.length < 500) { console.log('FAIL: root rendered almost nothing'); fails++; }
else console.log('ok  : root rendered', html.length, 'chars');

for (const [sel, label] of [
  ['.bg', 'atmosphere layer'],
  ['.stage', 'stage'],
  ['.orb', 'orb host'],
  ['.statusbar', 'status bar'],
  ['.cbar', 'command bar'],
  ['.boot', 'boot sequence'],
]) if (!has(sel, label)) fails++;

const real = errors.filter((e) =>
  !/not wrapped in act|React Router|Warning: useLayoutEffect/i.test(e));
if (real.length) {
  console.log(`\nFAIL: ${real.length} console error(s):`);
  real.slice(0, 6).forEach((e) => console.log('   ', e.slice(0, 300)));
  fails += real.length;
} else console.log('ok  : no console errors during mount');

console.log(fails ? `\n${fails} FAILURE(S)` : '\nMOUNT SMOKE TEST PASSED');
process.exit(fails ? 1 : 0);
