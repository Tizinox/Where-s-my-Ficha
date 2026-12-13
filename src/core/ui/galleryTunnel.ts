/**
 * @file src/core/ui/galleryTunnel.ts
 * Port nativo en WebGL 1 (cero dependencias externas) del túnel 3D de OriginKit hero-13.
 *
 * Geometría fiel a hero-13 (section-20-hero):
 * - Fondo #131313, neblina lineal continua (fade=100) hacia el punto de fuga
 * - Grilla cuadrada (grid=8) en las 4 paredes del túnel (piso, techo, izquierda, derecha)
 * - Losas alternas entre bloques oscuros (#181818/#1c1c1c/#222222) e imágenes con fade-in suave
 * - Usa retratos reales de las fichas del usuario desde IndexedDB (+ fallback editorial si no hay fichas)
 */

interface TunnelSlot {
  wall: 0 | 1 | 2 | 3; // 0: floor, 1: ceiling, 2: left, 3: right
  x: number;
  y: number;
  z: number;
  d: number;
}

interface SlabState {
  visible: boolean;
  isImage: boolean;
  colorIndex: number;
  imageIndex: number;
}

interface SegmentState {
  z: number;
  slabs: SlabState[];
}

interface TextureEntry {
  texture: WebGLTexture | null;
  opacity: number;
  ready: boolean;
  uvScaleX: number;
  uvScaleY: number;
  uvOffX: number;
  uvOffY: number;
}

const BG_HEX = [0x13 / 255, 0x13 / 255, 0x13 / 255] as const;
const SLAB_PALETTE: ReadonlyArray<readonly [number, number, number]> = [
  [0x18 / 255, 0x18 / 255, 0x18 / 255],
  [0x1c / 255, 0x1c / 255, 0x1c / 255],
  [0x22 / 255, 0x22 / 255, 0x22 / 255],
  [0x16 / 255, 0x16 / 255, 0x16 / 255],
];
const SOLID_MODE_PALETTE: ReadonlyArray<readonly [number, number, number]> = [
  [0x1b / 255, 0x1b / 255, 0x1e / 255],
  [0x24 / 255, 0x24 / 255, 0x29 / 255],
  [0x2d / 255, 0x2b / 255, 0x32 / 255],
  [0x1e / 255, 0x21 / 255, 0x26 / 255],
  [0x29 / 255, 0x26 / 255, 0x28 / 255],
  [0x34 / 255, 0x32 / 255, 0x38 / 255],
];

const TUNNEL_WIDTH = 2.0;
const TUNNEL_HEIGHT = 1.8;
const BASE_SEGMENT_DEPTH = 1.0;
const TUNNEL_LENGTH = 15.0;
const GRID_ROWS = 8;
const BASE_SPEED = 0.5; // hero-13 speed=50 -> 50/100
const BOOST_SPEED = 10.0; // hero-13 boost=100 -> 100/10
const SCROLL_TO_Z = 0.05;
const CAMERA_CHASE = 0.1;
const FADE_IN_SECONDS = 0.85;

const VERT_SRC = `
attribute vec3 aPos;
attribute vec2 aUv;
uniform mat4 uProj;
uniform vec3 uTranslate;
uniform vec2 uUvScale;
uniform vec2 uUvOffset;
varying vec2 vUv;
varying float vDepth;
void main() {
  vec3 worldPos = aPos + uTranslate;
  vDepth = -worldPos.z;
  vUv = aUv * uUvScale + uUvOffset;
  gl_Position = uProj * vec4(worldPos, 1.0);
}
`;

const FRAG_SRC = `
precision mediump float;
uniform vec3 uColor;
uniform vec3 uFogColor;
uniform float uFogNear;
uniform float uFogFar;
uniform float uOpacity;
uniform int uUseTex;
uniform sampler2D uTex;
varying vec2 vUv;
varying float vDepth;
void main() {
  vec3 base = uUseTex == 1 ? texture2D(uTex, vUv).rgb : uColor;
  float fogFactor = clamp((vDepth - uFogNear) / max(0.001, (uFogFar - uFogNear)), 0.0, 1.0);
  vec3 col = mix(base, uFogColor, fogFactor);
  float alpha = uOpacity * (1.0 - fogFactor);
  gl_FragColor = vec4(col, alpha);
}
`;

