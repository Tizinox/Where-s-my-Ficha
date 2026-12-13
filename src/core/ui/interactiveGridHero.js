/**
 * src/core/ui/interactiveGridHero.js
 *
 * Fondo interactivo de Configuración basado en OriginKit "mauve-lattice" (preset: base).
 *
 * Características:
 * - Shader WebGL 2 nativo (con fallback automático a WebGL 1, cero dependencias externas)
 * - Celosía diagonal de cápsulas luminosas con campo fbm en deriva, destellos sutiles y tinte cálido/frío
 * - Lente lupa interactiva bajo el puntero (magnificación radial sin pliegues + realce por cápsula + boost al presionar)
 * - Paleta fiel al preset base de mauve-lattice por defecto, adaptable a kits de color personalizados y superficies claras
 * - Consumo 0% GPU/CPU fuera de Configuración, con la pestaña oculta o cuando el usuario desactiva el fondo animado
 */

const MAUVE_BASE_BG = [0.03, 0.03, 0.04];
const MAUVE_BASE_COLOR = [0.23, 0.18, 0.55];
const MAUVE_ACCENT_COLOR = [0.91, 0.42, 0.57];
const MAUVE_HIGHLIGHT_COLOR = [0.94, 0.82, 0.93];
const MAUVE_WARM_COLOR = [0xc2 / 255, 0x5a / 255, 0x78 / 255]; // #C25A78
const MAUVE_COOL_COLOR = [0x5b / 255, 0x3f / 255, 0x9e / 255]; // #5B3F9E

const ADVANCED_DEFAULTS = {
  angle: 57,
  density: 35,
  speed: 50,
  scale: 100,
  hover: 50,
  dashLen: 58,
  dashThick: 9,
  laneGap: 17,
  pitch: 70,
  stagger: 50,
  jitter: 30,
  travel: 4,
  cycleS: 8,
  laneVar: 25,
  noiseScale: 170,
  stretch: 160,
  drift: 16,
  evolve: 6,
  contrast: 120,
  level: 18,
  range: 60,
  dashJitter: 16,
  muted: 40,
  twinkle: 8,
  twinkleRise: 400,
  twinkleFall: 800,
  tint: 50,
  tintScale: 40,
  hoverRadius: 12,
  hoverBoost: 40,
  edgeSoft: 100,
  seed: 3,
  grain: 0,
  vignette: 0,
};

const VERT_GL2 = `#version 300 es
in vec2 aPos;
void main() { gl_Position = vec4(aPos, 0.0, 1.0); }`;

const VERT_GL1 = `attribute vec2 aPos;
void main() { gl_Position = vec4(aPos, 0.0, 1.0); }`;

