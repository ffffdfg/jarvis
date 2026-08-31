/* eslint-disable no-console */
/**
 * SSR smoke test — renders every major surface through Vite's module
 * pipeline to catch runtime render errors without a browser.
 */
import { createServer } from 'vite';
import React from 'react';
import { renderToString } from 'react-dom/server';

const server = await createServer({ server: { middlewareMode: true }, appType: 'custom', logLevel: 'error' });

const load = (p) => server.ssrLoadModule(p);

const { store } = await load('/src/state/store.ts');
const { INITIAL_TRANSCRIPT } = await load('/src/data/chat.ts');

// Static mock voice + telemetry
const voice = {
  phase: 'idle',
  transcript: '',
  meter: 0.4,
  toggle: () => {},
  cancel: () => {},
  startListening: () => {},
  stopListening: () => {},
  skipToIdle: () => {},
};
const telemetry = { cpu: 42, mem: 61, net: 76, temp: 43 };

const cases = [];

async function addCase(name, fn) {
  try {
    const out = await fn();
    if (out) {
      console.log(`✓ ${name} — ${out.length} chars rendered`);
    } else {
      console.log(`✓ ${name}`);
    }
  } catch (err) {
    console.error(`✗ FAILED: ${name}`);
    console.error(err);
    process.exitCode = 1;
  }
}

await addCase('App (boot state)', async () => {
  const { default: App } = await load('/src/App.tsx');
  return renderToString(React.createElement(App));
});

await addCase('JarvisShell', async () => {
  const { JarvisShell } = await load('/src/views/JarvisShell.tsx');
  return renderToString(React.createElement(JarvisShell, { store }));
});

await addCase('HomeView (idle)', async () => {
  const { HomeView } = await load('/src/views/HomeView.tsx');
  return renderToString(
    React.createElement(HomeView, {
      store,
      voice,
      telemetry,
      onAsk: () => {},
      onQuick: () => {},
      expandCore: true,
      setExpandCore: () => {},
    }),
  );
});

for (const mode of ['listening', 'thinking', 'speaking', 'processing']) {
  await addCase(`HomeView (${mode})`, async () => {
    store.mode = mode;
    const { HomeView } = await load('/src/views/HomeView.tsx');
    return renderToString(
      React.createElement(HomeView, { store, voice, telemetry, onAsk: () => {}, onQuick: () => {}, expandCore: false, setExpandCore: () => {} }),
    );
  });
}

await addCase('ChatView', async () => {
  const { ChatView } = await load('/src/views/ChatView.tsx');
  return renderToString(React.createElement(ChatView, { store, messages: INITIAL_TRANSCRIPT, voice, onSend: () => {} }));
});

await addCase('TasksView', async () => {
  const { TasksView } = await load('/src/views/TasksView.tsx');
  return renderToString(React.createElement(TasksView, { pushToast: () => {} }));
});

await addCase('MemoryView', async () => {
  const { MemoryView } = await load('/src/views/MemoryView.tsx');
  return renderToString(React.createElement(MemoryView, { pushToast: () => {} }));
});

await addCase('SystemView', async () => {
  const { SystemView } = await load('/src/views/SystemView.tsx');
  return renderToString(React.createElement(SystemView, { telemetry, pushToast: () => {} }));
});

await addCase('SettingsView', async () => {
  const { SettingsView } = await load('/src/views/SettingsView.tsx');
  return renderToString(React.createElement(SettingsView, { store, pushToast: () => {} }));
});

await addCase('ProjectsView', async () => {
  const { ProjectsView } = await load('/src/views/ProjectsView.tsx');
  return renderToString(React.createElement(ProjectsView, { pushToast: () => {} }));
});

await addCase('CommandPalette (open)', async () => {
  store.showPalette = true;
  const { CommandPalette } = await load('/src/components/CommandPalette.tsx');
  return renderToString(React.createElement(CommandPalette, { store, onRun: () => {} }));
});

await addCase('NotificationCenter (open, 3 items)', async () => {
  store.showNotifs = true;
  store.notifications = [
    { id: 1, title: 'Daily digest compiled', body: 'Ready.', kind: 'info', read: false, time: Date.now() },
    { id: 2, title: 'Workload spike balanced', body: 'Auto-scaled.', kind: 'alert', read: false, time: Date.now() },
    { id: 3, title: 'Vault check passed', body: 'OK.', kind: 'success', read: true, time: Date.now() },
  ];
  const { NotificationCenter } = await load('/src/components/NotificationCenter.tsx');
  return renderToString(React.createElement(NotificationCenter, { store }));
});

await addCase('QuickPrefs (open)', async () => {
  store.showQuickPrefs = true;
  const { QuickPrefs } = await load('/src/components/QuickPrefs.tsx');
  return renderToString(React.createElement(QuickPrefs, { store }));
});

await addCase('IntelligencePanel (open)', async () => {
  store.showIntel = true;
  const { IntelligencePanel } = await load('/src/components/IntelligencePanel.tsx');
  return renderToString(React.createElement(IntelligencePanel, { store, telemetry }));
});

await addCase('BootOverlay', async () => {
  const { BootOverlay } = await load('/src/components/BootOverlay.tsx');
  return renderToString(React.createElement(BootOverlay, { booted: false }));
});

await addCase('Sidebar (expanded + collapsed)', async () => {
  const { Sidebar } = await load('/src/components/Sidebar.tsx');
  store.expandNav = true;
  const a = renderToString(React.createElement(Sidebar, { store, mobileOpen: true, onCloseMobile: () => {} }));
  store.expandNav = false;
  const b = renderToString(React.createElement(Sidebar, { store, mobileOpen: false, onCloseMobile: () => {} }));
  return a + b;
});

await addCase('VoiceInput (all modes)', async () => {
  const { VoiceInput } = await load('/src/components/VoiceInput.tsx');
  let out = '';
  for (const mode of ['idle', 'listening', 'thinking', 'speaking', 'processing']) {
    out += renderToString(React.createElement(VoiceInput, { mode, voice, onSubmit: () => {} }));
  }
  return out;
});

await addCase('AiOrb (compact + chips)', async () => {
  const { AiOrb } = await load('/src/components/AiOrb.tsx');
  return renderToString(React.createElement(AiOrb, { mode: 'speaking', meter: 0.7, compact: true }));
});

await addCase('JARVIS answer engine — all intents', async () => {
  const { core } = await load('/src/lib/jarvisCore.ts');
  const prompts = [
    'Prepare me for the meeting',
    'hello',
    'what time is it',
    'summarize my day',
    'check my tasks',
    'calendar',
    'start focus mode',
    'what do you remember',
    'system status',
    'how are you',
    'tell me a joke',
    'thank you',
    'explain quantum physics',
  ];
  let out = '';
  for (const p of prompts) {
    const res = await core.answer(p, { fast: true });
    out += res.spoken;
  }
  return out;
});

await server.close();
console.log(process.exitCode ? '\nSMOKE TEST FAILED' : '\nAll surfaces rendered without crashing.');
