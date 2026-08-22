// Headless smoke test of the pure logic layers (no DOM needed).
import { resolveTransition, canTransition, ORB_PROFILE, STATE_COPY } from '/home/user/jarvis/src/core/machine.ts';

let fails = 0;
const ok = (c, m) => { if (!c) { console.log('FAIL:', m); fails++; } else console.log('ok  :', m); };

// State machine
ok(resolveTransition('IDLE','LISTENING')==='LISTENING','IDLE→LISTENING');
ok(resolveTransition('LISTENING','THINKING')==='THINKING','LISTENING→THINKING');
ok(resolveTransition('THINKING','SPEAKING')==='SPEAKING','THINKING→SPEAKING');
ok(resolveTransition('SPEAKING','IDLE')==='IDLE','SPEAKING→IDLE');
ok(resolveTransition('BOOTING','LISTENING')==='BOOTING','BOOTING blocks illegal jump');
ok(resolveTransition('IDLE','IDLE')==='IDLE','self transition stable');

const states = Object.keys(STATE_COPY);
ok(states.every(s => ORB_PROFILE[s]), 'every state has an orb profile');
ok(states.every(s => STATE_COPY[s].title && STATE_COPY[s].sub), 'every state has copy');
// Every non-boot state must be able to reach IDLE (no dead ends).
ok(states.filter(s=>s!=='BOOTING').every(s => canTransition(s,'IDLE')||s==='IDLE'), 'no dead-end states');

console.log(fails ? `\n${fails} FAILURES` : '\nALL LOGIC CHECKS PASSED');
process.exit(fails?1:0);