const FRAG_BODY = `
precision highp float;
uniform vec2 uRes;
uniform float uTime;
uniform vec2 uMouse;
uniform float uHover;
uniform float uPress;
uniform vec3 uBg;
uniform vec3 uBase;
uniform vec3 uAccent;
uniform float uScale;
uniform float uAngle;
uniform vec4 uGeo;
uniform vec4 uLane;
uniform vec4 uField;
uniform vec4 uLevel;
uniform vec4 uTw;
uniform vec4 uTint;
uniform vec4 uFx;
uniform vec4 uRange;
uniform vec3 uHi;
uniform vec3 uWarm;
uniform vec3 uCool;
__OUT_DECL__

float h21(vec2 p) {
  vec3 p3 = fract(vec3(p.xyx) * 0.1031);
  p3 += dot(p3, p3.yzx + 33.33);
  return fract((p3.x + p3.y) * p3.z);
}

float h31(vec3 p3) {
  p3 = fract(p3 * 0.1031);
  p3 += dot(p3, p3.zyx + 31.32);
  return fract((p3.x + p3.y) * p3.z);
}

float vnoise(vec3 p) {
  vec3 i = floor(p);
  vec3 f = fract(p);
  f = f * f * (3.0 - 2.0 * f);
  float a = h31(i);
  float b = h31(i + vec3(1.0, 0.0, 0.0));
  float c = h31(i + vec3(0.0, 1.0, 0.0));
  float d = h31(i + vec3(1.0, 1.0, 0.0));
  float e = h31(i + vec3(0.0, 0.0, 1.0));
  float g = h31(i + vec3(1.0, 0.0, 1.0));
  float hh = h31(i + vec3(0.0, 1.0, 1.0));
  float k = h31(i + vec3(1.0, 1.0, 1.0));
  return mix(
    mix(mix(a, b, f.x), mix(c, d, f.x), f.y),
    mix(mix(e, g, f.x), mix(hh, k, f.x), f.y),
    f.z
  );
}

float fbm(vec3 p) {
  float s = 0.0;
  float a = 0.5;
  for (int i = 0; i < 4; i++) {
    s += a * vnoise(p);
    p = p * 2.03 + vec3(7.1, 3.7, 1.3);
    a *= 0.5;
  }
  return s / 0.9375;
}

vec3 ramp(float x) {
  vec3 s0 = uBase * 0.2;
  vec3 s1 = uBase * 0.38;
  vec3 s2 = uBase * 0.62;
  if (x < 0.25) return mix(s0, s1, x / 0.25);
  if (x < 0.5) return mix(s1, s2, (x - 0.25) / 0.25);
  if (x < 0.72) return mix(s2, uBase, (x - 0.5) / 0.22);
  if (x < 0.9) return mix(uBase, uAccent, (x - 0.72) / 0.18);
  return mix(uAccent, uHi, (x - 0.9) / 0.1);
}

void main() {
  float sc = max(uScale, 0.05);
  float ry = max(uRes.y, 1.0);
  vec2 p = (gl_FragCoord.xy - 0.5 * uRes) / ry / sc;
  float px = 1.0 / max(ry * sc, 1.0);
  vec2 dir = vec2(cos(uAngle), -sin(uAngle));
  vec2 nrm = vec2(sin(uAngle), cos(uAngle));

  // Pointer lens: la celosía bajo el puntero se magnifica suavemente como una lupa
  vec2 m = (uMouse - 0.5) * uRes / ry / sc;
  float R = max(uTint.z / sc, 1e-3);
  vec2 dm = p - m;
  float fall = exp(-dot(dm, dm) / (R * R));
  float lens = clamp(0.3 * uHover * uFx.z * (1.0 + 0.5 * uPress), 0.0, 0.85) * fall;
  p = m + dm * (1.0 - lens);
  px *= 1.0 - lens;

  float lanePitch = max(uGeo.z, 1e-3);
  float pitch = max(uGeo.w, 1e-3);
  float L = min(uGeo.x, pitch * 0.98);
  float T = min(min(uGeo.y, lanePitch * 0.98), L);
  float roundK = clamp(uRange.w, 0.12, 1.0);
  float r = 0.5 * T * roundK;

  float u = dot(p, dir);
  float v = dot(p, nrm);
  float lane = floor(v / lanePitch);
  float b = (v / lanePitch - lane - 0.5) * lanePitch;

  float cyc = max(uTw.w, 0.5);
  float n = floor(uTime / cyc);
  float tc = uTime - n * cyc;
  float lh = h21(vec2(lane, uField.w * 13.7 + 1.0));
  float pitches = uLane.z + floor((lh * 2.0 - 1.0) * uLane.z * uLane.w + 0.5);
  float shift = tc / cyc * pitches * pitch;
  float off = (uLane.x * lane + uLane.y * h21(vec2(lane * 1.37, 7.0 + uField.w))) * pitch;
  float uu = u - shift + off;
  float cell = floor(uu / pitch);
  float a = (uu / pitch - cell - 0.5) * pitch;

  float hl = max(0.5 * L - r, 0.0);
  float hb = max(0.5 * T - r, 0.0);
  vec2 qBox = abs(vec2(a, b)) - vec2(hl, hb);
  float d = length(max(qBox, 0.0)) + min(max(qBox.x, qBox.y), 0.0) - r;
  float aa = max(px * uFx.w, 1e-6);
  float cov = clamp(0.5 - d / aa, 0.0, 1.0);

  vec3 col = uBg;
  if (cov > 0.0) {
    float uc = (cell + 0.5) * pitch + shift - off;
    vec2 c = dir * uc + nrm * (lane + 0.5) * lanePitch;
    float id = cell - n * pitches;

    vec2 cq = c - nrm * (uField.y / cyc) * uTime;
    vec2 q = vec2(dot(cq, dir) / max(uRange.y, 0.1), dot(cq, nrm));
    float f = fbm(vec3(q * uField.x + uField.w * 3.17, uTime * uField.z));
    float jit = (h21(vec2(id * 0.913, lane * 1.71) + uField.w) - 0.5) * 2.0 * uLevel.z;
    float x = clamp((f - uLevel.y) / max(uRange.x, 1e-3) + jit, 0.0, 1.0);
    x = pow(x, max(uLevel.x, 0.1));

    // Destello ocasional de cápsulas ya iluminadas por una nube
    float th = h21(vec2(id * 0.731 + 11.0, lane * 1.91 + uField.w));
    if (th < uTw.x) {
      float ph = mod(tc + h21(vec2(lane * 0.57, id * 0.39) + 3.3) * cyc, cyc);
      float rise = max(uTw.y, 1e-3);
      float env = smoothstep(0.0, rise, ph) * (1.0 - smoothstep(rise, rise + max(uTw.z, 1e-3), ph));
      x = mix(x, 1.0, env * 0.85 * smoothstep(0.35, 0.75, x));
    }

    // Realce interactivo bajo la lupa (mantiene color plano por cápsula)
    float hv = uHover * uFx.z * (1.0 - smoothstep(0.0, R, length(c - m)));
    x = clamp(x + hv * uTint.w * (1.0 + 0.5 * uPress), 0.0, 1.0);

    vec3 dc = ramp(x);
    vec3 lw = vec3(0.299, 0.587, 0.114);
    float tn = clamp((fbm(vec3(q * uField.x * uTint.y + 19.7 + uField.w, uTime * uField.z * 0.5 + 4.0)) - 0.5) * 3.0, -1.0, 1.0);
    float lum = dot(dc, lw);
    vec3 warmT = uWarm / max(dot(uWarm, lw), 1e-3) * lum;
    vec3 coolT = uCool / max(dot(uCool, lw), 1e-3) * lum;
    dc = mix(dc, tn > 0.0 ? warmT : coolT, uTint.x * abs(tn));

    // Desaturación armónica en tonos medios adaptada al color base del tema, manteniendo destellos vivos
    float mf = vnoise(vec3(q * uField.x * 0.6 + 41.0 + uField.w, uTime * uField.z * 0.4 + 9.0));
    lum = dot(dc, lw);
    vec3 dusty = mix(vec3(lum), uBase, 0.25);
    dc = mix(dc, dusty, uRange.z * smoothstep(0.3, 0.8, mf) * (1.0 - smoothstep(0.75, 0.95, x)));

    // En superficies claras, suavizar la mezcla contra el fondo claro para mantener legibilidad
    float blendAlpha = uLevel.w > 0.5 ? cov * 0.28 : cov;
    col = mix(uBg, clamp(dc, 0.0, 1.0), blendAlpha);
  }

  vec2 uv = gl_FragCoord.xy / max(uRes, vec2(1.0));
  float vd = length((uv - 0.5) * vec2(uRes.x / ry, 1.0));
  col *= 1.0 - uFx.y * smoothstep(0.35, 1.0, vd);
  col += (h21(gl_FragCoord.xy + fract(uTime * 7.0) * 311.0) - 0.5) * uFx.x * 0.2;
  __OUT_WRITE__ = vec4(clamp(col, 0.0, 1.0), 1.0);
}`;