function compileShader(gl: WebGLRenderingContext, type: number, src: string): WebGLShader | null {
  const shader = gl.createShader(type);
  if (!shader) return null;
  gl.shaderSource(shader, src);
  gl.compileShader(shader);
  if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) {
    gl.deleteShader(shader);
    return null;
  }
  return shader;
}

function buildPerspectiveMatrix(fovDeg: number, aspect: number, near: number, far: number): Float32Array<ArrayBuffer> {
  const f = 1.0 / Math.tan((fovDeg * Math.PI) / 360);
  const nf = 1 / (near - far);
  return new Float32Array([
    f / aspect, 0, 0, 0,
    0, f, 0, 0,
    0, 0, (far + near) * nf, -1,
    0, 0, 2 * far * near * nf, 0,
  ]);
}

function createProceduralFallbackCard(index: number): HTMLCanvasElement {
  const size = 256;
  const c = document.createElement('canvas');
  c.width = size;
  c.height = size;
  const ctx = c.getContext('2d');
  if (!ctx) return c;

  // Estética monocroma editorial de alto contraste (fiel al tono sobrio de hero-13)
  const palettes = [
    ['#1d1f26', '#2c303a', '#d4c3a3'],
    ['#1b1b20', '#2e2a33', '#c7b8a1'],
    ['#181c20', '#273138', '#9eb8c2'],
    ['#211c1b', '#362c29', '#d8b49c'],
    ['#191b1f', '#292e36', '#c8c4bc'],
    ['#1d1b22', '#312c38', '#b8adc8'],
  ];
  const [c0, c1, accent] = palettes[index % palettes.length];

  const grad = ctx.createLinearGradient(0, 0, size, size);
  grad.addColorStop(0, c0);
  grad.addColorStop(1, c1);
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, size, size);

  // Halo suave tipo retrato editorial
  const rad = ctx.createRadialGradient(size * 0.5, size * 0.42, 12, size * 0.5, size * 0.45, size * 0.58);
  rad.addColorStop(0, `${accent}36`);
  rad.addColorStop(0.55, `${accent}0f`);
  rad.addColorStop(1, 'rgba(0,0,0,0.45)');
  ctx.fillStyle = rad;
  ctx.fillRect(0, 0, size, size);

  // Marco geométrico sutil
  ctx.strokeStyle = `${accent}44`;
  ctx.lineWidth = 2;
  ctx.strokeRect(14, 14, size - 28, size - 28);

  // Silueta minimalista de retrato/emblema
  ctx.fillStyle = `${accent}24`;
  ctx.beginPath();
  ctx.arc(size * 0.5, size * 0.38, 34, 0, Math.PI * 2);
  ctx.fill();
  ctx.beginPath();
  ctx.arc(size * 0.5, size * 0.92, 74, Math.PI, 0);
  ctx.fill();

  return c;
}

export class GalleryTunnelController {
  private canvas: HTMLCanvasElement;
  private gl: WebGLRenderingContext | null = null;
  private rafId: number | null = null;
  private alive = false;
  private pressed = false;
  private program: WebGLProgram | null = null;
  private quadBuffers: WebGLBuffer[] = [];
  private textures: TextureEntry[] = [];
  private segments: SegmentState[] = [];
  private slots: TunnelSlot[] = [];
  private projMatrix = new Float32Array(16);
  private resizeObserver: ResizeObserver | null = null;
  private onPointerDown: (() => void) | null = null;
  private onPointerUp: (() => void) | null = null;
  private onWindowResize: (() => void) | null = null;

  private segCount = 15;
  private segDepth = 1.0;
  private depthCells = 4;
  private fillChance = 0.35;
  private fogNear = 0.0;
  private fogFar = 14.25;
  private populateIndex = 0;
  private colorIndex = 0;
  private imageIndex = 0;
  private cameraZ = 0;
  private targetZ = 0;
  private lastTime = 0;
  private solidOnly = false;

  constructor(canvas: HTMLCanvasElement) {
    this.canvas = canvas;
  }

