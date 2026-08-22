/* ============================================================================
   JARVIS — Files
   A working set, not a file manager. Cards float; selection reveals a preview
   strip. Enough to demonstrate the language without pretending to be Finder.
   ========================================================================== */

import { useMemo, useState } from 'react';
import { motion } from 'framer-motion';
import { HolographicPanel } from '../HolographicPanel/HolographicPanel';
import { impulse } from '../../core/renderBus';
import { system } from '../../services';
import type { FileNode } from '../../core/types';
import './files.css';

const ICONS: Record<FileNode['kind'], React.ReactNode> = {
  folder: <path d="M2 4.4A1.2 1.2 0 0 1 3.2 3.2h3.1l1.4 1.6h5.1a1.2 1.2 0 0 1 1.2 1.2v6a1.2 1.2 0 0 1-1.2 1.2H3.2A1.2 1.2 0 0 1 2 12V4.4Z" fill="none" stroke="currentColor" strokeWidth="1.1" strokeLinejoin="round" />,
  doc: <path d="M4 2h5l3 3v9H4V2Zm5 0v3h3" fill="none" stroke="currentColor" strokeWidth="1.1" strokeLinejoin="round" />,
  image: (
    <>
      <rect x="2.5" y="3.5" width="11" height="9" rx="1.2" fill="none" stroke="currentColor" strokeWidth="1.1" />
      <circle cx="6" cy="6.6" r="1" fill="currentColor" />
      <path d="M3.4 11.2 6.6 8l2.2 2 1.8-1.6 2 2.4" fill="none" stroke="currentColor" strokeWidth="1.1" strokeLinejoin="round" />
    </>
  ),
  code: <path d="M5.8 4.6 2.6 8l3.2 3.4M10.2 4.6 13.4 8l-3.2 3.4" fill="none" stroke="currentColor" strokeWidth="1.2" strokeLinecap="round" strokeLinejoin="round" />,
  audio: (
    <>
      <path d="M6 11V4.4l6-1.2v6" fill="none" stroke="currentColor" strokeWidth="1.1" strokeLinejoin="round" />
      <circle cx="4.6" cy="11.2" r="1.5" fill="currentColor" />
      <circle cx="10.6" cy="10" r="1.5" fill="currentColor" />
    </>
  ),
  archive: (
    <>
      <rect x="2.5" y="3.5" width="11" height="9" rx="1.2" fill="none" stroke="currentColor" strokeWidth="1.1" />
      <path d="M7 3.5v3.2M9 3.5v3.2M7 8.4h2v2.2H7V8.4Z" fill="none" stroke="currentColor" strokeWidth="1" />
    </>
  ),
};

export function FilesView() {
  const files = useMemo(() => system.getFiles(), []);
  const [selected, setSelected] = useState<string | null>(null);
  const [filter, setFilter] = useState('');

  const shown = files.filter((f) => f.name.toLowerCase().includes(filter.toLowerCase()));
  const active = files.find((f) => f.id === selected) ?? null;

  return (
    <div className="fileview">
      <HolographicPanel className="fileview__panel" title="Working Set" meta={`${shown.length} ITEMS`} from="bottom">
        <input
          className="fileview__filter"
          placeholder="Filter…"
          value={filter}
          onChange={(e) => setFilter(e.target.value)}
          aria-label="Filter files"
          data-target="Filter files"
        />

        <div className="fileview__grid">
          {shown.map((f, i) => (
            <motion.button
              key={f.id}
              className="fileview__card"
              data-selected={selected === f.id}
              data-target={f.name}
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: i * 0.03, duration: 0.3, ease: [0.16, 1, 0.3, 1] }}
              onClick={() => {
                setSelected(f.id === selected ? null : f.id);
                impulse(0.35);
              }}
              aria-pressed={selected === f.id}
            >
              <span className="fileview__icon" data-kind={f.kind}>
                <svg width="16" height="16" viewBox="0 0 16 16">
                  {ICONS[f.kind]}
                </svg>
              </span>
              <span className="fileview__name">{f.name}</span>
              <span className="fileview__meta">
                {f.kind === 'folder' ? `${f.items} items` : f.size}
              </span>
              <span className="fileview__mod">{f.modified}</span>
            </motion.button>
          ))}
        </div>

        {active && (
          <motion.div
            className="fileview__preview"
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: 'auto' }}
            transition={{ duration: 0.28, ease: [0.16, 1, 0.3, 1] }}
          >
            <div className="fileview__preview-head">
              <span className="fileview__preview-name">{active.name}</span>
              <span className="hud-value">{active.kind.toUpperCase()}</span>
            </div>
            <div className="fileview__preview-body">
              <div>
                <span className="hud-label">Size</span>
                <span className="hud-value">{active.size}</span>
              </div>
              <div>
                <span className="hud-label">Modified</span>
                <span className="hud-value">{active.modified}</span>
              </div>
              <div>
                <span className="hud-label">Integrity</span>
                <span className="hud-value" style={{ color: 'rgb(var(--ok))' }}>
                  VERIFIED
                </span>
              </div>
            </div>
          </motion.div>
        )}
      </HolographicPanel>
    </div>
  );
}
