/**
 * @file src/core/ui/animatedBgEngine.ts
 * Motor ligero de fondos animados procedurales (Canvas 2D, 0 dependencias)
 * inspirados en OriginKit, adaptados dinámicamente a la paleta del tema activo.
 */

import type AlpineType from 'alpinejs';

export interface AnimatedBgPreset {
  key: string;
  id: string; // 'anim:<key>'
  name: string;
  subtitle: string;
  fallbackBg: string;
  defaultOpacity: number;
  defaultBlur: number;
}

export const ANIMATED_BG_PREFIX = 'anim:';

export const ANIMATED_BG_PRESETS: AnimatedBgPreset[] = [
  {
    key: 'cursor-ring-field',
    id: 'anim:cursor-ring-field',
    name: 'Cursor Ring',
    subtitle: 'Cápsulas SDF y anillo',
    fallbackBg: 'radial-gradient(circle at 50% 50%, rgba(160,180,255,0.26), #090b12)',
    defaultOpacity: 20,
    defaultBlur: 0,
  },
  {
    key: 'lumaweave',
    id: 'anim:lumaweave',
    name: 'LumaWeave',
    subtitle: 'Destellos y retículas',
    fallbackBg: 'radial-gradient(circle at 35% 35%, rgba(255,90,180,0.28), #090b12)',
    defaultOpacity: 25,
    defaultBlur: 0,
  },
  {
    key: 'glowing-hourglass-shaped',
    id: 'anim:glowing-hourglass-shaped',
    name: 'Hourglass',
    subtitle: 'Filamentos prismáticos',
    fallbackBg: 'linear-gradient(180deg, rgba(255,170,90,0.3), #080a0f 50%, rgba(120,200,255,0.25))',
    defaultOpacity: 30,
    defaultBlur: 0,
  },
  {
    key: 'twilight-gable',
    id: 'anim:twilight-gable',
    name: 'Twilight Gable',
    subtitle: 'Listones y luz crepuscular',
    fallbackBg: 'linear-gradient(180deg, rgba(240,210,170,0.32), rgba(90,150,210,0.25) 55%, #0c0914)',
    defaultOpacity: 25,
    defaultBlur: 0,
  },
  {
    key: 'chromatic-drift',
    id: 'anim:chromatic-drift',
    name: 'Chromatic Drift',
    subtitle: 'Columnas cromáticas',
    fallbackBg: 'linear-gradient(90deg, rgba(255,120,160,0.28), rgba(140,180,255,0.25), rgba(255,190,110,0.28))',
    defaultOpacity: 40,
    defaultBlur: 0,
  },
  {
    key: 'reflect-shader',
    id: 'anim:reflect-shader',
    name: 'Reflect Shader',
    subtitle: 'Estelas cromáticas',
    fallbackBg: 'linear-gradient(135deg, #080a10, rgba(140,210,255,0.3), rgba(240,150,210,0.22))',
    defaultOpacity: 20,
    defaultBlur: 0,
  },
  {
    key: 'block-drift',
    id: 'anim:block-drift',
    name: 'Block Drift',
    subtitle: 'Corredor de cubos',
    fallbackBg: 'linear-gradient(135deg, #0a0d14, rgba(120,160,220,0.22), #06080d)',
    defaultOpacity: 35,
    defaultBlur: 0,
  },
  {
    key: 'fluid-field',
    id: 'anim:fluid-field',
    name: 'Fluid Field',
    subtitle: 'Onda de luz fluida',
    fallbackBg: 'linear-gradient(125deg, #080b12, rgba(100,210,255,0.28), #0d1018)',
    defaultOpacity: 30,
    defaultBlur: 0,
  },
];

export function isAnimatedBgUrl(url: unknown): url is string {
  return typeof url === 'string' && url.startsWith(ANIMATED_BG_PREFIX);
}

export function getAnimatedBgKey(url: unknown): string {
  if (!isAnimatedBgUrl(url)) return '';
  return url.slice(ANIMATED_BG_PREFIX.length).trim();
}

// ── Utilidades de color y paleta adaptada al tema activo ──────────────────────

interface RGB {
  r: number;
  g: number;
  b: number;
}

interface ThemePalette {
  bg: RGB;
  panel: RGB;
  accent: RGB;
  accentBright: RGB;
  accentWarm: RGB;
  accentCool: RGB;
  text: RGB;
}

function clamp(v: number, min: number, max: number): number {
  return v < min ? min : v > max ? max : v;
}