const FRAG_GL2 = `#version 300 es\n${FRAG_BODY.replace('__OUT_DECL__', 'out vec4 outColor;').replace('__OUT_WRITE__', 'outColor')}`;
const FRAG_GL1 = FRAG_BODY.replace('__OUT_DECL__', '').replace('__OUT_WRITE__', 'gl_FragColor');

function parseHexToRgb01(hex, fallback) {
  if (typeof hex !== 'string') return fallback;
  const s = hex.trim();
  if (!s.startsWith('#')) return fallback;
  const h = s.slice(1);
  let r;
  let g;
  let b;
  if (h.length === 3) {
    r = parseInt(h[0] + h[0], 16);
    g = parseInt(h[1] + h[1], 16);
    b = parseInt(h[2] + h[2], 16);
  } else if (h.length >= 6) {
    r = parseInt(h.slice(0, 2), 16);
    g = parseInt(h.slice(2, 4), 16);
    b = parseInt(h.slice(4, 6), 16);
  } else {
    return fallback;
  }
  if (!Number.isFinite(r) || !Number.isFinite(g) || !Number.isFinite(b)) return fallback;
  return [r / 255, g / 255, b / 255];
}

function mixRgb(a, b, t) {
  return [
    a[0] + (b[0] - a[0]) * t,
    a[1] + (b[1] - a[1]) * t,
    a[2] + (b[2] - a[2]) * t,
  ];
}

