/* ============================================================================
   JARVIS Orb — WebGL2 renderer
   Owns the GL context and the uniform easing. React tells it the *target*
   profile; every frame it eases toward that target, which is what makes state
   changes feel like a physical system settling rather than a CSS class swap.
   A 2-D canvas fallback keeps the orb alive where WebGL2 is unavailable.
   ========================================================================== */

import { ORB_FRAG, ORB_VERT } from './orb.frag';
import type { OrbProfile } from '../../core/machine';
import { frame } from '../../core/renderBus';

interface Uniforms {
  [k: string]: WebGLUniformLocation | null;
}

export interface OrbInputs {
  profile: OrbProfile;
  accent: [number, number, number];
  accentHi: [number, number, number];
  cyan: [number, number, number];
  alert: [number, number, number];
  alertMix: number;
  reduceMotion: boolean;
  quality: number;
}

/** Eased copy of the target profile — the actual render state. */
interface Eased extends OrbProfile {
  audio: number;
  alertMix: number;
  proximity: number;
  px: number;
  py: number;
}

export class OrbRenderer {
  private gl: WebGL2RenderingContext | null = null;
  private ctx2d: CanvasRenderingContext2D | null = null;
  private program: WebGLProgram | null = null;
  private u: Uniforms = {};
  private vao: WebGLVertexArrayObject | null = null;
  private dpr = 1;
  private w = 0;
  private h = 0;
  private disposed = false;

  private eased: Eased = {
    intensity: 0,
    spin: 0.3,
    turbulence: 0.3,
    density: 0.1,
    glow: 0.4,
    breath: 0.5,
    hueShift: 0,
    spread: 0.8,
    audio: 0,
    alertMix: 0,
    proximity: 1,
    px: 0,
    py: 0,
  };

  constructor(private canvas: HTMLCanvasElement) {
    const gl = canvas.getContext('webgl2', {
      alpha: true,
      antialias: false,
      premultipliedAlpha: true,
      powerPreference: 'high-performance',
      desynchronized: true,
    });
    if (gl) {
      this.gl = gl;
      this.init(gl);
    } else {
      this.ctx2d = canvas.getContext('2d');
    }
  }

  get usingWebGL(): boolean {
    return !!this.gl && !!this.program;
  }

  private init(gl: WebGL2RenderingContext): void {
    const vs = this.compile(gl, gl.VERTEX_SHADER, ORB_VERT);
    const fs = this.compile(gl, gl.FRAGMENT_SHADER, ORB_FRAG);
    if (!vs || !fs) {
      this.gl = null;
      this.ctx2d = this.canvas.getContext('2d');
      return;
    }
    const p = gl.createProgram()!;
    gl.attachShader(p, vs);
    gl.attachShader(p, fs);
    gl.linkProgram(p);
    if (!gl.getProgramParameter(p, gl.LINK_STATUS)) {
      // Link failure → fall back rather than render nothing.
      console.warn('[orb] link failed:', gl.getProgramInfoLog(p));
      this.gl = null;
      this.ctx2d = this.canvas.getContext('2d');
      return;
    }
    gl.deleteShader(vs);
    gl.deleteShader(fs);
    this.program = p;
    this.vao = gl.createVertexArray();

    const names = [
      'uRes', 'uTime', 'uAccent', 'uAccentHi', 'uCyan', 'uAlert', 'uIntensity',
      'uSpin', 'uTurbulence', 'uDensity', 'uGlow', 'uBreath', 'uHueShift',
      'uSpread', 'uAudio', 'uImpulse', 'uPointer', 'uProximity', 'uAlertMix',
      'uQuality', 'uReduceMotion',
    ];
    for (const n of names) this.u[n] = gl.getUniformLocation(p, n);

    gl.disable(gl.DEPTH_TEST);
    gl.enable(gl.BLEND);
    gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
  }