function parseCssColor(raw: string, fallback: RGB): RGB {
  const str = (raw || '').trim();
  if (!str) return fallback;
  if (str.startsWith('#')) {
    let hex = str.slice(1);
    if (hex.length === 3) {
      hex = hex[0] + hex[0] + hex[1] + hex[1] + hex[2] + hex[2];
    }
    if (hex.length >= 6) {
      const n = parseInt(hex.slice(0, 6), 16);
      if (!Number.isNaN(n)) {
        return { r: (n >> 16) & 255, g: (n >> 8) & 255, b: n & 255 };
      }
    }
  }
  const m = str.match(/rgba?\(\s*([\d.]+)\s*[,\s]\s*([\d.]+)\s*[,\s]\s*([\d.]+)/i);
  if (m) {
    return {
      r: clamp(Math.round(Number(m[1])), 0, 255),
      g: clamp(Math.round(Number(m[2])), 0, 255),
      b: clamp(Math.round(Number(m[3])), 0, 255),
    };
  }
  return fallback;
}

function rgbToHsl({ r, g, b }: RGB): { h: number; s: number; l: number } {
  const rn = r / 255;
  const gn = g / 255;
  const bn = b / 255;
  const max = Math.max(rn, gn, bn);
  const min = Math.min(rn, gn, bn);
  const l = (max + min) / 2;
  let h = 0;
  let s = 0;
  if (max !== min) {
    const d = max - min;
    s = l > 0.5 ? d / (2 - max - min) : d / (max + min);
    switch (max) {
      case rn:
        h = (gn - bn) / d + (gn < bn ? 6 : 0);
        break;
      case gn:
        h = (bn - rn) / d + 2;
        break;
      default:
        h = (rn - gn) / d + 4;
        break;
    }
    h *= 60;
  }
  return { h, s, l };
}

function hslToRgb(h: number, s: number, l: number): RGB {
  const hn = ((h % 360) + 360) % 360;
  const sn = clamp(s, 0, 1);
  const ln = clamp(l, 0, 1);
  const c = (1 - Math.abs(2 * ln - 1)) * sn;
  const x = c * (1 - Math.abs(((hn / 60) % 2) - 1));
  const m = ln - c / 2;
  let r1 = 0;
  let g1 = 0;
  let b1 = 0;
  if (hn < 60) [r1, g1, b1] = [c, x, 0];
  else if (hn < 120) [r1, g1, b1] = [x, c, 0];
  else if (hn < 180) [r1, g1, b1] = [0, c, x];
  else if (hn < 240) [r1, g1, b1] = [0, x, c];
  else if (hn < 300) [r1, g1, b1] = [x, 0, c];
  else [r1, g1, b1] = [c, 0, x];
  return {
    r: Math.round((r1 + m) * 255),
    g: Math.round((g1 + m) * 255),
    b: Math.round((b1 + m) * 255),
  };
}

function rgba(c: RGB, a = 1): string {
  return `rgba(${c.r},${c.g},${c.b},${clamp(a, 0, 1).toFixed(3)})`;
}

function mixRgb(a: RGB, b: RGB, t: number): RGB {
  const k = clamp(t, 0, 1);
  return {
    r: Math.round(a.r + (b.r - a.r) * k),
    g: Math.round(a.g + (b.g - a.g) * k),
    b: Math.round(a.b + (b.b - a.b) * k),
  };
}

let cachedPalette: ThemePalette | null = null;
let lastPaletteRead = 0;

function readThemePalette(): ThemePalette {
  const now = performance.now();
  if (cachedPalette && now - lastPaletteRead < 500) {
    return cachedPalette;
  }
  lastPaletteRead = now;

  let bg: RGB = { r: 10, g: 12, b: 16 };
  let panel: RGB = { r: 22, g: 26, b: 34 };
  let accent: RGB = { r: 212, g: 165, b: 96 };
  let text: RGB = { r: 235, g: 238, b: 245 };

  try {
    if (typeof document !== 'undefined' && document.documentElement) {
      const cs = getComputedStyle(document.documentElement);
      bg = parseCssColor(cs.getPropertyValue('--wiki-bg-outer'), bg);
      panel = parseCssColor(cs.getPropertyValue('--wiki-bg-panel'), panel);
      accent = parseCssColor(cs.getPropertyValue('--wiki-accent'), accent);
      text = parseCssColor(cs.getPropertyValue('--wiki-text-main'), text);
    }
  } catch {
    // Fallback defaults in non-browser environments
  }

  const hsl = rgbToHsl(accent);
  const sat = Math.max(0.45, hsl.s);
  const accentBright = hslToRgb(hsl.h, Math.min(1, sat + 0.12), Math.min(0.84, Math.max(0.62, hsl.l + 0.2)));
  const accentWarm = hslToRgb(hsl.h + 32, Math.min(0.95, sat + 0.08), clamp(hsl.l + 0.04, 0.45, 0.72));
  const accentCool = hslToRgb(hsl.h - 42, Math.min(0.92, sat + 0.05), clamp(hsl.l, 0.42, 0.7));

  cachedPalette = { bg, panel, accent, accentBright, accentWarm, accentCool, text };
  return cachedPalette;
}

// ── Puntero compartido para paralaje suave ────────────────────────────────────

const pointer = { x: 0.5, y: 0.5, tx: 0.5, ty: 0.5 };
let activeInstances = 0;

function onWindowPointerMove(e: PointerEvent) {
  if (window.innerWidth > 0 && window.innerHeight > 0) {
    pointer.tx = clamp(e.clientX / window.innerWidth, 0, 1);
    pointer.ty = clamp(e.clientY / window.innerHeight, 0, 1);
  }
}

function retainPointer() {
  if (activeInstances === 0 && typeof window !== 'undefined') {
    window.addEventListener('pointermove', onWindowPointerMove, { passive: true });
  }
  activeInstances++;
}

function releasePointer() {
  activeInstances = Math.max(0, activeInstances - 1);
  if (activeInstances === 0 && typeof window !== 'undefined') {
    window.removeEventListener('pointermove', onWindowPointerMove);
  }
}

// ── Ruido determinista ligero ─────────────────────────────────────────────────

function hash2(x: number, y: number): number {
  const s = Math.sin(x * 127.1 + y * 311.7) * 43758.5453123;
  return s - Math.floor(s);
}

function hash3(x: number, y: number, z: number): number {
  const s = Math.sin(x * 127.1 + y * 311.7 + z * 74.7) * 43758.5453123;
  return s - Math.floor(s);
}

// ── Motor WebGL compartido (1 solo contexto GPU para toda la app) ────────────

const VERT_SHADER_SRC = `
attribute vec2 a_pos;
void main() {
  gl_Position = vec4(a_pos, 0.0, 1.0);
}
`;

// Shader 1: Cursor Ring Field (SDF de cientos de cápsulas dispersas + anillo reactivo con estela y empuje elástico)
const FRAG_CURSOR_RING_FIELD = `
precision highp float;
uniform vec2 u_res;
uniform float u_time;
uniform vec2 u_mouse;
uniform vec2 u_trail;
uniform vec3 u_bg;
uniform vec3 u_panel;
uniform vec3 u_accent;
uniform vec3 u_warm;
uniform vec3 u_cool;
uniform vec3 u_bright;
uniform float u_thumb;

float hash12(vec2 p) {
  vec3 p3 = fract(vec3(p.xyx) * 0.1031);
  p3 += dot(p3, p3.yzx + 33.33);
  return fract((p3.x + p3.y) * p3.z);
}

vec2 hash22(vec2 p) {
  vec3 p3 = fract(vec3(p.xyx) * vec3(0.1031, 0.1030, 0.0973));
  p3 += dot(p3, p3.yzx + 33.33);
  return fract((p3.xx + p3.yz) * p3.zy);
}

float sdCapsule(vec2 p, vec2 a, vec2 b, float r) {
  vec2 pa = p - a, ba = b - a;
  float h = clamp(dot(pa, ba) / max(dot(ba, ba), 1e-5), 0.0, 1.0);
  return length(pa - ba * h) - r;
}

void main() {
  vec2 uv = gl_FragCoord.xy / u_res;
  float aspect = u_res.x / max(u_res.y, 1.0);
  vec2 p = vec2((uv.x - 0.5) * aspect, uv.y - 0.5);

  vec2 mPos = vec2((u_mouse.x - 0.5) * aspect, (1.0 - u_mouse.y) - 0.5);
  vec2 tPos = vec2((u_trail.x - 0.5) * aspect, (1.0 - u_trail.y) - 0.5);

  if (u_thumb > 0.5) {
    mPos = vec2(cos(u_time * 0.95) * 0.32 * aspect, sin(u_time * 1.25) * 0.26);
    tPos = vec2(cos(u_time * 0.95 - 0.25) * 0.32 * aspect, sin(u_time * 1.25 - 0.25) * 0.26);
  }

  // Fondo profundo con viñeta suave
  vec3 col = mix(u_bg, u_panel * 0.65, smoothstep(0.95, 0.1, length(p)));

  float ringR = u_thumb > 0.5 ? 0.24 : 0.175;
  float ringBand = u_thumb > 0.5 ? 0.11 : 0.085;

  // Anillo suave luminoso siguiendo al cursor + estela secundaria
  float dM = length(p - mPos);
  float dT = length(p - tPos);
  float ringCore = exp(-pow((dM - ringR) / (ringBand * 0.36), 2.0));
  float ringHalo = exp(-pow((dM - ringR) / (ringBand * 1.35), 2.0));
  float trailRing = exp(-pow((dT - ringR * 0.96) / (ringBand * 0.9), 2.0));

  col += u_accent * ringHalo * 0.18;
  col += u_bright * ringCore * 0.22;
  col += u_cool * trailRing * 0.11;

  // Campo denso de cápsulas dispersas con SDF en grilla 3x3
  float density = u_thumb > 0.5 ? 7.5 : 15.5;
  vec2 gp = p * density;
  vec2 baseCell = floor(gp);
  float pxScale = density / max(u_res.y, 1.0);

  vec3 capAccum = vec3(0.0);

  for (int j = -1; j <= 1; j++) {
    for (int i = -1; i <= 1; i++) {
      vec2 cell = baseCell + vec2(float(i), float(j));
      vec2 rnd = hash22(cell + 17.3);
      float h = hash12(cell + 41.7);

      // Posición orgánica dentro de la celda
      vec2 center = cell + 0.18 + rnd * 0.64;
      vec2 worldC = center / density;

      // Interacción con el anillo principal y la estela: empuje radial + brillo
      vec2 fromM = worldC - mPos;
      float distM = length(fromM) + 1e-4;
      float ringHit = exp(-pow((distM - ringR) / (ringBand * 0.95), 2.0));

      vec2 fromT = worldC - tPos;
      float distT = length(fromT) + 1e-4;
      float trailHit = exp(-pow((distT - ringR) / (ringBand * 1.2), 2.0));

      float excite = clamp(ringHit * 1.15 + trailHit * 0.55, 0.0, 1.0);

      // Desplazamiento elástico hacia afuera del anillo + sutil deriva viva
      vec2 pushDir = normalize(fromM);
      float shove = (ringHit * 0.36 + trailHit * 0.16) * (0.7 + 0.5 * h);
      vec2 drift = vec2(sin(u_time * 0.55 + h * 6.28), cos(u_time * 0.48 + rnd.x * 6.28)) * 0.06;
      vec2 cPos = center + pushDir * shove + drift;

      // Orientación que se alinea ligeramente tangencial al ser empujada
      float baseAng = h * 3.14159 + sin(u_time * 0.35 + rnd.y * 6.28) * 0.25;
      float pushAng = atan(pushDir.y, pushDir.x) + 1.5708;
      float ang = mix(baseAng, pushAng, excite * 0.55);

      float halfLen = (0.14 + 0.14 * rnd.x) * (1.0 + excite * 0.32);
      float thick = (0.042 + 0.022 * rnd.y) * (1.0 + excite * 0.28);

      vec2 dir = vec2(cos(ang), sin(ang)) * halfLen;
      float d = sdCapsule(gp - cPos, -dir, dir, thick);

      float aa = max(pxScale * 1.35, 0.014);
      float body = 1.0 - smoothstep(-aa, aa, d);
      float glow = exp(-max(d, 0.0) * 6.5) * excite * 0.55;

      vec3 idleCol = mix(mix(u_panel, u_cool, 0.35), u_accent, 0.22 + 0.2 * h);
      vec3 hotCol = mix(u_accent, u_bright, 0.55 + 0.35 * rnd.x);
      if (h > 0.72) hotCol = mix(u_warm, u_bright, 0.45);
      vec3 cCol = mix(idleCol, hotCol, excite);

      capAccum += cCol * (body * (0.34 + excite * 0.78) + glow);
    }
  }

  col += capAccum;
  // Micro dither para eliminar banding
  col += (hash12(gl_FragCoord.xy + u_time) - 0.5) * (1.0 / 255.0);
  gl_FragColor = vec4(clamp(col, 0.0, 1.0), 1.0);
}
`;

// Shader 2: Twilight Gable (listones verticales con degradados crema/acento/ciruela
// y núcleos oscuros escalonados formando un gablete simétrico que fluye y se mece)
const FRAG_TWILIGHT_GABLE = `
precision highp float;
uniform vec2 u_res;
uniform float u_time;
uniform vec2 u_mouse;
uniform vec3 u_bg;
uniform vec3 u_panel;
uniform vec3 u_accent;
uniform vec3 u_warm;
uniform vec3 u_cool;
uniform vec3 u_bright;
uniform float u_thumb;

float hash12(vec2 p) {
  vec3 p3 = fract(vec3(p.xyx) * 0.1031);
  p3 += dot(p3, p3.yzx + 33.33);
  return fract((p3.x + p3.y) * p3.z);
}

void main() {
  vec2 uv = gl_FragCoord.xy / u_res;
  float mx = u_thumb > 0.5 ? 0.5 : u_mouse.x;
  float my = u_thumb > 0.5 ? 0.5 : (1.0 - u_mouse.y);

  // Número de listones verticales (slats)
  float slats = u_thumb > 0.5 ? 16.0 : 34.0;
  float sx = uv.x * slats;
  float slatIdx = floor(sx);
  float slatLocal = fract(sx);
  float slatCenter = (slatIdx + 0.5) / slats;

  // Distancia simétrica desde el eje central (con ligero balanceo por puntero y tiempo)
  float sway = sin(u_time * 0.42) * 0.045 + (mx - 0.5) * 0.12;
  float distFromCenter = abs(slatCenter - (0.5 + sway));

  // Núcleo oscuro escalonado descendiendo desde el centro formando el gablete (gable)
  float wave = sin(distFromCenter * 8.5 - u_time * 0.85) * 0.045
             + cos(slatCenter * 5.2 + u_time * 0.55) * 0.025;
  float gableHeight = 0.78 - distFromCenter * 1.08 + wave + (my - 0.5) * 0.08;
  float lowerEdge = gableHeight - (0.28 + 0.06 * sin(u_time * 0.6 + slatIdx * 0.35));

  // Degradado crepuscular vertical adaptado al tema:
  // arriba luminoso cálido (crema/bright) -> medio acento/azulado (cool) -> abajo profundo (bg/plum)
  vec3 creamTone = mix(u_bright, mix(u_warm, vec3(1.0, 0.95, 0.88), 0.38), 0.45);
  vec3 azureTone = mix(u_cool, u_accent, 0.42);
  vec3 plumTone  = mix(u_bg, mix(u_panel, u_warm * 0.45, 0.35), 0.55);

  float gradT = clamp(uv.y + sin(u_time * 0.35 + slatIdx * 0.22) * 0.06, 0.0, 1.0);
  vec3 slatColor = mix(plumTone, azureTone, smoothstep(0.08, 0.58, gradT));
  slatColor = mix(slatColor, creamTone, smoothstep(0.55, 0.98, gradT));

  // Núcleo oscuro escalonado dentro de cada listón (dibuja el gablete)
  float coreTop = smoothstep(gableHeight + 0.015, gableHeight - 0.08, uv.y);
  float coreBot = smoothstep(lowerEdge - 0.14, lowerEdge + 0.04, uv.y);
  float darkCore = coreTop * coreBot;

  // Borde luminoso justo en la cresta del gablete
  float ridgeGlow = exp(-pow((uv.y - gableHeight) * 14.0, 2.0));

  vec3 col = mix(slatColor, u_bg * 0.42, darkCore * 0.86);
  col += creamTone * ridgeGlow * 0.34;
  col += u_accent * ridgeGlow * 0.22;

  // Bisel arquitectónico sutil en cada listón vertical
  float edgeShadow = smoothstep(0.0, 0.11, slatLocal) * smoothstep(1.0, 0.89, slatLocal);
  float specularRim = exp(-pow((slatLocal - 0.16) * 14.0, 2.0)) * 0.14;
  col *= (0.74 + 0.26 * edgeShadow);
  col += mix(u_bright, u_accent, 0.5) * specularRim * (1.0 - darkCore * 0.65);

  // Micro grano anti-banding
  col += (hash12(gl_FragCoord.xy + u_time) - 0.5) * (1.2 / 255.0);
  gl_FragColor = vec4(clamp(col, 0.0, 1.0), 1.0);
}
`;

// Shader 3: Reflect Shader (estelas diagonales de luz cromática irradiando desde un foco
// que sigue al cursor, con dispersión prismática y reflejo anamórfico sobre el fondo del tema)
const FRAG_REFLECT_SHADER = `
precision highp float;
uniform vec2 u_res;
uniform float u_time;
uniform vec2 u_mouse;
uniform vec3 u_bg;
uniform vec3 u_panel;
uniform vec3 u_accent;
uniform vec3 u_warm;
uniform vec3 u_cool;
uniform vec3 u_bright;
uniform float u_thumb;

float hash12(vec2 p) {
  vec3 p3 = fract(vec3(p.xyx) * 0.1031);
  p3 += dot(p3, p3.yzx + 33.33);
  return fract((p3.x + p3.y) * p3.z);
}

// Estelas diagonales prismáticas desde el foco
float streakField(vec2 rel, float t, float angleOffset) {
  // Rotar a eje diagonal (~36 deg)
  float c = cos(0.62 + angleOffset);
  float s = sin(0.62 + angleOffset);
  vec2 r = vec2(rel.x * c - rel.y * s, rel.x * s + rel.y * c);

  // Haz diagonal principal (estrecho en Y, largo en X)
  float mainBeam = exp(-abs(r.y) * 9.5) * exp(-abs(r.x) * 1.15);

  // Rayos secundarios finos modulados por ondas armónicas
  float fineRays = 0.0;
  float ang = atan(r.y, r.x);
  float dist = length(r);
  float radialFan = pow(max(0.0, cos(r.y * 18.0 + sin(r.x * 3.0 - t * 0.9) * 1.2)), 4.0)
                  * exp(-abs(r.y) * 4.2) * exp(-dist * 1.3);

  float shimmer = 0.5 + 0.5 * sin(ang * 14.0 + t * 1.3 + sin(dist * 6.0 - t * 0.8));
  float starRays = pow(shimmer, 5.0) * exp(-dist * 2.2) * 0.45;

  // Haz cruzado diagonal suave
  float crossBeam = exp(-abs(r.x * 0.55 + r.y * 0.85) * 11.0) * exp(-dist * 1.8) * 0.55;

  fineRays = mainBeam + radialFan * 0.72 + starRays + crossBeam;
  return fineRays;
}

void main() {
  vec2 uv = gl_FragCoord.xy / u_res;
  float aspect = u_res.x / max(u_res.y, 1.0);
  vec2 p = vec2((uv.x - 0.5) * aspect, uv.y - 0.5);

  vec2 focus = vec2((u_mouse.x - 0.5) * aspect, (1.0 - u_mouse.y) - 0.5);
  if (u_thumb > 0.5) {
    focus = vec2(sin(u_time * 0.75) * 0.28 * aspect, cos(u_time * 0.55) * 0.18);
  } else {
    focus += vec2(sin(u_time * 0.45) * 0.04, cos(u_time * 0.37) * 0.03);
  }

  vec2 rel = p - focus;

  // Base profunda con leve gradiente ambiental
  vec3 col = mix(u_bg, u_panel * 0.7, exp(-length(rel) * 1.8) * 0.55);

  // Dispersión cromática en 3 canales angulares ligeramente desfasados
  float sWarm = streakField(rel, u_time, -0.055);
  float sMain = streakField(rel, u_time + 0.18, 0.0);
  float sCool = streakField(rel, u_time + 0.36, 0.055);

  // Estelas largas diagonales secundarias desplazadas
  float bgStreak1 = exp(-abs((p.y - p.x * 0.68) + 0.18 * sin(u_time * 0.35)) * 7.5) * 0.24;
  float bgStreak2 = exp(-abs((p.y - p.x * 0.68) - 0.22 * cos(u_time * 0.28)) * 9.0) * 0.18;

  col += u_warm * (sWarm * 0.78 + bgStreak1);
  col += u_accent * (sMain * 0.85);
  col += u_cool * (sCool * 0.78 + bgStreak2);

  // Núcleo prismático brillante en el punto focal
  float core = exp(-length(rel) * (u_thumb > 0.5 ? 5.5 : 7.0));
  float halo = exp(-length(rel) * 2.4);
  col += u_bright * (core * 0.85 + halo * 0.22);

  // Tone mapping suave estilo filmic para que el brillo nunca queme feo
  col = col / (1.0 + col * 0.35);
  col += (hash12(gl_FragCoord.xy + u_time) - 0.5) * (1.2 / 255.0);
  gl_FragColor = vec4(clamp(col, 0.0, 1.0), 1.0);
}
`;

const WEBGL_SHADERS: Record<string, string> = {
  'cursor-ring-field': FRAG_CURSOR_RING_FIELD,
  'chromablock-morph': FRAG_CURSOR_RING_FIELD,
  'twilight-gable': FRAG_TWILIGHT_GABLE,
  'sequin-orrery': FRAG_TWILIGHT_GABLE,
  'reflect-shader': FRAG_REFLECT_SHADER,
  'field-soft-blurred': FRAG_REFLECT_SHADER,
  'lattice-flight': FRAG_REFLECT_SHADER,
};

interface CompiledProgram {
  program: WebGLProgram;
  uRes: WebGLUniformLocation | null;
  uTime: WebGLUniformLocation | null;
  uMouse: WebGLUniformLocation | null;
  uTrail: WebGLUniformLocation | null;
  uBg: WebGLUniformLocation | null;
  uPanel: WebGLUniformLocation | null;
  uAccent: WebGLUniformLocation | null;
  uWarm: WebGLUniformLocation | null;
  uCool: WebGLUniformLocation | null;
  uBright: WebGLUniformLocation | null;
  uThumb: WebGLUniformLocation | null;
}

class SharedWebGLRunner {
  private canvas: HTMLCanvasElement | null = null;
  private gl: WebGLRenderingContext | null = null;
  private programs = new Map<string, CompiledProgram | null>();
  private initialized = false;
  private available = false;

  private init(): boolean {
    if (this.initialized) return this.available;
    this.initialized = true;
    if (typeof document === 'undefined') return false;
    try {
      const c = document.createElement('canvas');
      const gl = c.getContext('webgl', {
        alpha: false,
        antialias: false,
        depth: false,
        stencil: false,
        preserveDrawingBuffer: true,
        powerPreference: 'default',
      });
      if (!gl) return false;

      const buf = gl.createBuffer();
      gl.bindBuffer(gl.ARRAY_BUFFER, buf);
      gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW);

      this.canvas = c;
      this.gl = gl;
      this.available = true;
      return true;
    } catch {
      this.available = false;
      return false;
    }
  }

  private getProgram(key: string): CompiledProgram | null {
    if (!this.gl) return null;
    if (this.programs.has(key)) return this.programs.get(key) || null;
    const fragSrc = WEBGL_SHADERS[key];
    if (!fragSrc) return null;

    const gl = this.gl;
    const compile = (type: number, src: string): WebGLShader | null => {
      const sh = gl.createShader(type);
      if (!sh) return null;
      gl.shaderSource(sh, src);
      gl.compileShader(sh);
      if (!gl.getShaderParameter(sh, gl.COMPILE_STATUS)) {
        console.warn(`[animatedBgEngine] Shader compile error (${key}):`, gl.getShaderInfoLog(sh));
        gl.deleteShader(sh);
        return null;
      }
      return sh;
    };

    const vs = compile(gl.VERTEX_SHADER, VERT_SHADER_SRC);
    const fs = compile(gl.FRAGMENT_SHADER, fragSrc);
    if (!vs || !fs) {
      if (vs) gl.deleteShader(vs);
      if (fs) gl.deleteShader(fs);
      this.programs.set(key, null);
      return null;
    }

    const prog = gl.createProgram();
    if (!prog) {
      this.programs.set(key, null);
      return null;
    }
    gl.attachShader(prog, vs);
    gl.attachShader(prog, fs);
    gl.linkProgram(prog);
    gl.deleteShader(vs);
    gl.deleteShader(fs);

    if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) {
      console.warn(`[animatedBgEngine] Program link error (${key}):`, gl.getProgramInfoLog(prog));
      gl.deleteProgram(prog);
      this.programs.set(key, null);
      return null;
    }

    const locPos = gl.getAttribLocation(prog, 'a_pos');
    gl.enableVertexAttribArray(locPos);
    gl.vertexAttribPointer(locPos, 2, gl.FLOAT, false, 0, 0);

    const compiled: CompiledProgram = {
      program: prog,
      uRes: gl.getUniformLocation(prog, 'u_res'),
      uTime: gl.getUniformLocation(prog, 'u_time'),
      uMouse: gl.getUniformLocation(prog, 'u_mouse'),
      uTrail: gl.getUniformLocation(prog, 'u_trail'),
      uBg: gl.getUniformLocation(prog, 'u_bg'),
      uPanel: gl.getUniformLocation(prog, 'u_panel'),
      uAccent: gl.getUniformLocation(prog, 'u_accent'),
      uWarm: gl.getUniformLocation(prog, 'u_warm'),
      uCool: gl.getUniformLocation(prog, 'u_cool'),
      uBright: gl.getUniformLocation(prog, 'u_bright'),
      uThumb: gl.getUniformLocation(prog, 'u_thumb'),
    };
    this.programs.set(key, compiled);
    return compiled;
  }

  renderTo(
    key: string,
    targetCtx: CanvasRenderingContext2D,
    w: number,
    h: number,
    t: number,
    p: ThemePalette,
    isThumb: boolean,
    mx: number,
    my: number,
    tx: number,
    ty: number
  ): boolean {
    if (!this.init() || !this.gl || !this.canvas) return false;
    const prog = this.getProgram(key);
    if (!prog) return false;

    const gl = this.gl;
    // Resolución interna óptima: nítida en fullscreen, ultraligera en miniatura
    const scale = isThumb ? 1.0 : Math.min(window.devicePixelRatio || 1, 1.25);
    const rw = Math.max(16, Math.round(w * scale));
    const rh = Math.max(16, Math.round(h * scale));

    if (this.canvas.width !== rw || this.canvas.height !== rh) {
      this.canvas.width = rw;
      this.canvas.height = rh;
    }

    gl.viewport(0, 0, rw, rh);
    gl.useProgram(prog.program);
    if (prog.uRes) gl.uniform2f(prog.uRes, rw, rh);
    if (prog.uTime) gl.uniform1f(prog.uTime, t);
    if (prog.uMouse) gl.uniform2f(prog.uMouse, mx, my);
    if (prog.uTrail) gl.uniform2f(prog.uTrail, tx, ty);
    if (prog.uBg) gl.uniform3f(prog.uBg, p.bg.r / 255, p.bg.g / 255, p.bg.b / 255);
    if (prog.uPanel) gl.uniform3f(prog.uPanel, p.panel.r / 255, p.panel.g / 255, p.panel.b / 255);
    if (prog.uAccent) gl.uniform3f(prog.uAccent, p.accent.r / 255, p.accent.g / 255, p.accent.b / 255);
    if (prog.uWarm) gl.uniform3f(prog.uWarm, p.accentWarm.r / 255, p.accentWarm.g / 255, p.accentWarm.b / 255);
    if (prog.uCool) gl.uniform3f(prog.uCool, p.accentCool.r / 255, p.accentCool.g / 255, p.accentCool.b / 255);
    if (prog.uBright) gl.uniform3f(prog.uBright, p.accentBright.r / 255, p.accentBright.g / 255, p.accentBright.b / 255);
    if (prog.uThumb) gl.uniform1f(prog.uThumb, isThumb ? 1.0 : 0.0);

    gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
    targetCtx.drawImage(this.canvas, 0, 0, w, h);
    return true;
  }
}

