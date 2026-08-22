/* ============================================================================
   JARVIS Orb — fragment shader
   A layered volumetric core rendered in a single full-quad pass:
     · fresnel-shelled inner sphere with domain-warped noise (the "mind")
     · translucent middle shells that separate under load
     · holographic outer rings on independent axes
     · orbiting particle field, resolved analytically (no geometry)
     · expanding energy waves driven by the speech envelope
     · soft volumetric bloom
   Everything is driven by uniforms so state transitions are continuous.
   ========================================================================== */

export const ORB_FRAG = /* glsl */ `#version 300 es
precision highp float;

out vec4 fragColor;

uniform vec2  uRes;         // canvas size in device px
uniform float uTime;
uniform vec3  uAccent;      // linear rgb
uniform vec3  uAccentHi;
uniform vec3  uCyan;
uniform vec3  uAlert;
uniform float uIntensity;   // core luminance
uniform float uSpin;        // ring angular velocity
uniform float uTurbulence;  // surface noise energy
uniform float uDensity;     // particle density 0..1
uniform float uGlow;        // volumetric radius
uniform float uBreath;      // breathing amplitude
uniform float uHueShift;    // -1..1 toward alert/cyan
uniform float uSpread;      // ring separation
uniform float uAudio;       // 0..1 live envelope (mic or tts)
uniform float uImpulse;     // 0..1.6 one-shot
uniform vec2  uPointer;     // -1..1 parallax
uniform float uProximity;   // 0 = cursor on orb, 1 = far
uniform float uAlertMix;    // 0..1
uniform float uQuality;     // 0..1 → particle/step budget
uniform float uReduceMotion;

#define TAU 6.2831853

// ---- hash / noise --------------------------------------------------------
float hash11(float p){ p = fract(p*0.1031); p *= p+33.33; p *= p+p; return fract(p); }
vec2  hash22(vec2 p){
  vec3 p3 = fract(vec3(p.xyx)*vec3(0.1031,0.1030,0.0973));
  p3 += dot(p3, p3.yzx+33.33);
  return fract((p3.xx+p3.yz)*p3.zy);
}
float hash21(vec2 p){
  vec3 p3 = fract(vec3(p.xyx)*0.1031);
  p3 += dot(p3, p3.yzx+33.33);
  return fract((p3.x+p3.y)*p3.z);
}

float vnoise(vec2 p){
  vec2 i = floor(p), f = fract(p);
  vec2 u = f*f*(3.0-2.0*f);
  float a = hash21(i), b = hash21(i+vec2(1,0));
  float c = hash21(i+vec2(0,1)), d = hash21(i+vec2(1,1));
  return mix(mix(a,b,u.x), mix(c,d,u.x), u.y);
}

float fbm(vec2 p, int oct){
  float s = 0.0, a = 0.5;
  mat2 rot = mat2(0.8, 0.6, -0.6, 0.8);
  for(int i=0;i<5;i++){
    if(i>=oct) break;
    s += a*vnoise(p);
    p = rot*p*2.02;
    a *= 0.5;
  }
  return s;
}

// Domain-warped fbm — gives the core its slow, thoughtful churn.
float warp(vec2 p, float t, int oct){
  vec2 q = vec2(fbm(p + vec2(0.0, t*0.15), oct), fbm(p + vec2(5.2, 1.3 - t*0.11), oct));
  vec2 r = vec2(fbm(p + 3.4*q + vec2(1.7, 9.2), oct), fbm(p + 3.4*q + vec2(8.3, 2.8), oct));
  return fbm(p + 3.0*r, oct);
}

mat2 rot2(float a){ float c=cos(a), s=sin(a); return mat2(c,-s,s,c); }

// Soft additive falloff used for every luminous element.
float bloom(float d, float r, float soft){
  return pow(clamp(1.0 - d/max(r,1e-4), 0.0, 1.0), soft);
}

// Anti-aliased ring.
float ringAA(float d, float r, float w){
  float e = fwidth(d) * 1.2 + 1e-5;
  return smoothstep(w + e, w - e, abs(d - r));
}

void main(){
  vec2 frag = gl_FragCoord.xy;
  vec2 uv = (frag - 0.5*uRes) / min(uRes.x, uRes.y);

  float t = uTime;
  float mo = 1.0 - uReduceMotion * 0.82;   // motion scalar

  // Breathing + audio-reactive scale. Kept small: the orb should feel massive,
  // and massive things don't bounce.
  float breath = sin(t*0.55) * 0.5 + 0.5;
  float scale = 1.0
    + breath * 0.026 * uBreath * mo
    + uAudio * 0.055
    + uImpulse * 0.05;

  // Parallax: the orb leans very slightly toward the cursor.
  vec2 lean = uPointer * 0.018 * mo;
  vec2 p = (uv - lean) / scale;

  float r = length(p);
  float ang = atan(p.y, p.x);

  vec3 col = vec3(0.0);

  // Palette: accent → cyan, shifted toward alert red under uAlertMix.
  vec3 baseA = mix(uAccent, uCyan, clamp(uHueShift*1.6 + 0.18, 0.0, 1.0));
  vec3 baseB = mix(uAccentHi, uCyan, 0.4);
  baseA = mix(baseA, uAlert, uAlertMix);
  baseB = mix(baseB, uAlert*1.15, uAlertMix*0.8);

  const float CORE_R = 0.20;

  // ---- 1. Volumetric outer glow -----------------------------------------
  float haloR = CORE_R * (2.9 + uGlow*1.5);
  float halo = bloom(r, haloR, 2.6);
  halo += bloom(r, haloR*1.9, 4.0) * 0.5;
  col += baseA * halo * 0.32 * uIntensity * (0.85 + uAudio*0.5);

  // ---- 2. Particle field -------------------------------------------------
  // Analytic orbits: each particle is a point on an inclined ellipse. Budget
  // scales with quality so weak GPUs simply carry fewer.
  int PMAX = int(mix(28.0, 96.0, uQuality));
  float pdens = uDensity;
  for(int i=0;i<96;i++){
    if(i>=PMAX) break;
    float fi = float(i);
    float seed = hash11(fi*1.37);
    if(seed > pdens + 0.34) continue;           // sparse in idle, dense when active

    float orbitR = CORE_R * (1.45 + seed*1.85 + sin(fi)*0.12);
    float speed  = (0.18 + hash11(fi*2.7)*0.42) * uSpin * mo;
    float phase  = seed*TAU + t*speed + fi*0.61;
    float incl   = (hash11(fi*3.1) - 0.5) * 1.25;   // orbital inclination

    vec2 pp = vec2(cos(phase), sin(phase)*cos(incl)) * orbitR;
    // Gentle vertical bob so the field reads as 3-D.
    pp.y += sin(t*0.7 + fi) * 0.012;
    // Depth cue: particles on the far side dim.
    float depth = 0.55 + 0.45*sin(phase + 1.57);

    float d = length(p - pp);
    float sz = mix(0.0022, 0.0052, hash11(fi*5.3)) * (1.0 + uAudio*0.7 + uImpulse*0.9);
    float g = bloom(d, sz*7.0, 2.4);
    vec3 pc = mix(baseA, baseB, hash11(fi*7.7));
    col += pc * g * depth * (0.5 + uIntensity*0.5) * 0.9;
  }

  // ---- 3. Holographic outer rings ---------------------------------------
  // Three rings on independent axes; ellipse eccentricity fakes 3-D tilt.
  for(int i=0;i<3;i++){
    float fi = float(i);
    float rr = CORE_R * (2.05 + fi*0.42*uSpread);
    float tilt = t*uSpin*(0.12 + fi*0.055)*mo + fi*2.1;
    float ecc = 0.42 + 0.30*sin(t*0.23*mo + fi*1.7);   // breathing tilt

    vec2 rp = rot2(tilt) * p;
    rp.y /= max(ecc, 0.12);
    float rd = length(rp);

    float w = 0.0016 + 0.0009*sin(t*0.9 + fi);
    float ring = ringAA(rd, rr, w);

    // Arc gating: rings are broken, like a projected instrument.
    float a2 = atan(rp.y, rp.x);
    float gate = smoothstep(0.15, 0.55, abs(sin(a2*(1.0+fi) + t*0.5*mo)));
    gate = mix(0.35, 1.0, gate);

    // Tick marks.
    float ticks = smoothstep(0.86, 1.0, sin(a2*(36.0 + fi*18.0)));
    ring += ringAA(rd, rr, w*2.6) * ticks * 0.5;

    col += mix(baseA, baseB, 0.35+fi*0.2) * ring * gate * (0.55 + uIntensity*0.45) * 0.85;
  }

  // ---- 4. Translucent middle shells -------------------------------------
  for(int i=0;i<3;i++){
    float fi = float(i);
    float sr = CORE_R * (1.16 + fi*0.19*uSpread);
    float shell = ringAA(r, sr, 0.010 + 0.004*sin(t*0.8 + fi*2.0));
    // Fresnel-ish rim brightening.
    float rim = pow(clamp(r/sr, 0.0, 1.0), 6.0);
    col += mix(baseA, baseB, 0.5) * shell * 0.16 * rim * (0.6 + uAudio*0.6);
  }

  // ---- 5. Core -----------------------------------------------------------
  float coreMask = smoothstep(CORE_R, CORE_R*0.86, r);
  if(coreMask > 0.001){
    // Spherical remap so the noise wraps like a surface, not a flat disc.
    float z = sqrt(max(0.0, 1.0 - pow(clamp(r/CORE_R,0.0,1.0), 2.0)));
    vec3 sph = vec3(p/CORE_R, z);
    vec2 nuv = vec2(atan(sph.x, sph.z), asin(clamp(sph.y,-1.0,1.0)));

    int oct = uQuality > 0.55 ? 4 : 3;
    float n = warp(nuv*2.1 + vec2(t*0.07*mo, 0.0), t*mo*(0.5 + uTurbulence), oct);
    float n2 = warp(nuv*4.3 - vec2(t*0.11*mo, t*0.04*mo), t*mo*0.8, oct-1);
    float energy = mix(n, n2, 0.4) * (0.7 + uTurbulence*0.65);

    // Fresnel shell — bright limb, translucent centre.
    float fres = pow(1.0 - z, 2.2);

    vec3 core = mix(baseA*0.55, baseB, clamp(energy*1.35, 0.0, 1.0));
    core += baseB * fres * 0.85;
    // Hot nucleus.
    core += baseB * bloom(r, CORE_R*0.55, 2.2) * (0.5 + uAudio*0.85 + uImpulse*0.6);
    // Filament highlights: thin bright veins in the plasma.
    float fil = smoothstep(0.72, 0.95, energy);
    core += baseB * fil * 0.55 * (0.6 + uTurbulence*0.7);

    col += core * coreMask * uIntensity * 1.15;
  }

  // ---- 6. Energy waves (speech) -----------------------------------------
  // Three staggered expanding rings, amplitude tied to the audio envelope.
  float waveAmp = uAudio*0.9 + uImpulse*0.7;
  if(waveAmp > 0.01){
    for(int i=0;i<3;i++){
      float fi = float(i);
      float ph = fract(t*0.42*mo + fi*0.333);
      float wr = CORE_R * (1.0 + ph*2.6);
      float fade = (1.0 - ph) * (1.0 - ph);
      float w = ringAA(r, wr, 0.0035 + ph*0.006);
      col += baseB * w * fade * waveAmp * 0.7;
    }
  }

  // ---- 7. Audio-reactive radial waveform --------------------------------
  // A silhouette of the spectrum wrapped around the orb, only when audible.
  if(uAudio > 0.02){
    float bars = 96.0;
    float idx = floor((ang + 3.14159) / TAU * bars);
    float amp = (hash11(idx*0.317 + floor(t*18.0)*0.011) * 0.6 + 0.4);
    // Smooth neighbours so it reads as a waveform, not a bar chart.
    float amp2 = (hash11((idx+1.0)*0.317 + floor(t*18.0)*0.011) * 0.6 + 0.4);
    float fr = fract((ang + 3.14159) / TAU * bars);
    amp = mix(amp, amp2, smoothstep(0.0,1.0,fr));

    float wr = CORE_R*1.36 + amp * uAudio * 0.085;
    float w = ringAA(r, wr, 0.0022);
    col += mix(baseB, baseA, 0.3) * w * uAudio * 1.25;
  }

  // ---- 8. Cursor proximity response -------------------------------------
  // A faint interference bloom on the side nearest the cursor.
  float prox = 1.0 - clamp(uProximity, 0.0, 1.0);
  if(prox > 0.01){
    vec2 dir = normalize(uPointer + 1e-5);
    float facing = clamp(dot(normalize(p + 1e-5), dir), 0.0, 1.0);
    col += baseB * pow(facing, 3.0) * bloom(r, CORE_R*2.1, 3.0) * prox * 0.28;
  }

  // ---- 9. Scanline + grain -----------------------------------------------
  // Holographic projection artefacts, extremely subtle.
  float scan = sin((frag.y + t*38.0) * 1.4) * 0.5 + 0.5;
  col *= 1.0 - scan * 0.022;
  float grain = hash21(frag + fract(t)*137.0);
  col += (grain - 0.5) * 0.012;

  // ---- Tonemap ------------------------------------------------------------
  // Filmic-ish curve keeps hot cores from clipping to flat white.
  col = col / (1.0 + col*0.62);
  col = pow(max(col, 0.0), vec3(0.9));

  // Alpha from luminance so the canvas composites over the page background.
  float a = clamp(max(col.r, max(col.g, col.b)) * 1.5, 0.0, 1.0);
  fragColor = vec4(col, a);
}
`;

export const ORB_VERT = /* glsl */ `#version 300 es
precision highp float;
const vec2 P[3] = vec2[3](vec2(-1.0,-1.0), vec2(3.0,-1.0), vec2(-1.0,3.0));
void main(){ gl_Position = vec4(P[gl_VertexID], 0.0, 1.0); }
`;
