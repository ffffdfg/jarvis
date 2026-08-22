/**
 * Interaction flow test.
 * Drives the real store + services through the paths a user takes, asserting
 * the state machine, navigation, conversation loop and gesture mode all behave.
 */
import './env.mjs';

const { useJarvisStore } = await import('/home/user/jarvis/src/store/useJarvisStore.ts');
const { mockAIService } = await import('/home/user/jarvis/src/services/mockAIService.ts');
const { mockVoiceService } = await import('/home/user/jarvis/src/services/mockVoiceService.ts');
const { mockGestureService } = await import('/home/user/jarvis/src/services/mockGestureService.ts');
const { mockSystemService } = await import('/home/user/jarvis/src/services/mockSystemService.ts');
const { mockMusicService } = await import('/home/user/jarvis/src/services/mockMusicService.ts');
const { mockVisionService } = await import('/home/user/jarvis/src/services/mockVisionService.ts');
const { on } = await import('/home/user/jarvis/src/core/bus.ts');

let fails = 0;
const ok = (c, m) => { console.log(c ? `ok  : ${m}` : `FAIL: ${m}`); if (!c) fails++; };
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const S = () => useJarvisStore.getState();

// ---- Boot -----------------------------------------------------------------
ok(S().state === 'BOOTING', 'starts in BOOTING');
S().finishBoot();
ok(S().state === 'IDLE' && S().booted, 'boot resolves to IDLE');

// ---- Navigation -----------------------------------------------------------
S().setView('memory');
ok(S().view === 'memory', 'navigates to memory');
S().setView('vision');
ok(S().view === 'vision' && S().visionActive, 'vision view arms the camera');
ok(S().state === 'VISION', 'vision view sets VISION state');
S().setView('home');
ok(!S().visionActive, 'leaving vision disarms the camera');
ok(S().state === 'IDLE', 'home returns to IDLE');

S().cycleView(1);
ok(S().view === 'system', 'swipe-forward cycles to next workspace');
S().cycleView(-1);
ok(S().view === 'home', 'swipe-back returns');

// ---- AI intents -----------------------------------------------------------
for (const [utterance, expect] of [
  ['show memory', 'memory'],
  ['open system control', 'system'],
  ['activate vision', 'vision'],
  ['show music', 'music'],
  ['go home', 'home'],
]) {
  const r = await mockAIService.ask(utterance);
  const nav = r.actions.find((a) => a.type === 'navigate');
  ok(nav?.payload?.view === expect, `"${utterance}" → ${expect}`);
}
const weather = await mockAIService.ask('what is the weather today?');
ok(!!weather.attachment && weather.attachment.kind === 'weather', 'weather query returns an attachment');
ok(mockAIService.suggest('mem').length > 0, 'suggestions filter');

// ---- Voice cycle ----------------------------------------------------------
let sawPartial = false, finalText = null;
const offP = on('voice:partial', () => { sawPartial = true; });
const offF = on('voice:final', ({ text }) => { finalText = text; });
mockVoiceService.listen({ utterance: 'show memory' });
ok(mockVoiceService.isListening, 'capture starts');
await sleep(1600);
ok(sawPartial, 'emits partial transcripts');
ok(finalText === 'show memory', 'emits the final transcript');
ok(!mockVoiceService.isListening, 'capture ends');
offP(); offF();

let spoke = false;
mockVoiceService.speak('Short reply.', () => { spoke = true; });
ok(mockVoiceService.isSpeaking, 'synthesis starts');
await sleep(1800);
ok(spoke, 'synthesis completes and calls back');

// ---- Gesture --------------------------------------------------------------
let gotGesture = null;
const offG = on('gesture:event', (e) => { gotGesture = e; });
mockGestureService.enable();
ok(mockGestureService.enabled, 'gesture mode engages');
mockGestureService.dispatch('swipe_left');
ok(gotGesture?.id === 'swipe_left', 'dispatches a gesture event');
ok(gotGesture?.source === 'synthetic', 'injected gestures are marked synthetic');
mockGestureService.disable();
ok(!mockGestureService.enabled, 'gesture mode disengages');
offG();

// ---- System / music / vision ---------------------------------------------
const t = mockSystemService.setToggle('wifi', false);
ok(t.find((x) => x.id === 'wifi')?.value === false, 'toggle flips');
const sl = mockSystemService.setSlider('volume', 1.7);
ok(sl.find((x) => x.id === 'volume')?.value === 1, 'slider clamps to 1');
const diag = await mockSystemService.runDiagnostic();
ok(diag.length === 7, 'diagnostic returns all subsystems');

mockMusicService.play();
await sleep(600);
let ms; mockMusicService.subscribe((x) => { ms = x; })();
ok(ms.playing && ms.positionSec > 0, 'transport advances');
const before = ms.index;
mockMusicService.next();
mockMusicService.subscribe((x) => { ms = x; })();
ok(ms.index !== before && ms.positionSec === 0, 'next track resets position');
mockMusicService.pause();

mockVisionService.start();
await sleep(400);
let objs = []; mockVisionService.subscribe((o) => { objs = o; })();
ok(objs.length > 0, 'vision detects objects');
ok(objs.every((o) => o.confidence > 0 && o.confidence <= 1), 'confidences are normalised');
const an = await mockVisionService.analyze();
ok(an.summary.length > 10, 'scene analysis returns a summary');
mockVisionService.stop();

// ---- Notifications & alert escalation -------------------------------------
S().notify({ title: 'T', body: 'B', tone: 'alert', ttl: 500 });
ok(S().notifications.length > 0, 'notification recorded');
ok(S().state === 'ALERT', 'alert tone escalates the orb');
await sleep(2800);
ok(S().state !== 'ALERT', 'alert self-resolves');

// ---- Settings persistence -------------------------------------------------
S().set('accent', 'violet');
ok(JSON.parse(localStorage.getItem('jarvis.settings')).accent === 'violet', 'settings persist');

console.log(fails ? `\n${fails} FAILURE(S)` : '\nALL FLOW TESTS PASSED');
process.exit(fails ? 1 : 0);