const sharedWebGL = new SharedWebGLRunner();

// ── Renderizadores de las 8 animaciones ───────────────────────────────────────

type RenderFn = (
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  t: number,
  p: ThemePalette,
  isThumb: boolean,
  state: Record<string, unknown>
) => void;

// 1. Cursor Ring Field: campo de cápsulas dispersas con un anillo luminoso que sigue
//    al cursor, ilumina las cápsulas que cruza y las empuja suavemente con resorte.
interface RingCapsule {
  bx: number;
  by: number;
  ox: number;
  oy: number;
  vx: number;
  vy: number;
  angle: number;
  len: number;
  glow: number;
}

const renderCursorRingField: RenderFn = (ctx, w, h, t, p, isThumb, state) => {
  ctx.fillStyle = rgba(p.bg, 1);
  ctx.fillRect(0, 0, w, h);

  const count = isThumb ? 28 : 95;
  let capsules = state.capsules as RingCapsule[] | undefined;
  if (!capsules || capsules.length !== count) {
    capsules = Array.from({ length: count }, (_, i) => ({
      bx: hash2(i + 1.1, 3.7),
      by: hash2(i + 5.9, 8.3),
      ox: 0,
      oy: 0,
      vx: 0,
      vy: 0,
      angle: hash2(i + 2.4, 6.1) * Math.PI,
      len: (isThumb ? 4 : 9) + hash2(i + 9.2, 1.5) * (isThumb ? 4 : 11),
      glow: 0,
    }));
    state.capsules = capsules;
    state.rx = 0.5;
    state.ry = 0.5;
  }

  // En miniatura el anillo orbita suavemente; en pantalla sigue al cursor con inercia
  const targetX = isThumb ? 0.5 + Math.cos(t * 0.9) * 0.28 : pointer.x;
  const targetY = isThumb ? 0.5 + Math.sin(t * 1.15) * 0.24 : pointer.y;
  const prevRx = typeof state.rx === 'number' ? state.rx : 0.5;
  const prevRy = typeof state.ry === 'number' ? state.ry : 0.5;
  const rx = prevRx + (targetX - prevRx) * 0.12;
  const ry = prevRy + (targetY - prevRy) * 0.12;
  state.rx = rx;
  state.ry = ry;

  const ringX = rx * w;
  const ringY = ry * h;
  const ringR = Math.min(w, h) * (isThumb ? 0.28 : 0.18);
  const ringBand = ringR * 0.42;

  // Halo sutil del anillo que persigue al puntero
  const ringGrad = ctx.createRadialGradient(ringX, ringY, Math.max(1, ringR - ringBand), ringX, ringY, ringR + ringBand);
  ringGrad.addColorStop(0, rgba(p.accent, 0));
  ringGrad.addColorStop(0.5, rgba(p.accent, 0.18));
  ringGrad.addColorStop(1, rgba(p.accent, 0));
  ctx.fillStyle = ringGrad;
  ctx.beginPath();
  ctx.arc(ringX, ringY, ringR + ringBand, 0, Math.PI * 2);
  ctx.fill();

  ctx.strokeStyle = rgba(p.accentBright, 0.28);
  ctx.lineWidth = isThumb ? 1 : 1.5;
  ctx.beginPath();
  ctx.arc(ringX, ringY, ringR, 0, Math.PI * 2);
  ctx.stroke();

  ctx.lineCap = 'round';
  const baseThick = isThumb ? 1.8 : 3.2;

  for (let i = 0; i < capsules.length; i++) {
    const c = capsules[i];
    const cx = c.bx * w + c.ox;
    const cy = c.by * h + c.oy;
    const dx = cx - ringX;
    const dy = cy - ringY;
    const dist = Math.hypot(dx, dy) || 0.001;
    const ringDiff = Math.abs(dist - ringR);

    if (ringDiff < ringBand) {
      const influence = 1 - ringDiff / ringBand;
      const push = influence * (isThumb ? 1.1 : 2.6);
      c.vx += (dx / dist) * push;
      c.vy += (dy / dist) * push;
      c.glow = Math.max(c.glow, influence);
    }

    // Resorte de retorno suave + amortiguación
    c.vx += -c.ox * 0.065;
    c.vy += -c.oy * 0.065;
    c.vx *= 0.84;
    c.vy *= 0.84;
    c.ox += c.vx;
    c.oy += c.vy;
    c.glow *= 0.92;

    const px = c.bx * w + c.ox;
    const py = c.by * h + c.oy;
    const a = c.angle + Math.sin(t * 0.4 + i) * 0.12;
    const half = c.len * 0.5;
    const cos = Math.cos(a) * half;
    const sin = Math.sin(a) * half;

    const col = mixRgb(mixRgb(p.panel, p.accentCool, 0.45), p.accentBright, c.glow);
    ctx.strokeStyle = rgba(col, 0.34 + c.glow * 0.64);
    ctx.lineWidth = baseThick + c.glow * (isThumb ? 0.8 : 1.6);
    ctx.beginPath();
    ctx.moveTo(px - cos, py - sin);
    ctx.lineTo(px + cos, py + sin);
    ctx.stroke();
  }
};