  start(imageUrls: string[] = [], options: { solidOnly?: boolean } = {}): boolean {
    if (this.alive) return true;
    this.solidOnly = Boolean(options?.solidOnly);
    let gl: WebGLRenderingContext | null = null;
    try {
      gl =
        (this.canvas.getContext('webgl', {
          antialias: true,
          alpha: false,
          powerPreference: 'high-performance',
        }) as WebGLRenderingContext | null) ||
        (this.canvas.getContext('experimental-webgl') as WebGLRenderingContext | null);
    } catch {
      return false;
    }

    if (!gl) return false;
    this.gl = gl;
    this.alive = true;

    const vs = compileShader(gl, gl.VERTEX_SHADER, VERT_SRC);
    const fs = compileShader(gl, gl.FRAGMENT_SHADER, FRAG_SRC);
    if (!vs || !fs) {
      this.destroy();
      return false;
    }

    const program = gl.createProgram();
    if (!program) {
      this.destroy();
      return false;
    }
    gl.attachShader(program, vs);
    gl.attachShader(program, fs);
    gl.linkProgram(program);
    gl.deleteShader(vs);
    gl.deleteShader(fs);

    if (!gl.getProgramParameter(program, gl.LINK_STATUS)) {
      gl.deleteProgram(program);
      this.destroy();
      return false;
    }
    this.program = program;

    // Geometría square-cell fiel a hero-13 (grid=8, cellMode="square")
    const cell = TUNNEL_HEIGHT / GRID_ROWS;
    const cols = Math.max(1, Math.round(TUNNEL_WIDTH / cell));
    this.depthCells = Math.max(1, Math.round(BASE_SEGMENT_DEPTH / cell));
    const cellDepth = cell;
    this.segDepth = this.depthCells * cell;
    const tunnelH = cell * GRID_ROWS;
    const tunnelW = cell * cols;
    const hw = tunnelW / 2;
    const hh = tunnelH / 2;

    this.segCount = Math.max(6, Math.round(TUNNEL_LENGTH / this.segDepth));
    const perimeterCells = 2 * cols + 2 * GRID_ROWS;
    const countMatched = Math.min(0.5, (2 * GRID_ROWS * cellDepth) / perimeterCells);
    this.fillChance = (countMatched + 0.5) / 2;
    this.fogFar = this.segCount * this.segDepth * 0.95;
    this.fogNear = 0; // fade = 100

    // 4 quads (floor, ceiling, left, right) centrados en el origen: (x, y, z, u, v)
    const halfW = cell / 2;
    const halfD = cellDepth / 2;
    const wallQuads: number[][] = [
      // 0: Floor (y = 0, spans x & z)
      [
        -halfW, 0, halfD, 0, 1,
        halfW, 0, halfD, 1, 1,
        -halfW, 0, -halfD, 0, 0,
        halfW, 0, -halfD, 1, 0,
      ],
      // 1: Ceiling
      [
        -halfW, 0, -halfD, 0, 0,
        halfW, 0, -halfD, 1, 0,
        -halfW, 0, halfD, 0, 1,
        halfW, 0, halfD, 1, 1,
      ],
      // 2: Left wall (x = 0, spans y & z)
      [
        0, -halfW, halfD, 0, 1,
        0, -halfW, -halfD, 1, 1,
        0, halfW, halfD, 0, 0,
        0, halfW, -halfD, 1, 0,
      ],
      // 3: Right wall
      [
        0, -halfW, -halfD, 0, 1,
        0, -halfW, halfD, 1, 1,
        0, halfW, -halfD, 0, 0,
        0, halfW, halfD, 1, 0,
      ],
    ];

    this.quadBuffers = wallQuads.map((verts) => {
      const buf = gl.createBuffer()!;
      gl.bindBuffer(gl.ARRAY_BUFFER, buf);
      gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(verts), gl.STATIC_DRAW);
      return buf;
    });