function scaleRgb(c, factor) {
  return [
    Math.min(1, Math.max(0, c[0] * factor)),
    Math.min(1, Math.max(0, c[1] * factor)),
    Math.min(1, Math.max(0, c[2] * factor)),
  ];
}

export class MauveLatticeEngine {
  constructor(options = {}) {
    this.config = { ...ADVANCED_DEFAULTS, ...options };

    this.container = null;
    this.canvas = null;
    this.gl = null;
    this.isWebGL2 = false;
    this.program = null;
    this.vertexBuffer = null;
    this.uniformCache = new Map();

    this.rafId = null;
    this.isRunning = false;
    this.isSleeping = true;
    this.wasRunningBeforeHide = false;
    this.clock = 0;
    this.lastTime = -1;

    this.metrics = {
      width: 0,
      height: 0,
      dpr: 1,
    };

    // Estado del puntero normalizado (0..1 en coordenadas WebGL con Y invertida)
    this.mx = 0.5;
    this.my = 0.5;
    this.tx = 0.5;
    this.ty = 0.5;
    this.over = 0;
    this.hov = 0;
    this.down = 0;
    this.prs = 0;

    this.reducedMotion = typeof window !== 'undefined' && typeof window.matchMedia === 'function'
      ? window.matchMedia('(prefers-reduced-motion: reduce)').matches
      : false;

    this.handlePointerMove = this.handlePointerMove.bind(this);
    this.handlePointerLeave = this.handlePointerLeave.bind(this);
    this.handlePointerDown = this.handlePointerDown.bind(this);
    this.handlePointerUp = this.handlePointerUp.bind(this);
    this.handleResize = this.handleResize.bind(this);
    this.handleVisibilityChange = this.handleVisibilityChange.bind(this);
    this.renderFrame = this.renderFrame.bind(this);
  }

  init(containerId = 'settings-interactive-grid-container', canvasId = 'settings-interactive-grid-canvas') {
    this.container = document.getElementById(containerId);
    this.canvas = document.getElementById(canvasId);
    if (!this.canvas) return false;

    let gl = null;
    let isGL2 = false;
    try {
      gl = this.canvas.getContext('webgl2', { alpha: false, antialias: false, depth: false });
      if (gl) {
        isGL2 = true;
      } else {
        gl =
          this.canvas.getContext('webgl', { alpha: false, antialias: false, depth: false }) ||
          this.canvas.getContext('experimental-webgl', { alpha: false, antialias: false, depth: false });
      }
    } catch {
      return false;
    }

    if (!gl) return false;
    this.gl = gl;
    this.isWebGL2 = isGL2;

    if (!this._initProgram()) {
      this.destroy();
      return false;
    }

    this.updateMetrics();
    window.addEventListener('resize', this.handleResize, { passive: true });
    window.addEventListener('pointerup', this.handlePointerUp, { passive: true });
    window.addEventListener('pointercancel', this.handlePointerUp, { passive: true });
    document.addEventListener('visibilitychange', this.handleVisibilityChange);

    // Renderizar un primer fotograma inmediato para evitar parpadeos
    this.draw();
    return true;
  }

  _initProgram() {
    const gl = this.gl;
    if (!gl) return false;

    const compile = (type, src) => {
      const shader = gl.createShader(type);
      if (!shader) return null;
      gl.shaderSource(shader, src);
      gl.compileShader(shader);
      if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) {
        gl.deleteShader(shader);
        return null;
      }
      return shader;
    };