// 2. LumaWeave: destellos de estrellas de 4 puntas + anillos que se rompen en retículas
interface LumaStar {
  x: number;
  y: number;
  born: number;
  life: number;
  size: number;
  isPulse: boolean;
  rot: number;
}

const renderLumaWeave: RenderFn = (ctx, w, h, t, p, isThumb, state) => {
  ctx.fillStyle = rgba(p.bg, 1);
  ctx.fillRect(0, 0, w, h);

  // Sutil brillo de fondo
  const bgGrad = ctx.createRadialGradient(w * 0.5, h * 0.5, 0, w * 0.5, h * 0.5, Math.max(w, h) * 0.7);
  bgGrad.addColorStop(0, rgba(p.panel, 0.45));
  bgGrad.addColorStop(1, rgba(p.bg, 0));
  ctx.fillStyle = bgGrad;
  ctx.fillRect(0, 0, w, h);

  let stars = state.stars as LumaStar[] | undefined;
  const count = isThumb ? 12 : 34;
  if (!stars || stars.length !== count) {
    stars = Array.from({ length: count }, (_, i) => ({
      x: hash2(i + 1, 3.1),
      y: hash2(i + 7, 9.7),
      born: t - hash2(i + 2, 5.3) * 3.5,
      life: 1.8 + hash2(i + 11, 1.9) * 2.4,
      size: (isThumb ? 5 : 10) + hash2(i + 19, 2.7) * (isThumb ? 7 : 18),
      isPulse: i % 4 === 0,
      rot: hash2(i + 31, 4.1) * Math.PI,
    }));
    state.stars = stars;
  }

  for (let i = 0; i < stars.length; i++) {
    const s = stars[i];
    let age = t - s.born;
    if (age > s.life) {
      const seed = Math.floor(t * 10) + i * 17;
      s.x = hash2(seed, i + 1.3);
      s.y = hash2(i + 4.7, seed);
      s.born = t;
      s.life = 1.8 + hash2(seed + 3, i) * 2.4;
      s.rot = hash2(seed, i + 8.9) * Math.PI;
      age = 0;
    }

    const u = clamp(age / s.life, 0, 1);
    const env = Math.sin(u * Math.PI);
    const sx = s.x * w;
    const sy = s.y * h;
    const rad = s.size * (0.35 + 0.75 * env);
    const starCol = s.isPulse ? p.accentWarm : i % 2 === 0 ? p.accent : p.accentBright;

    // Estrella de 4 puntas afilada
    ctx.save();
    ctx.translate(sx, sy);
    ctx.fillStyle = rgba(starCol, env * 0.9);
    ctx.beginPath();
    const inner = rad * 0.16;
    for (let k = 0; k < 8; k++) {
      const a = (k * Math.PI) / 4;
      const r = k % 2 === 0 ? rad : inner;
      if (k === 0) ctx.moveTo(Math.cos(a) * r, Math.sin(a) * r);
      else ctx.lineTo(Math.cos(a) * r, Math.sin(a) * r);
    }
    ctx.closePath();
    ctx.fill();

    // Núcleo brillante
    ctx.fillStyle = rgba(p.text, env * 0.85);
    ctx.beginPath();
    ctx.arc(0, 0, Math.max(1, rad * 0.12), 0, Math.PI * 2);
    ctx.fill();

    // Anillo que se expande y se fractura en retícula de 4 segmentos
    if (s.isPulse && u > 0.12) {
      const ru = clamp((u - 0.12) / 0.88, 0, 1);
      const ringR = rad * (1.2 + ru * (isThumb ? 2.1 : 3.4));
      const breakGap = ru > 0.35 ? (ru - 0.35) * 0.55 : 0;
      ctx.rotate(s.rot + ru * 0.8);
      ctx.strokeStyle = rgba(p.accentWarm, (1 - ru) * 0.85);
      ctx.lineWidth = isThumb ? 1 : 1.3;
      for (let seg = 0; seg < 4; seg++) {
        const a0 = seg * (Math.PI / 2) + breakGap;
        const a1 = (seg + 1) * (Math.PI / 2) - breakGap;
        if (a1 > a0) {
          ctx.beginPath();
          ctx.arc(0, 0, ringR, a0, a1);
          ctx.stroke();
        }
      }
      // Pequeñas marcas de retícula al fracturarse
      if (ru > 0.42 && !isThumb) {
        const tickLen = 5 * (1 - ru);
        for (let seg = 0; seg < 4; seg++) {
          const a = seg * (Math.PI / 2);
          ctx.beginPath();
          ctx.moveTo(Math.cos(a) * (ringR - tickLen), Math.sin(a) * (ringR - tickLen));
          ctx.lineTo(Math.cos(a) * (ringR + tickLen), Math.sin(a) * (ringR + tickLen));
          ctx.stroke();
        }
      }
    }
    ctx.restore();
  }
};