    // Construir slots del segmento
    this.slots = [];
    for (let d = 0; d < this.depthCells; d++) {
      const z = -(d + 0.5) * cellDepth;
      for (let i = 0; i < cols; i++) {
        const x = -hw + i * cell + cell / 2;
        this.slots.push({ wall: 0, x, y: -hh, z, d });
        this.slots.push({ wall: 1, x, y: hh, z, d });
      }
      for (let i = 0; i < GRID_ROWS; i++) {
        const y = -hh + i * cell + cell / 2;
        this.slots.push({ wall: 2, x: -hw, y, z, d });
        this.slots.push({ wall: 3, x: hw, y, z, d });
      }
    }

    // Texturas iniciales (fallback editorial instantáneo en frame 1, omitido en modo solo colores sólidos)
    this.textures = [];
    if (!this.solidOnly) {
      for (let i = 0; i < 6; i++) {
        const card = createProceduralFallbackCard(i);
        const tex = this.uploadTexture(gl, card);
        this.textures.push({
          texture: tex,
          opacity: 0.72,
          ready: true,
          uvScaleX: 1,
          uvScaleY: 1,
          uvOffX: 0,
          uvOffY: 0,
        });
      }

      // Si hay imágenes reales disponibles, cargarlas y reemplazar progresivamente
      if (imageUrls.length > 0) {
        this.setImages(imageUrls);
      }
    }

    // Crear pool de segmentos
    this.segments = [];
    this.populateIndex = 0;
    this.colorIndex = 0;
    this.imageIndex = 0;
    for (let i = 0; i < this.segCount; i++) {
      const seg: SegmentState = {
        z: -i * this.segDepth,
        slabs: this.slots.map(() => ({ visible: false, isImage: false, colorIndex: 0, imageIndex: 0 })),
      };
      this.populateSegment(seg);
      this.segments.push(seg);
    }