    const vs = compile(gl.VERTEX_SHADER, this.isWebGL2 ? VERT_GL2 : VERT_GL1);
    const fs = compile(gl.FRAGMENT_SHADER, this.isWebGL2 ? FRAG_GL2 : FRAG_GL1);
    if (!vs || !fs) {
      if (vs) gl.deleteShader(vs);
      if (fs) gl.deleteShader(fs);
      return false;
    }

    const program = gl.createProgram();
    if (!program) {
      gl.deleteShader(vs);
      gl.deleteShader(fs);
      return false;
    }

    gl.attachShader(program, vs);
    gl.attachShader(program, fs);
    gl.linkProgram(program);
    gl.deleteShader(vs);
    gl.deleteShader(fs);

    if (!gl.getProgramParameter(program, gl.LINK_STATUS)) {
      gl.deleteProgram(program);
      return false;
    }

    gl.useProgram(program);

    const buf = gl.createBuffer();
    if (!buf) {
      gl.deleteProgram(program);
      return false;
    }
    gl.bindBuffer(gl.ARRAY_BUFFER, buf);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);

    const posLoc = gl.getAttribLocation(program, 'aPos');
    if (posLoc < 0) {
      gl.deleteBuffer(buf);
      gl.deleteProgram(program);
      return false;
    }
    gl.enableVertexAttribArray(posLoc);
    gl.vertexAttribPointer(posLoc, 2, gl.FLOAT, false, 0, 0);

    this.program = program;
    this.vertexBuffer = buf;
    this.uniformCache.clear();
    return true;
  }

  _uniform(name) {
    if (!this.gl || !this.program) return null;
    if (!this.uniformCache.has(name)) {
      this.uniformCache.set(name, this.gl.getUniformLocation(this.program, name));
    }
    return this.uniformCache.get(name) ?? null;
  }

  updateMetrics() {
    if (!this.canvas) return;
    const width = Math.max(1, window.innerWidth || 1280);
    const height = Math.max(1, window.innerHeight || 720);
    const dpr = Math.min(window.devicePixelRatio || 1, 2);

    this.canvas.width = Math.max(1, Math.round(width * dpr));
    this.canvas.height = Math.max(1, Math.round(height * dpr));
    this.canvas.style.width = `${width}px`;
    this.canvas.style.height = `${height}px`;

    this.metrics = { width, height, dpr };
  }

  handleResize() {
    this.updateMetrics();
    if (!this.isRunning) {
      this.draw();
    }
  }

  handleVisibilityChange() {
    if (document.hidden) {
      this.wasRunningBeforeHide = this.isRunning;
      this.sleep();
    } else if (this.wasRunningBeforeHide) {
      this.wasRunningBeforeHide = false;
      this.wakeUp();
    }
  }

  handlePointerMove(event) {
    if (!event) return;
    const width = this.metrics.width || window.innerWidth || 1;
    const height = this.metrics.height || window.innerHeight || 1;
    this.tx = Math.min(1, Math.max(0, event.clientX / width));
    this.ty = Math.min(1, Math.max(0, 1 - event.clientY / height));
    this.over = 1;
  }

  handlePointerLeave() {
    this.over = 0;
    this.down = 0;
  }

  handlePointerDown(event) {
    if (event) this.handlePointerMove(event);
    this.down = 1;
  }

  handlePointerUp() {
    this.down = 0;
  }

  wakeUp() {
    if (this.isRunning) return;
    if (!this.gl || !this.program) {
      if (!this.init()) return;
    }
    this.isRunning = true;
    this.isSleeping = false;
    this.lastTime = -1;
    this.rafId = requestAnimationFrame(this.renderFrame);
  }

  sleep() {
    this.isRunning = false;
    this.isSleeping = true;
    this.over = 0;
    this.down = 0;
    if (this.rafId !== null) {
      cancelAnimationFrame(this.rafId);
      this.rafId = null;
    }
  }

  renderFrame(now) {
    if (!this.isRunning) return;
    const dt = this.lastTime < 0 ? 0 : Math.min((now - this.lastTime) / 1000, 1 / 20);
    this.lastTime = now;

    const speedFactor = Math.max(0, Math.min(100, this.config.speed)) / 50;
    this.clock = (this.clock + dt * speedFactor * (this.reducedMotion ? 0.25 : 1)) % 3600;

    const k = 1 - Math.exp(-dt * 6);
    this.mx += (this.tx - this.mx) * k;
    this.my += (this.ty - this.my) * k;
    this.hov += (this.over - this.hov) * k;
    this.prs += (this.down - this.prs) * (1 - Math.exp(-dt * 10));

    this.draw();
    this.rafId = requestAnimationFrame(this.renderFrame);
  }

  _resolvePalette() {
    const settings = window.Alpine?.store?.('settings');
    const isLightSurface = Boolean(settings?.isLightSurface);
    const disableGlowEffects = settings ? Boolean(settings.disableGlowEffects) : true;
    const cornerStyle = settings?.cornerStyle || 'rounded';

    const hasThemeColors = Boolean(
      settings && (settings.accentColor || settings.secondaryColor || settings.surfaceColor)
    );

    // Fallback base si todavía no se cargó el store de tema
    let bg = MAUVE_BASE_BG;
    let base = MAUVE_BASE_COLOR;
    let accent = MAUVE_ACCENT_COLOR;
    let hi = MAUVE_HIGHLIGHT_COLOR;
    let warm = MAUVE_WARM_COLOR;
    let cool = MAUVE_COOL_COLOR;

    if (isLightSurface) {
      bg = parseHexToRgb01(settings?.surfaceColor, [0.94, 0.95, 0.97]);
      if (hasThemeColors) {
        const userAccent = parseHexToRgb01(settings?.accentColor, MAUVE_ACCENT_COLOR);
        const userSecondary = parseHexToRgb01(settings?.secondaryColor, userAccent);
        base = mixRgb(scaleRgb(userSecondary, 0.72), scaleRgb(userAccent, 0.62), 0.35);
        accent = userAccent;
        hi = mixRgb(userAccent, [1, 1, 1], 0.5);
        warm = userAccent;
        cool = userSecondary;
      }
    } else if (hasThemeColors) {
      const userSurface = parseHexToRgb01(settings?.surfaceColor, [0.06, 0.06, 0.08]);
      const userAccent = parseHexToRgb01(settings?.accentColor, MAUVE_ACCENT_COLOR);
      const userSecondary = parseHexToRgb01(settings?.secondaryColor, scaleRgb(userAccent, 0.7));
      const userTertiary = parseHexToRgb01(settings?.tertiaryColor, userSecondary);

      bg = scaleRgb(userSurface, 0.42);
      base = mixRgb(scaleRgb(userSecondary, 0.78), scaleRgb(userAccent, 0.52), 0.4);
      accent = userAccent;
      hi = mixRgb(userAccent, [1, 1, 1], 0.58);
      warm = userAccent;
      cool = mixRgb(userSecondary, userTertiary, 0.45);
    }

    const roundK = cornerStyle === 'sharp' ? 0.24 : cornerStyle === 'chamfer' ? 0.52 : 1.0;
    const hoverBoost = disableGlowEffects ? this.config.hoverBoost / 100 : Math.min(1, (this.config.hoverBoost * 1.15) / 100);
    const twinkleChance = disableGlowEffects ? this.config.twinkle / 100 : Math.min(1, (this.config.twinkle * 1.25) / 100);

    return {
      bg,
      base,
      accent,
      hi,
      warm,
      cool,
      isLightSurface,
      roundK,
      hoverBoost,
      twinkleChance,
    };
  }

  draw() {
    const gl = this.gl;
    if (!gl || !this.program || !this.canvas) return;

    const cfg = this.config;
    const pal = this._resolvePalette();

    const d = Math.max(0, Math.min(100, cfg.density));
    const gapK = d <= 35 ? 1 + ((35 - d) / 35) * 1.5 : 1 - ((d - 35) / 65) * 0.85;
    const pitch0 = cfg.pitch;
    const lane0 = cfg.laneGap;
    const dashL = Math.min(cfg.dashLen, pitch0);
    const dashT = Math.min(cfg.dashThick, lane0);

    gl.useProgram(this.program);
    gl.viewport(0, 0, this.canvas.width, this.canvas.height);

    gl.uniform2f(this._uniform('uRes'), this.canvas.width, this.canvas.height);
    gl.uniform1f(this._uniform('uTime'), this.clock);
    gl.uniform2f(this._uniform('uMouse'), this.mx, this.my);
    gl.uniform1f(this._uniform('uHover'), this.hov);
    gl.uniform1f(this._uniform('uPress'), this.prs);

    gl.uniform3f(this._uniform('uBg'), pal.bg[0], pal.bg[1], pal.bg[2]);
    gl.uniform3f(this._uniform('uBase'), pal.base[0], pal.base[1], pal.base[2]);
    gl.uniform3f(this._uniform('uAccent'), pal.accent[0], pal.accent[1], pal.accent[2]);
    gl.uniform3f(this._uniform('uHi'), pal.hi[0], pal.hi[1], pal.hi[2]);
    gl.uniform3f(this._uniform('uWarm'), pal.warm[0], pal.warm[1], pal.warm[2]);
    gl.uniform3f(this._uniform('uCool'), pal.cool[0], pal.cool[1], pal.cool[2]);

    gl.uniform1f(this._uniform('uScale'), Math.max(10, Math.min(300, cfg.scale)) / 100);
    gl.uniform1f(this._uniform('uAngle'), (cfg.angle * Math.PI) / 180);

    gl.uniform4f(
      this._uniform('uGeo'),
      cfg.dashLen / 800,
      cfg.dashThick / 800,
      (dashT + (lane0 - dashT) * gapK) / 800,
      (dashL + (pitch0 - dashL) * gapK) / 800
    );
    gl.uniform4f(
      this._uniform('uLane'),
      cfg.stagger / 100,
      cfg.jitter / 100,
      Math.round(cfg.travel),
      cfg.laneVar / 100
    );
    gl.uniform4f(
      this._uniform('uField'),
      cfg.noiseScale / 100,
      cfg.drift / 100,
      cfg.evolve / 100,
      cfg.seed
    );
    gl.uniform4f(
      this._uniform('uLevel'),
      cfg.contrast / 100,
      cfg.level / 100,
      cfg.dashJitter / 100,
      pal.isLightSurface ? 1.0 : 0.0
    );
    gl.uniform4f(
      this._uniform('uTw'),
      pal.twinkleChance,
      cfg.twinkleRise / 1000,
      cfg.twinkleFall / 1000,
      cfg.cycleS
    );
    gl.uniform4f(
      this._uniform('uTint'),
      cfg.tint / 100,
      cfg.tintScale / 100,
      cfg.hoverRadius / 100,
      pal.hoverBoost
    );
    gl.uniform4f(
      this._uniform('uFx'),
      cfg.grain / 100,
      cfg.vignette / 100,
      cfg.hover / 50,
      cfg.edgeSoft / 100
    );
    gl.uniform4f(
      this._uniform('uRange'),
      cfg.range / 100,
      cfg.stretch / 100,
      cfg.muted / 100,
      pal.roundK
    );

    gl.drawArrays(gl.TRIANGLES, 0, 3);
  }

  destroy() {
    this.sleep();
    window.removeEventListener('resize', this.handleResize);
    window.removeEventListener('pointerup', this.handlePointerUp);
    window.removeEventListener('pointercancel', this.handlePointerUp);
    document.removeEventListener('visibilitychange', this.handleVisibilityChange);

    if (this.gl) {
      if (this.vertexBuffer) this.gl.deleteBuffer(this.vertexBuffer);
      if (this.program) this.gl.deleteProgram(this.program);
    }
    this.vertexBuffer = null;
    this.program = null;
    this.uniformCache.clear();
    this.gl = null;
    this.canvas = null;
    this.container = null;
  }
}

// Alias de retrocompatibilidad y singleton global
export { MauveLatticeEngine as InteractiveGridHeroEngine };
export const settingsInteractiveGrid = new MauveLatticeEngine();