// 3. Glowing Hourglass: filamentos luminosos que se estrechan en cintura en S y abren en prismas
const renderGlowingHourglass: RenderFn = (ctx, w, h, t, p, isThumb) => {
  ctx.fillStyle = rgba(p.bg, 1);
  ctx.fillRect(0, 0, w, h);

  const cx = w * 0.5 + (pointer.x - 0.5) * (isThumb ? 0 : 28);
  const strands = isThumb ? 14 : 30;
  const steps = isThumb ? 24 : 44;

  ctx.save();
  ctx.globalCompositeOperation = 'lighter';

  // Resplandor prismático en ambos extremos
  const topGlow = ctx.createRadialGradient(cx, h * 0.08, 0, cx, h * 0.08, w * 0.45);
  topGlow.addColorStop(0, rgba(p.accentWarm, 0.24));
  topGlow.addColorStop(1, rgba(p.bg, 0));
  ctx.fillStyle = topGlow;
  ctx.fillRect(0, 0, w, h);

  const botGlow = ctx.createRadialGradient(cx, h * 0.92, 0, cx, h * 0.92, w * 0.45);
  botGlow.addColorStop(0, rgba(p.accentCool, 0.22));
  botGlow.addColorStop(1, rgba(p.bg, 0));
  ctx.fillStyle = botGlow;
  ctx.fillRect(0, 0, w, h);

  for (let i = 0; i < strands; i++) {
    const f = (i / (strands - 1)) * 2 - 1; // -1..1
    const phase = i * 0.42 + t * 1.1;
    const baseCol = f < -0.25 ? p.accentWarm : f > 0.25 ? p.accentCool : p.accentBright;

    ctx.beginPath();
    for (let s = 0; s <= steps; s++) {
      const v = s / steps; // 0..1 top->bottom
      const y = v * h;
      const yn = v * 2 - 1; // -1..1
      // Cintura estrecha con inclinación en S
      const waist = 0.08 + 0.92 * Math.pow(Math.abs(yn), 1.65);
      const sLean = Math.sin(yn * Math.PI * 0.85 + t * 0.55) * (w * 0.08);
      const spread = f * w * 0.34 * waist;
      const ripple = Math.sin(yn * 4.5 - phase) * (isThumb ? 2 : 7) * (0.25 + waist);
      const x = cx + sLean + spread + ripple;
      if (s === 0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    }

    ctx.strokeStyle = rgba(baseCol, isThumb ? 0.34 : 0.24);
    ctx.lineWidth = isThumb ? 1.2 : 2.1;
    ctx.stroke();

    // Halo fino brillante en el centro
    ctx.strokeStyle = rgba(p.accentBright, isThumb ? 0.16 : 0.12);
    ctx.lineWidth = isThumb ? 2.4 : 4.5;
    ctx.stroke();
  }

  ctx.restore();
};

// 5. Chromatic Drift: columnas verticales con bandas de color de borde duro desplazándose arriba
const renderChromaticDrift: RenderFn = (ctx, w, h, t, p, isThumb) => {
  const cols = isThumb ? 9 : 18;
  const colW = w / cols;
  const stackPalette = [
    p.bg,
    mixRgb(p.bg, p.panel, 0.8),
    mixRgb(p.panel, p.accentCool, 0.5),
    p.accent,
    p.accentWarm,
    p.accentBright,
    mixRgb(p.accentWarm, p.bg, 0.55),
  ];

  for (let c = 0; c < cols; c++) {
    const x = Math.floor(c * colW);
    const cw = Math.ceil(colW) + 1;
    const speed = (18 + hash2(c, 1.7) * 52) * (isThumb ? 0.55 : 1);
    const bands = 6 + Math.floor(hash2(c, 8.3) * 5);
    const bandH = (h * 1.4) / bands;
    const offset = (t * speed + hash2(c, 4.2) * h) % (bandH * stackPalette.length);

    for (let b = -2; b <= bands + 2; b++) {
      const y = b * bandH - (offset % bandH);
      const colorIdx =
        (((b + Math.floor(offset / bandH) + c * 2) % stackPalette.length) + stackPalette.length) %
        stackPalette.length;
      ctx.fillStyle = rgba(stackPalette[colorIdx], 0.92);
      ctx.fillRect(x, y, cw, bandH + 1);
    }

    // Separación fina arquitectónica entre columnas
    ctx.fillStyle = rgba(p.bg, 0.25);
    ctx.fillRect(x, 0, 1, h);
  }
};

// 7. Block Drift: corredor 3D de cubos instanciados filtrados por ruido con costuras resaltadas
const renderBlockDrift: RenderFn = (ctx, w, h, t, p, isThumb) => {
  ctx.fillStyle = rgba(p.bg, 1);
  ctx.fillRect(0, 0, w, h);

  const cx = w * 0.5 + (pointer.x - 0.5) * (isThumb ? 0 : 48);
  const cy = h * 0.5 + (pointer.y - 0.5) * (isThumb ? 0 : 34);
  const fov = Math.min(w, h) * 0.78;
  const speed = 1.25;
  const zTravel = t * speed;
  const baseLayer = Math.floor(zTravel);
  const frac = zTravel - baseLayer;
  const depthCount = isThumb ? 7 : 11;
  const halfGrid = isThumb ? 2 : 3;
  const cellSize = 1.12;

  for (let d = depthCount; d >= 1; d--) {
    const z = d - frac;
    if (z < 0.35) continue;
    const worldZ = baseLayer + d;
    const fog = clamp(1 - z / depthCount, 0, 1);
    const fadeNear = clamp((z - 0.35) / 0.65, 0, 1);
    const alpha = fog * fadeNear;
    const scale = fov / z;
    const faceSize = cellSize * 0.86 * scale;

    for (let gy = -halfGrid; gy <= halfGrid; gy++) {
      for (let gx = -halfGrid; gx <= halfGrid; gx++) {
        // Dejar pasillo central despejado para sensación de túnel
        if (Math.abs(gx) <= 0.5 && Math.abs(gy) <= 0.5) continue;
        // Ruido para generar huecos esculturales
        const n = hash3(gx + 10, gy + 10, worldZ);
        if (n < 0.44) continue;

        const sx = cx + gx * cellSize * scale;
        const sy = cy + gy * cellSize * scale;
        const x0 = sx - faceSize * 0.5;
        const y0 = sy - faceSize * 0.5;

        const shade = mixRgb(p.bg, n > 0.78 ? p.accent : p.panel, 0.25 + fog * 0.6);
        ctx.fillStyle = rgba(shade, alpha * 0.9);
        ctx.fillRect(x0, y0, faceSize, faceSize);

        // Costura iluminada en los bordes del cubo
        ctx.strokeStyle = rgba(n > 0.78 ? p.accentBright : p.accent, alpha * 0.7);
        ctx.lineWidth = Math.max(0.75, fog * (isThumb ? 1.0 : 1.5));
        ctx.strokeRect(x0, y0, faceSize, faceSize);
      }
    }
  }
};

// 8. Fluid Field: onda diagonal de luz fluyendo por un campo orgánico distorsionado
const renderFluidField: RenderFn = (ctx, w, h, t, p, isThumb, state) => {
  // Render en buffer de baja resolución suavizado para 60fps sedosos
  const scale = isThumb ? 6 : 10;
  const bw = Math.max(24, Math.ceil(w / scale));
  const bh = Math.max(16, Math.ceil(h / scale));

  let off = state.offCanvas as HTMLCanvasElement | undefined;
  if (!off && typeof document !== 'undefined') {
    off = document.createElement('canvas');
    state.offCanvas = off;
  }
  if (!off) return;
  if (off.width !== bw || off.height !== bh) {
    off.width = bw;
    off.height = bh;
  }
  const octx = off.getContext('2d');
  if (!octx) return;

  const img = octx.createImageData(bw, bh);
  const data = img.data;
  const mx = pointer.x;
  const my = pointer.y;

  for (let y = 0; y < bh; y++) {
    const v = y / bh;
    for (let x = 0; x < bw; x++) {
      const u = x / bw;

      // Domain-warped harmonic flow + swirl cerca del cursor
      const dx = u - mx;
      const dy = v - my;
      const dist = Math.hypot(dx, dy) + 0.08;
      const swirl = isThumb ? 0 : Math.exp(-dist * 3.8) * 1.1;

      const wx = u * 3.2 + Math.sin(v * 3.8 + t * 0.55) * 0.55 - dy * swirl;
      const wy = v * 3.2 + Math.cos(u * 3.4 - t * 0.48) * 0.55 + dx * swirl;

      const field =
        Math.sin(wx * 1.9 + wy * 1.4 + t * 0.7) * 0.5 +
        Math.cos(wx * 2.6 - wy * 2.1 - t * 0.45) * 0.35 +
        Math.sin((u + v) * 4.2 - t * 1.05) * 0.45;

      // Frente de onda diagonal luminoso
      const wavePhase = ((u * 0.8 + v * 0.65 - t * 0.22 + field * 0.14) % 1 + 1) % 1;
      const crest = Math.exp(-Math.pow((wavePhase - 0.5) * 4.6, 2));
      const baseMix = clamp(0.5 + field * 0.45, 0, 1);

      const c1 = mixRgb(p.bg, p.panel, baseMix);
      const c2 = mixRgb(c1, p.accentCool, baseMix * 0.48);
      const finalCol = mixRgb(c2, p.accentBright, crest * 0.82);

      const idx = (y * bw + x) * 4;
      data[idx] = finalCol.r;
      data[idx + 1] = finalCol.g;
      data[idx + 2] = finalCol.b;
      data[idx + 3] = 255;
    }
  }

  octx.putImageData(img, 0, 0);
  ctx.imageSmoothingEnabled = true;
  ctx.drawImage(off, 0, 0, w, h);
};

const RENDERERS: Record<string, RenderFn> = {
  'cursor-ring-field': renderCursorRingField,
  'chromablock-morph': renderCursorRingField, // fallback legacy
  lumaweave: renderLumaWeave,
  'glowing-hourglass-shaped': renderGlowingHourglass,
  'twilight-gable': renderChromaticDrift, // fallback 2D si no hay WebGL
  'sequin-orrery': renderChromaticDrift, // fallback legacy
  'chromatic-drift': renderChromaticDrift,
  'reflect-shader': renderFluidField, // fallback 2D si no hay WebGL
  'field-soft-blurred': renderFluidField, // fallback legacy
  'lattice-flight': renderFluidField, // fallback legacy
  'block-drift': renderBlockDrift,
  'fluid-field': renderFluidField,
};

// ── Controlador de instancia Canvas + Directiva Alpine ────────────────────────

class AnimatedBgInstance {
  private canvas: HTMLCanvasElement;
  private ctx: CanvasRenderingContext2D | null = null;
  private key = '';
  private isThumb: boolean;
  private rafId: number | null = null;
  private resizeObserver: ResizeObserver | null = null;
  private intersectionObserver: IntersectionObserver | null = null;
  private isVisible = true;
  private width = 0;
  private height = 0;
  private lastFrame = 0;
  private startTime = performance.now();
  private state: Record<string, unknown> = {};
  private destroyed = false;

  constructor(canvas: HTMLCanvasElement, initialKey: string, isThumb: boolean) {
    this.canvas = canvas;
    this.isThumb = isThumb;
    try {
      this.ctx = canvas.getContext('2d', { alpha: false });
    } catch {
      this.ctx = null;
    }
    this.setKey(initialKey);
    if (!this.ctx) return;

    retainPointer();
    this.updateSize();
    if (typeof ResizeObserver !== 'undefined') {
      this.resizeObserver = new ResizeObserver(() => this.updateSize());
      this.resizeObserver.observe(canvas);
    }
    if (typeof IntersectionObserver !== 'undefined') {
      this.intersectionObserver = new IntersectionObserver(
        (entries) => {
          this.isVisible = entries.some((e) => e.isIntersecting);
        },
        { threshold: 0.01 }
      );
      this.intersectionObserver.observe(canvas);
    }
    this.loop(performance.now());
  }

  setKey(raw: string) {
    const clean = typeof raw === 'string' ? raw.trim() : '';
    const next = clean.startsWith(ANIMATED_BG_PREFIX) ? clean.slice(ANIMATED_BG_PREFIX.length).trim() : clean;
    if (next !== this.key) {
      this.key = next;
      this.state = {};
    }
  }

  private updateSize() {
    if (this.destroyed || !this.ctx) return;
    const rect = this.canvas.getBoundingClientRect();
    const cssW = Math.max(0, Math.round(rect.width));
    const cssH = Math.max(0, Math.round(rect.height));
    if (cssW === 0 || cssH === 0) {
      this.width = 0;
      this.height = 0;
      return;
    }
    const dpr = this.isThumb ? 1 : Math.min(window.devicePixelRatio || 1, 1.25);
    const pw = Math.max(1, Math.round(cssW * dpr));
    const ph = Math.max(1, Math.round(cssH * dpr));
    if (this.canvas.width !== pw || this.canvas.height !== ph) {
      this.canvas.width = pw;
      this.canvas.height = ph;
    }
    this.ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    this.width = cssW;
    this.height = cssH;
  }

  private loop = (now: number) => {
    if (this.destroyed || !this.ctx) return;
    this.rafId = requestAnimationFrame(this.loop);

    if (typeof document !== 'undefined' && document.hidden) return;
    if (!this.isVisible) return;
    if (this.width === 0 || this.height === 0) {
      this.updateSize();
      if (this.width === 0 || this.height === 0) return;
    }

    // Limitar FPS en miniaturas para consumo casi nulo
    const minDelta = this.isThumb ? 42 : 16;
    if (now - this.lastFrame < minDelta) return;
    this.lastFrame = now;

    // Suavizado del puntero + estela secundaria para shaders reactivos
    pointer.x += (pointer.tx - pointer.x) * 0.1;
    pointer.y += (pointer.ty - pointer.y) * 0.1;
    const prevTrailX = typeof this.state.trailX === 'number' ? this.state.trailX : pointer.x;
    const prevTrailY = typeof this.state.trailY === 'number' ? this.state.trailY : pointer.y;
    const trailX = prevTrailX + (pointer.x - prevTrailX) * 0.045;
    const trailY = prevTrailY + (pointer.y - prevTrailY) * 0.045;
    this.state.trailX = trailX;
    this.state.trailY = trailY;

    const elapsed = (now - this.startTime) / 1000;
    const palette = readThemePalette();

    // Si la animación tiene shader WebGL GLSL real, renderizar en GPU y copiar al canvas
    if (WEBGL_SHADERS[this.key]) {
      const ok = sharedWebGL.renderTo(
        this.key,
        this.ctx,
        this.width,
        this.height,
        elapsed,
        palette,
        this.isThumb,
        pointer.x,
        pointer.y,
        trailX,
        trailY
      );
      if (ok) return;
    }

    const renderer = RENDERERS[this.key] || renderFluidField;
    renderer(this.ctx, this.width, this.height, elapsed, palette, this.isThumb, this.state);
  };

  destroy() {
    if (this.destroyed) return;
    this.destroyed = true;
    if (this.rafId !== null) {
      cancelAnimationFrame(this.rafId);
      this.rafId = null;
    }
    if (this.resizeObserver) {
      this.resizeObserver.disconnect();
      this.resizeObserver = null;
    }
    if (this.intersectionObserver) {
      this.intersectionObserver.disconnect();
      this.intersectionObserver = null;
    }
    if (this.ctx) {
      releasePointer();
    }
    this.state = {};
  }
}

export function registerAnimatedBgDirective(Alpine: typeof AlpineType): void {
  Alpine.directive(
    'animated-bg',
    (
      el: Element,
      { expression, modifiers }: { expression: string; modifiers: string[] },
      {
        evaluateLater,
        effect,
        cleanup,
      }: {
        evaluateLater: (expr: string) => (cb: (val: unknown) => void) => void;
        effect: (fn: () => void) => void;
        cleanup: (fn: () => void) => void;
      }
    ) => {
      if (!(el instanceof HTMLCanvasElement)) return;
      const isThumb = modifiers.includes('thumb');
      const getVal = evaluateLater(expression);
      let instance: AnimatedBgInstance | null = null;

      effect(() => {
        getVal((val: unknown) => {
          const str = typeof val === 'string' ? val : '';
          if (!str) {
            if (instance) {
              instance.destroy();
              instance = null;
            }
            return;
          }
          if (!instance) {
            instance = new AnimatedBgInstance(el, str, isThumb);
          } else {
            instance.setKey(str);
          }
        });
      });

      cleanup(() => {
        if (instance) {
          instance.destroy();
          instance = null;
        }
      });
    }
  );

  // Directiva de video de fondo optimizada: pausa en segundo plano/fuera de pantalla
  // y libera el decodificador de hardware al desmontar.
  Alpine.directive(
    'bg-video',
    (
      el: Element,
      { expression }: { expression: string },
      {
        evaluateLater,
        effect,
        cleanup,
      }: {
        evaluateLater: (expr: string) => (cb: (val: unknown) => void) => void;
        effect: (fn: () => void) => void;
        cleanup: (fn: () => void) => void;
      }
    ) => {
      if (!(el instanceof HTMLVideoElement)) return;
      el.muted = true;
      el.loop = true;
      el.playsInline = true;
      el.autoplay = true;
      el.preload = 'metadata';
      el.setAttribute('muted', '');
      el.setAttribute('playsinline', '');
      el.setAttribute('disablepictureinpicture', '');

      let isIntersecting = true;
      const syncPlayback = () => {
        if (!el.src) return;
        const shouldPlay = !(typeof document !== 'undefined' && document.hidden) && isIntersecting;
        if (shouldPlay) {
          const p = el.play();
          if (p && typeof p.catch === 'function') p.catch(() => {});
        } else {
          try {
            el.pause();
          } catch {
            // Ignorar
          }
        }
      };

      const onVis = () => syncPlayback();
      if (typeof document !== 'undefined') {
        document.addEventListener('visibilitychange', onVis);
      }

      let io: IntersectionObserver | null = null;
      if (typeof IntersectionObserver !== 'undefined') {
        io = new IntersectionObserver(
          (entries) => {
            isIntersecting = entries.some((e) => e.isIntersecting);
            syncPlayback();
          },
          { threshold: 0.01 }
        );
        io.observe(el);
      }

      const getVal = evaluateLater(expression);
      let currentSrc = '';
      effect(() => {
        getVal((val: unknown) => {
          const next = typeof val === 'string' ? val : '';
          if (next === currentSrc) return;
          currentSrc = next;
          if (!next) {
            try {
              el.pause();
              el.removeAttribute('src');
              el.load();
            } catch {
              // Ignorar
            }
            return;
          }
          el.src = next;
          syncPlayback();
        });
      });

      cleanup(() => {
        if (typeof document !== 'undefined') {
          document.removeEventListener('visibilitychange', onVis);
        }
        if (io) {
          io.disconnect();
          io = null;
        }
        try {
          el.pause();
          el.removeAttribute('src');
          el.load();
        } catch {
          // Ignorar
        }
      });
    }
  );
}