  private compile(gl: WebGL2RenderingContext, type: number, src: string): WebGLShader | null {
    const s = gl.createShader(type)!;
    gl.shaderSource(s, src);
    gl.compileShader(s);
    if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) {
      console.warn('[orb] compile failed:', gl.getShaderInfoLog(s));
      gl.deleteShader(s);
      return null;
    }
    return s;
  }

  resize(cssW: number, cssH: number, dpr: number): void {
    this.dpr = dpr;
    const w = Math.max(1, Math.round(cssW * dpr));
    const h = Math.max(1, Math.round(cssH * dpr));
    if (w === this.w && h === this.h) return;
    this.w = w;
    this.h = h;
    this.canvas.width = w;
    this.canvas.height = h;
    this.canvas.style.width = `${cssW}px`;
    this.canvas.style.height = `${cssH}px`;
    this.gl?.viewport(0, 0, w, h);
  }

  /** Ease every uniform toward its target. `k` is the frame-rate-independent rate. */
  private ease(inp: OrbInputs, dt: number): void {
    const e = this.eased;
    const p = inp.profile;
    // Different constants per channel: luminance settles fast, geometry slowly.
    const fast = 1 - Math.pow(0.0009, dt);
    const slow = 1 - Math.pow(0.02, dt);
    const glacial = 1 - Math.pow(0.12, dt);

    e.intensity += (p.intensity - e.intensity) * fast;
    e.glow += (p.glow - e.glow) * fast;
    e.spin += (p.spin - e.spin) * slow;
    e.turbulence += (p.turbulence - e.turbulence) * slow;
    e.density += (p.density - e.density) * slow;
    e.breath += (p.breath - e.breath) * slow;
    e.hueShift += (p.hueShift - e.hueShift) * slow;
    e.spread += (p.spread - e.spread) * glacial;
    e.alertMix += (inp.alertMix - e.alertMix) * fast;

    // Live audio: whichever envelope is hotter drives the orb.
    const audioTarget = Math.max(frame.mic, frame.tts);
    e.audio += (audioTarget - e.audio) * (1 - Math.pow(0.0002, dt));

    // Pointer parallax + proximity.
    e.px += (frame.nx - e.px) * slow;
    e.py += (frame.ny - e.py) * slow;
    e.proximity += (Math.min(1, frame.orbProximity) - e.proximity) * slow;

    frame.energy = e.intensity * 0.5 + e.audio * 0.5;
  }

  render(inp: OrbInputs, dt: number): void {
    if (this.disposed) return;
    this.ease(inp, dt);
    if (this.gl && this.program) this.renderGL(inp);
    else if (this.ctx2d) this.render2D(inp);
  }

  private renderGL(inp: OrbInputs): void {
    const gl = this.gl!;
    const e = this.eased;
    gl.useProgram(this.program);
    gl.bindVertexArray(this.vao);

    gl.uniform2f(this.u.uRes, this.w, this.h);
    gl.uniform1f(this.u.uTime, frame.t);
    gl.uniform3fv(this.u.uAccent, inp.accent);
    gl.uniform3fv(this.u.uAccentHi, inp.accentHi);
    gl.uniform3fv(this.u.uCyan, inp.cyan);
    gl.uniform3fv(this.u.uAlert, inp.alert);
    gl.uniform1f(this.u.uIntensity, e.intensity);
    gl.uniform1f(this.u.uSpin, e.spin);
    gl.uniform1f(this.u.uTurbulence, e.turbulence);
    gl.uniform1f(this.u.uDensity, e.density);
    gl.uniform1f(this.u.uGlow, e.glow);
    gl.uniform1f(this.u.uBreath, e.breath);
    gl.uniform1f(this.u.uHueShift, e.hueShift);
    gl.uniform1f(this.u.uSpread, e.spread);
    gl.uniform1f(this.u.uAudio, e.audio);
    gl.uniform1f(this.u.uImpulse, Math.min(1.6, frame.impulse));
    gl.uniform2f(this.u.uPointer, e.px, e.py);
    gl.uniform1f(this.u.uProximity, e.proximity);
    gl.uniform1f(this.u.uAlertMix, e.alertMix);
    gl.uniform1f(this.u.uQuality, inp.quality);
    gl.uniform1f(this.u.uReduceMotion, inp.reduceMotion ? 1 : 0);

    gl.clearColor(0, 0, 0, 0);
    gl.clear(gl.COLOR_BUFFER_BIT);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
  }

  /** Canvas-2D fallback: same silhouette, far cheaper. */
  private render2D(inp: OrbInputs): void {
    const c = this.ctx2d!;
    const e = this.eased;
    const w = this.w;
    const h = this.h;
    const cx = w / 2;
    const cy = h / 2;
    const R = Math.min(w, h) * 0.2;
    const [ar, ag, ab] = inp.accent.map((v) => Math.round(Math.pow(v, 1 / 2.2) * 255));
    const [br, bg, bb] = inp.accentHi.map((v) => Math.round(Math.pow(v, 1 / 2.2) * 255));

    c.clearRect(0, 0, w, h);
    c.globalCompositeOperation = 'lighter';

    const scale = 1 + Math.sin(frame.t * 0.55) * 0.02 * e.breath + e.audio * 0.05;

    // Halo
    const halo = c.createRadialGradient(cx, cy, R * 0.3, cx, cy, R * 3.4 * e.glow);
    halo.addColorStop(0, `rgba(${ar},${ag},${ab},${0.34 * e.intensity})`);
    halo.addColorStop(0.5, `rgba(${ar},${ag},${ab},${0.08 * e.intensity})`);
    halo.addColorStop(1, 'rgba(0,0,0,0)');
    c.fillStyle = halo;
    c.fillRect(0, 0, w, h);

    // Core
    const core = c.createRadialGradient(cx, cy, 0, cx, cy, R * scale);
    core.addColorStop(0, `rgba(${br},${bg},${bb},${0.95 * e.intensity})`);
    core.addColorStop(0.55, `rgba(${ar},${ag},${ab},${0.55 * e.intensity})`);
    core.addColorStop(1, 'rgba(0,0,0,0)');
    c.fillStyle = core;
    c.beginPath();
    c.arc(cx, cy, R * 1.6 * scale, 0, Math.PI * 2);
    c.fill();

    // Rings
    c.lineWidth = Math.max(1, this.dpr);
    for (let i = 0; i < 3; i++) {
      const rr = R * (2.05 + i * 0.42 * e.spread) * scale;
      const tilt = frame.t * e.spin * (0.12 + i * 0.055) + i * 2.1;
      const ecc = 0.42 + 0.3 * Math.sin(frame.t * 0.23 + i * 1.7);
      c.save();
      c.translate(cx, cy);
      c.rotate(tilt);
      c.scale(1, Math.max(0.12, ecc));
      c.strokeStyle = `rgba(${ar},${ag},${ab},${0.4 * e.intensity})`;
      c.beginPath();
      c.arc(0, 0, rr, 0, Math.PI * 2);
      c.stroke();
      c.restore();
    }

    // Particles
    const count = Math.round(26 * inp.quality * (0.4 + e.density));
    for (let i = 0; i < count; i++) {
      const seed = (Math.sin(i * 12.9898) * 43758.5453) % 1;
      const s = Math.abs(seed);
      const orbitR = R * (1.45 + s * 1.85);
      const phase = s * Math.PI * 2 + frame.t * (0.18 + s * 0.42) * e.spin;
      const incl = (s - 0.5) * 1.25;
      const x = cx + Math.cos(phase) * orbitR * scale;
      const y = cy + Math.sin(phase) * Math.cos(incl) * orbitR * scale;
      c.fillStyle = `rgba(${br},${bg},${bb},${0.5 * e.intensity})`;
      c.beginPath();
      c.arc(x, y, Math.max(1, 1.6 * this.dpr), 0, Math.PI * 2);
      c.fill();
    }

    c.globalCompositeOperation = 'source-over';
  }

  dispose(): void {
    this.disposed = true;
    const gl = this.gl;
    if (gl) {
      if (this.program) gl.deleteProgram(this.program);
      if (this.vao) gl.deleteVertexArray(this.vao);
    }
    this.gl = null;
    this.ctx2d = null;
  }
}
