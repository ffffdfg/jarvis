import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';

import '@fontsource/orbitron/400.css';
import '@fontsource/orbitron/600.css';
import '@fontsource/orbitron/700.css';
import '@fontsource/orbitron/800.css';
import '@fontsource-variable/inter';
import '@fontsource-variable/space-grotesk';
import '@fontsource-variable/jetbrains-mono';

import './styles/tokens.css';
import './styles/global.css';
import { App } from './app/App';

const root = document.getElementById('jarvis-root');
if (!root) throw new Error('JARVIS: mount point missing');

createRoot(root).render(
  <StrictMode>
    <App />
  </StrictMode>,
);
