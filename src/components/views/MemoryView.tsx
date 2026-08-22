/* ============================================================================
   JARVIS — Memory core
   A constellation of memory nodes clustered by semantic group.

   Rendering split: the canvas draws the field (hundreds of edges + glows) while
   the DOM carries only labels and the inspector. Labels are positioned
   imperatively from the same rAF loop that drifts the nodes, so text tracks the
   nodes exactly without re-rendering React each frame.
   ========================================================================== */

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { motion } from 'framer-motion';
import { HolographicPanel } from '../HolographicPanel/HolographicPanel';
import { onFrame } from '../../core/renderBus';
import { memory } from '../../services';
import type { MemoryClusterId, MemoryNode } from '../../core/types';
import './memory.css';

interface Placed extends MemoryNode {
  /** Base screen position, recomputed on resize. */
  bx: number;
  by: number;
  r: number;
  phase: number;
}

export function MemoryView() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const wrapRef = useRef<HTMLDivElement>(null);
  const labelRefs = useRef<Map<string, HTMLSpanElement>>(new Map());

  const [query, setQuery] = useState('');
  const [selected, setSelected] = useState<MemoryNode | null>(null);
  const [hovered, setHovered] = useState<string | null>(null);
  const [activeCluster, setActiveCluster] = useState<MemoryClusterId | null>(null);
  /** Placed nodes live in state so labels can render; updated only on resize. */
  const [placed, setPlaced] = useState<Placed[]>([]);

  const clusters = useMemo(() => memory.getClusters(), []);
  const allNodes = useMemo(() => memory.getNodes(), []);

  const visible = useMemo(() => {
    let list = query ? memory.search(query) : allNodes;
    if (activeCluster) list = list.filter((n) => n.cluster === activeCluster);
    return list;
  }, [query, activeCluster, allNodes]);

  const visibleIds = useMemo(() => new Set(visible.map((n) => n.id)), [visible]);

  /* Live refs for the render loop — avoids re-subscribing on every hover. */
  const placedRef = useRef<Placed[]>([]);
  placedRef.current = placed;
  const hoverRef = useRef<string | null>(null);
  hoverRef.current = hovered;
  const visibleRef = useRef(visibleIds);
  visibleRef.current = visibleIds;
  const selectedRef = useRef<string | null>(null);
  selectedRef.current = selected?.id ?? null;

  /* ---- Layout ------------------------------------------------------------ */
  useEffect(() => {
    const wrap = wrapRef.current;
    const canvas = canvasRef.current;
    if (!wrap || !canvas) return;

    const relayout = () => {
      const rect = wrap.getBoundingClientRect();
      if (rect.width < 10 || rect.height < 10) return;
      const cx = rect.width / 2;
      const cy = rect.height / 2;
      // Fit the normalised (-1..1) field, favouring the wider axis a little.
      const sy = rect.height * 0.42;
      const sx = Math.min(rect.width * 0.42, sy * 1.7);

      setPlaced(
        allNodes.map((n, i) => ({
          ...n,
          bx: cx + n.pos.x * sx,
          by: cy + n.pos.y * sy,
          r: 2.5 + n.strength * 4.5,
          phase: i * 0.7,
        })),
      );
    };

    relayout();
    const ro = new ResizeObserver(relayout);
    ro.observe(wrap);
    return () => ro.disconnect();
  }, [allNodes]);

  /* ---- Render loop -------------------------------------------------------- */
  useEffect(() => {
    const canvas = canvasRef.current;
    const wrap = wrapRef.current;
    if (!canvas || !wrap) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let W = 0;
    let H = 0;

    const fit = () => {
      const rect = wrap.getBoundingClientRect();
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      W = rect.width;
      H = rect.height;
      canvas.width = Math.round(W * dpr);
      canvas.height = Math.round(H * dpr);
      canvas.style.width = `${W}px`;
      canvas.style.height = `${H}px`;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };
    fit();
    const ro = new ResizeObserver(fit);
    ro.observe(wrap);

    const ox: number[] = [];
    const oy: number[] = [];

    const off = onFrame((f) => {
      const nodes = placedRef.current;
      if (!nodes.length || W === 0) return;

      const style = getComputedStyle(canvas);
      const accent = style.getPropertyValue('--accent').trim().split(/[\s,]+/).join(',');
      const bright = style.getPropertyValue('--accent-bright').trim().split(/[\s,]+/).join(',');

      const vis = visibleRef.current;
      const hov = hoverRef.current;
      const sel = selectedRef.current;

      ctx.clearRect(0, 0, W, H);

      // Per-node drift, computed once and reused by edges, glyphs and labels.
      for (let i = 0; i < nodes.length; i++) {
        const n = nodes[i];
        ox[i] = Math.sin(f.t * 0.32 + n.phase) * 5;
        oy[i] = Math.cos(f.t * 0.27 + n.phase * 1.3) * 5;
      }

      // ---- Edges: within-cluster only, so structure stays readable.
      ctx.lineWidth = 0.7;
      const maxLen = Math.min(W, H) * 0.24;
      for (let i = 0; i < nodes.length; i++) {
        const a = nodes[i];
        if (!vis.has(a.id)) continue;
        for (let j = i + 1; j < nodes.length; j++) {
          const b = nodes[j];
          if (b.cluster !== a.cluster || !vis.has(b.id)) continue;
          const ax = a.bx + ox[i];
          const ay = a.by + oy[i];
          const bx = b.bx + ox[j];
          const by = b.by + oy[j];
          if (Math.hypot(bx - ax, by - ay) > maxLen) continue;
          const near = hov === a.id || hov === b.id || sel === a.id || sel === b.id;
          ctx.strokeStyle = `rgba(${accent},${near ? 0.42 : 0.13})`;
          ctx.beginPath();
          ctx.moveTo(ax, ay);
          ctx.lineTo(bx, by);
          ctx.stroke();
        }
      }

      // ---- Nodes
      for (let i = 0; i < nodes.length; i++) {
        const n = nodes[i];
        const on = vis.has(n.id);
        const x = n.bx + ox[i];
        const y = n.by + oy[i];
        const isHover = hov === n.id;
        const isSel = sel === n.id;
        const pulse = 1 + Math.sin(f.t * 1.6 + n.phase) * 0.09;
        const r = n.r * pulse * (isHover || isSel ? 1.5 : 1);
        const alpha = on ? 0.35 + n.strength * 0.65 : 0.07;

        const g = ctx.createRadialGradient(x, y, 0, x, y, r * 5);
        g.addColorStop(0, `rgba(${bright},${alpha * 0.5})`);
        g.addColorStop(1, 'rgba(0,0,0,0)');
        ctx.fillStyle = g;
        ctx.beginPath();
        ctx.arc(x, y, r * 5, 0, Math.PI * 2);
        ctx.fill();

        ctx.fillStyle = `rgba(${isSel || isHover ? bright : accent},${alpha})`;
        ctx.beginPath();
        ctx.arc(x, y, r, 0, Math.PI * 2);
        ctx.fill();

        if (isSel) {
          ctx.strokeStyle = `rgba(${bright},0.85)`;
          ctx.lineWidth = 1;
          ctx.beginPath();
          ctx.arc(x, y, r + 6 + Math.sin(f.t * 3) * 1.5, 0, Math.PI * 2);
          ctx.stroke();
          ctx.lineWidth = 0.7;
        }

        // Labels ride the same drift, written straight to the DOM.
        const el = labelRefs.current.get(n.id);
        if (el) {
          el.style.transform = `translate3d(${(x).toFixed(1)}px, ${(y - n.r - 11).toFixed(1)}px, 0) translateX(-50%)`;
          const show = on && (n.strength > 0.72 || isHover || isSel);
          el.style.opacity = show ? '1' : '0';
        }
      }
    });

    return () => {
      off();
      ro.disconnect();
    };
  }, []);

  /* ---- Hit testing -------------------------------------------------------- */
  const pick = useCallback(
    (clientX: number, clientY: number): Placed | null => {
      const wrap = wrapRef.current;
      if (!wrap) return null;
      const rect = wrap.getBoundingClientRect();
      const x = clientX - rect.left;
      const y = clientY - rect.top;
      let best: Placed | null = null;
      let bestD = 20;
      for (const n of placedRef.current) {
        if (!visibleIds.has(n.id)) continue;
        const d = Math.hypot(n.bx - x, n.by - y);
        if (d < bestD) {
          bestD = d;
          best = n;
        }
      }
      return best;
    },
    [visibleIds],
  );

  return (
    <div className="memview">
      <div
        ref={wrapRef}
        className="memview__field"
        onPointerMove={(e) => setHovered(pick(e.clientX, e.clientY)?.id ?? null)}
        onPointerLeave={() => setHovered(null)}
        onClick={(e) => {
          const n = pick(e.clientX, e.clientY);
          if (n) setSelected(n);
        }}
      >
        <canvas ref={canvasRef} className="memview__canvas" />
        {placed.map((n) => (
          <span
            key={n.id}
            ref={(el) => {
              if (el) labelRefs.current.set(n.id, el);
              else labelRefs.current.delete(n.id);
            }}
            className="memview__label"
            data-hover={hovered === n.id || selected?.id === n.id}
          >
            {n.label}
          </span>
        ))}
      </div>

      <HolographicPanel
        className="memview__panel memview__panel--index"
        title="Memory Core"
        meta={`${visible.length}/${allNodes.length} NODES`}
        from="left"
      >
        <input
          className="memview__search"
          placeholder="Search memory…"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          data-target="Memory search"
          aria-label="Search memory"
        />
        <ul className="memview__clusters">
          {clusters.map((c) => (
            <li key={c.id}>
              <button
                className="memview__cluster"
                data-active={activeCluster === c.id}
                data-target={c.label}
                onClick={() => setActiveCluster(activeCluster === c.id ? null : c.id)}
                aria-pressed={activeCluster === c.id}
              >
                <span className="memview__cluster-dot" style={{ ['--h' as string]: c.hue }} />
                <span className="memview__cluster-label">{c.label}</span>
                <span className="memview__cluster-count">{c.count}</span>
              </button>
            </li>
          ))}
        </ul>
      </HolographicPanel>

      <HolographicPanel
        className="memview__panel memview__panel--detail"
        title="Node"
        meta={selected ? 'SELECTED' : 'NONE'}
        from="right"
      >
        {selected ? (
          <motion.div
            key={selected.id}
            className="memview__detail"
            initial={{ opacity: 0, y: 6 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.24 }}
          >
            <span className="memview__detail-cluster">{selected.cluster}</span>
            <h3 className="memview__detail-title">{selected.label}</h3>
            <p className="memview__detail-body">{selected.detail}</p>
            <div className="memview__detail-meta">
              <div>
                <span className="hud-label">Strength</span>
                <span className="memview__strength">
                  <span style={{ width: `${selected.strength * 100}%` }} />
                </span>
              </div>
              <div>
                <span className="hud-label">Recalled</span>
                <span className="hud-value">
                  {new Date(selected.at).toLocaleDateString('en-GB', {
                    day: '2-digit',
                    month: 'short',
                  })}
                </span>
              </div>
            </div>
          </motion.div>
        ) : (
          <p className="memview__empty">Select a node to inspect its contents.</p>
        )}
      </HolographicPanel>

      <div className="memview__timeline" aria-hidden="true">
        <span className="hud-label">Timeline</span>
        <div className="memview__timeline-track">
          {allNodes.map((n) => {
            const age = (Date.now() - n.at) / (1000 * 60 * 60 * 24 * 220);
            return (
              <span
                key={n.id}
                className="memview__timeline-mark"
                style={{
                  left: `${Math.max(0, Math.min(100, (1 - age) * 100))}%`,
                  opacity: 0.25 + n.strength * 0.7,
                }}
              />
            );
          })}
        </div>
        <div className="memview__timeline-labels">
          <span className="hud-value">220d</span>
          <span className="hud-value">now</span>
        </div>
      </div>
    </div>
  );
}