    gl.enable(gl.BLEND);
    gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA);
    gl.enable(gl.DEPTH_TEST);
    gl.depthFunc(gl.LEQUAL);
    gl.clearColor(BG_HEX[0], BG_HEX[1], BG_HEX[2], 1.0);

    const handleResize = () => this.resize();
    this.onWindowResize = handleResize;
    window.addEventListener('resize', handleResize);
    if (typeof ResizeObserver !== 'undefined') {
      this.resizeObserver = new ResizeObserver(handleResize);
      this.resizeObserver.observe(this.canvas);
    }
    this.resize();

    // Acelerar al mantener presionado (igual que hero-13)
    this.onPointerDown = () => { this.pressed = true; };
    this.onPointerUp = () => { this.pressed = false; };
    this.canvas.addEventListener('pointerdown', this.onPointerDown);
    window.addEventListener('pointerup', this.onPointerUp);
    window.addEventListener('pointercancel', this.onPointerUp);

    this.lastTime = performance.now();
    const tick = (now: number) => {
      if (!this.alive) return;
      this.rafId = requestAnimationFrame(tick);
      const dt = Math.min((now - this.lastTime) / 1000, 0.05);
      this.lastTime = now;
      this.renderFrame(dt);
    };
    this.rafId = requestAnimationFrame(tick);
    return true;
  }

  /**
   * Reemplaza/inyecta retratos reales (ej. fichas del usuario desde IndexedDB)
   * con fade-in suave y recorte cover 1:1.
   */
  setImages(urls: string[]): void {
    const gl = this.gl;
    if (!gl || !this.alive) return;
    const valid = urls.filter((u) => typeof u === 'string' && u.length > 0).slice(0, 12);
    if (valid.length === 0) return;

    valid.forEach((url, idx) => {
      const img = new Image();
      img.crossOrigin = 'anonymous';
      img.onload = () => {
        if (!this.alive || !this.gl) return;
        const tex = this.uploadTexture(this.gl, img);
        if (!tex) return;

        const iw = img.naturalWidth || img.width || 1;
        const ih = img.naturalHeight || img.height || 1;
        const aspect = iw / ih;
        let uvScaleX = 1;
        let uvScaleY = 1;
        let uvOffX = 0;
        let uvOffY = 0;
        if (aspect > 1) {
          uvScaleX = 1 / aspect;
          uvOffX = (1 - uvScaleX) / 2;
        } else {
          uvScaleY = aspect;
          uvOffY = (1 - uvScaleY) * 0.25; // prioriza la parte superior del retrato (rostro)
        }

        const slotIdx = idx % Math.max(this.textures.length, valid.length);
        const entry: TextureEntry = {
          texture: tex,
          opacity: 0,
          ready: true,
          uvScaleX,
          uvScaleY,
          uvOffX,
          uvOffY,
        };
        if (slotIdx < this.textures.length) {
          const prev = this.textures[slotIdx];
          if (prev?.texture) this.gl.deleteTexture(prev.texture);
          this.textures[slotIdx] = entry;
        } else {
          this.textures.push(entry);
        }
      };
      img.src = url;
    });
  }

  private uploadTexture(gl: WebGLRenderingContext, source: HTMLImageElement | HTMLCanvasElement): WebGLTexture | null {
    const tex = gl.createTexture();
    if (!tex) return null;
    gl.bindTexture(gl.TEXTURE_2D, tex);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    try {
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, source);
    } catch {
      gl.deleteTexture(tex);
      return null;
    }
    return tex;
  }

  private populateSegment(seg: SegmentState): void {
    const baseRow = this.populateIndex;
    this.populateIndex += this.depthCells;

    for (let i = 0; i < seg.slabs.length; i++) {
      const slab = seg.slabs[i];
      const takesSlabs = (baseRow + this.slots[i].d) % 2 === 0;
      if (!takesSlabs || Math.random() > this.fillChance) {
        slab.visible = false;
        continue;
      }
      slab.visible = true;
      const palette = this.solidOnly ? SOLID_MODE_PALETTE : SLAB_PALETTE;
      if (this.solidOnly || Math.random() > 0.5) {
        slab.isImage = false;
        slab.colorIndex = (5 * this.colorIndex) % palette.length;
        this.colorIndex++;
      } else {
        slab.isImage = true;
        slab.imageIndex = this.imageIndex % Math.max(1, this.textures.length);
        this.imageIndex++;
      }
    }
  }

  private resize(): void {
    const gl = this.gl;
    if (!gl || !this.alive) return;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const w = Math.max(1, this.canvas.clientWidth || window.innerWidth);
    const h = Math.max(1, this.canvas.clientHeight || window.innerHeight);
    this.canvas.width = Math.round(w * dpr);
    this.canvas.height = Math.round(h * dpr);
    gl.viewport(0, 0, this.canvas.width, this.canvas.height);
    this.projMatrix = buildPerspectiveMatrix(45, w / h, 0.1, 100);
  }

  private renderFrame(dt: number): void {
    const gl = this.gl;
    const prog = this.program;
    if (!gl || !prog) return;

    const frameScale = dt * 60;
    const rate = this.pressed ? BOOST_SPEED : BASE_SPEED;
    this.targetZ -= rate * SCROLL_TO_Z * frameScale;
    this.cameraZ += (this.targetZ - this.cameraZ) * CAMERA_CHASE;

    // Reciclar segmentos que quedaron detrás de la cámara
    const totalLength = this.segCount * this.segDepth;
    for (let i = 0; i < this.segments.length; i++) {
      const seg = this.segments[i];
      if (seg.z > this.cameraZ + this.segDepth) {
        seg.z -= totalLength;
        this.populateSegment(seg);
      }
    }

    // Fade-in de texturas recién cargadas
    for (let i = 0; i < this.textures.length; i++) {
      const entry = this.textures[i];
      if (entry.ready && entry.opacity < 1) {
        entry.opacity = Math.min(1, entry.opacity + dt / FADE_IN_SECONDS);
      }
    }

    gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
    gl.useProgram(prog);

    const aPos = gl.getAttribLocation(prog, 'aPos');
    const aUv = gl.getAttribLocation(prog, 'aUv');
    const uProj = gl.getUniformLocation(prog, 'uProj');
    const uTranslate = gl.getUniformLocation(prog, 'uTranslate');
    const uUvScale = gl.getUniformLocation(prog, 'uUvScale');
    const uUvOffset = gl.getUniformLocation(prog, 'uUvOffset');
    const uColor = gl.getUniformLocation(prog, 'uColor');
    const uFogColor = gl.getUniformLocation(prog, 'uFogColor');
    const uFogNear = gl.getUniformLocation(prog, 'uFogNear');
    const uFogFar = gl.getUniformLocation(prog, 'uFogFar');
    const uOpacity = gl.getUniformLocation(prog, 'uOpacity');
    const uUseTex = gl.getUniformLocation(prog, 'uUseTex');
    const uTex = gl.getUniformLocation(prog, 'uTex');

    gl.uniformMatrix4fv(uProj, false, this.projMatrix);
    gl.uniform3f(uFogColor, BG_HEX[0], BG_HEX[1], BG_HEX[2]);
    gl.uniform1f(uFogNear, this.fogNear);
    gl.uniform1f(uFogFar, this.fogFar);
    gl.uniform1i(uTex, 0);

    gl.enableVertexAttribArray(aPos);
    gl.enableVertexAttribArray(aUv);

    let boundWall = -1;
    // Dibujar segmentos de atrás hacia adelante para blending suave de neblina y fade-in
    const sorted = [...this.segments].sort((a, b) => a.z - b.z);

    for (let s = 0; s < sorted.length; s++) {
      const seg = sorted[s];
      const segRelZ = seg.z - this.cameraZ;
      for (let i = 0; i < seg.slabs.length; i++) {
        const slab = seg.slabs[i];
        if (!slab.visible) continue;

        const slot = this.slots[i];
        if (slot.wall !== boundWall) {
          gl.bindBuffer(gl.ARRAY_BUFFER, this.quadBuffers[slot.wall]);
          gl.vertexAttribPointer(aPos, 3, gl.FLOAT, false, 20, 0);
          gl.vertexAttribPointer(aUv, 2, gl.FLOAT, false, 20, 12);
          boundWall = slot.wall;
        }

        gl.uniform3f(uTranslate, slot.x, slot.y, segRelZ + slot.z);

        if (slab.isImage && this.textures.length > 0) {
          const entry = this.textures[slab.imageIndex % this.textures.length];
          if (!entry?.texture || entry.opacity <= 0.01) continue;
          gl.activeTexture(gl.TEXTURE0);
          gl.bindTexture(gl.TEXTURE_2D, entry.texture);
          gl.uniform1i(uUseTex, 1);
          gl.uniform1f(uOpacity, entry.opacity);
          gl.uniform2f(uUvScale, entry.uvScaleX, entry.uvScaleY);
          gl.uniform2f(uUvOffset, entry.uvOffX, entry.uvOffY);
        } else {
          const palette = this.solidOnly ? SOLID_MODE_PALETTE : SLAB_PALETTE;
          const rgb = palette[slab.colorIndex % palette.length];
          gl.uniform1i(uUseTex, 0);
          gl.uniform3f(uColor, rgb[0], rgb[1], rgb[2]);
          gl.uniform1f(uOpacity, 1.0);
          gl.uniform2f(uUvScale, 1, 1);
          gl.uniform2f(uUvOffset, 0, 0);
        }

        gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
      }
    }
  }

  destroy(): void {
    this.alive = false;
    if (this.rafId !== null) {
      cancelAnimationFrame(this.rafId);
      this.rafId = null;
    }
    if (this.resizeObserver) {
      this.resizeObserver.disconnect();
      this.resizeObserver = null;
    }
    if (this.onWindowResize) {
      window.removeEventListener('resize', this.onWindowResize);
      this.onWindowResize = null;
    }
    if (this.onPointerDown) {
      this.canvas.removeEventListener('pointerdown', this.onPointerDown);
      this.onPointerDown = null;
    }
    if (this.onPointerUp) {
      window.removeEventListener('pointerup', this.onPointerUp);
      window.removeEventListener('pointercancel', this.onPointerUp);
      this.onPointerUp = null;
    }

    const gl = this.gl;
    if (gl) {
      for (const b of this.quadBuffers) gl.deleteBuffer(b);
      for (const t of this.textures) {
        if (t.texture) gl.deleteTexture(t.texture);
      }
      if (this.program) gl.deleteProgram(this.program);
      this.quadBuffers = [];
      this.textures = [];
      this.program = null;
      this.gl = null;
    }
  }
}
