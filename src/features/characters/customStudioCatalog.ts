/**
 * @file src/features/characters/customStudioCatalog.ts
 * Catálogo completo estilo Tally para el Estudio de Secciones Personalizadas.
 *
 * Categorías (adaptadas a fichas de personaje / rol, omitiendo bloques ajenos como Pagos, Firma o Teléfono):
 * - fields: Campos y Datos (Respuesta corta, larga, Etiquetas, Desplegable, Checklist, Número, Medidor, Escala/Eje, Puntuación, Ranking, Tabla, Fecha, Paleta de color, Vínculo a ficha)
 * - layout: Estructura y Texto (Columnas, Acordeón, Tarjeta, Colección repetible, Texto fijo, Encabezados H1/H2/H3, Separador, Aviso/Etiqueta destacada)
 * - media:  Multimedia y Enlaces (Imagen/GIF, Galería multi-imagen, Enlace, Audio/Tema musical, Video/Clip)
 * - rpg:    RPG / Avanzados (plegable: Tiempos y Coste, Rareza)
 */

export type StudioBlockId =
  | 'input'
  | 'textarea'
  | 'badge_select'
  | 'dropdown'
  | 'checklist'
  | 'number'
  | 'stat'
  | 'scale'
  | 'rating'
  | 'ranking'
  | 'matrix'
  | 'date'
  | 'color_palette'
  | 'char_link'
  | 'text_block'
  | 'heading'
  | 'heading2'
  | 'heading3'
  | 'divider'
  | 'accent_bar'
  | 'callout'
  | 'columns'
  | 'toggle'
  | 'card'
  | 'tabs'
  | 'collection'
  | 'image'
  | 'gallery'
  | 'link'
  | 'audio'
  | 'video'
  | 'time_cost'
  | 'rarity';

export type StudioFieldType = Exclude<StudioBlockId, 'heading2' | 'heading3'>;
export type StudioBlockGroup = 'fields' | 'layout' | 'media' | 'rpg';

export interface StudioBlockDef {
  id: StudioBlockId;
  type: StudioFieldType;
  label: string;
  desc: string;
  icon: string;
  group: StudioBlockGroup;
  defaultWidth: 'full' | 'half' | 'third';
  supportsWidth: boolean;
  keywords: string[];
  headingLevel?: 1 | 2 | 3;
}

export const STUDIO_BLOCK_CATALOG: StudioBlockDef[] = [
  // ── 1. CAMPOS Y DATOS (Questions) ─────────────────────────────────
  {
    id: 'input',
    type: 'input',
    label: 'Respuesta corta',
    desc: 'Campo breve de una línea (origen, apodo, ocupación...)',
    icon: 'type',
    group: 'fields',
    defaultWidth: 'half',
    supportsWidth: true,
    keywords: ['dato', 'corto', 'short', 'input', 'campo', 'linea', 'respuesta'],
  },
  {
    id: 'textarea',
    type: 'textarea',
    label: 'Respuesta larga',
    desc: 'Párrafos, historia, lore o notas extensas',
    icon: 'file-text',
    group: 'fields',
    defaultWidth: 'full',
    supportsWidth: true,
    keywords: ['texto', 'largo', 'long', 'parrafo', 'lore', 'notas', 'textarea', 'respuesta'],
  },
  {
    id: 'badge_select',
    type: 'badge_select',
    label: 'Etiquetas / Opción múltiple',
    desc: 'Píldoras interactivas editables (selección única o múltiple)',
    icon: 'tags',
    group: 'fields',
    defaultWidth: 'full',
    supportsWidth: true,
    keywords: ['etiquetas', 'tags', 'selector', 'opcion', 'multiple', 'choice', 'categoria', 'pildoras'],
  },
  {
    id: 'dropdown',
    type: 'dropdown',
    label: 'Desplegable',
    desc: 'Selector con buscador, descripciones por opción y nota libre opcional',
    icon: 'chevron-down',
    group: 'fields',
    defaultWidth: 'half',
    supportsWidth: true,
    keywords: ['desplegable', 'dropdown', 'select', 'lista', 'menu', 'opcion', 'tier', 'rango', 'escala'],
  },
  {
    id: 'checklist',
    type: 'checklist',
    label: 'Casillas / Checklist',
    desc: 'Ítems marcables para inventario, metas o hechizos',
    icon: 'list-checks',
    group: 'fields',
    defaultWidth: 'full',
    supportsWidth: true,
    keywords: ['casillas', 'checklist', 'checkbox', 'lista', 'tareas', 'inventario', 'check'],
  },
  {
    id: 'number',
    type: 'number',
    label: 'Número',
    desc: 'Contador numérico con unidad opcional y botones +/-',
    icon: 'hash',
    group: 'fields',
    defaultWidth: 'third',
    supportsWidth: true,
    keywords: ['numero', 'number', 'cantidad', 'oro', 'nivel', 'edad', 'contador'],
  },
  {
    id: 'stat',
    type: 'stat',
    label: 'Medidor / Barra',
    desc: 'Barra visual de progreso con valor actual y máximo',
    icon: 'gauge',
    group: 'fields',
    defaultWidth: 'third',
    supportsWidth: true,
    keywords: ['medidor', 'barra', 'stat', 'recurso', 'vida', 'energia', 'progreso'],
  },
  {
    id: 'scale',
    type: 'scale',
    label: 'Escala / Eje',
    desc: 'Espectro discreto (1–5) o eje continuo (0–100%) entre dos extremos',
    icon: 'sliders-horizontal',
    group: 'fields',
    defaultWidth: 'full',
    supportsWidth: true,
    keywords: ['escala', 'lineal', 'linear', 'scale', 'eje', 'ejes', 'personalidad', 'espectro', 'rango', 'slider'],
  },
  {
    id: 'rating',
    type: 'rating',
    label: 'Puntuación',
    desc: 'Valoración visual de 1 a 5 estrellas',
    icon: 'star',
    group: 'fields',
    defaultWidth: 'half',
    supportsWidth: true,
    keywords: ['puntuacion', 'rating', 'estrellas', 'stars', 'afinidad', 'dificultad'],
  },
  {
    id: 'ranking',
    type: 'ranking',
    label: 'Ranking / Prioridades',
    desc: 'Lista ordenada con posiciones 1, 2, 3... reordenables',
    icon: 'list-ordered',
    group: 'fields',
    defaultWidth: 'full',
    supportsWidth: true,
    keywords: ['ranking', 'top', 'prioridades', 'orden', 'jerarquia'],
  },
  {
    id: 'matrix',
    type: 'matrix',
    label: 'Tabla / Matriz',
    desc: 'Cuadrícula editable de filas y columnas',
    icon: 'grid',
    group: 'fields',
    defaultWidth: 'full',
    supportsWidth: false,
    keywords: ['matriz', 'matrix', 'tabla', 'table', 'grid', 'cuadricula', 'resistencias'],
  },
  {
    id: 'date',
    type: 'date',
    label: 'Fecha / Cronología',
    desc: 'Fecha exacta o era de calendario ficticio',
    icon: 'calendar',
    group: 'fields',
    defaultWidth: 'half',
    supportsWidth: true,
    keywords: ['fecha', 'date', 'cumpleanos', 'cronologia', 'ano', 'calendario'],
  },
  {
    id: 'color_palette',
    type: 'color_palette',
    label: 'Color / Paleta',
    desc: 'Muestras cromáticas HEX con selector visual (ojos, cabello, aura, paleta OC)',
    icon: 'palette',
    group: 'fields',
    defaultWidth: 'half',
    supportsWidth: true,
    keywords: ['color', 'paleta', 'palette', 'hex', 'muestra', 'swatch', 'ojos', 'cabello', 'piel', 'aura', 'aesthetic'],
  },
  {
    id: 'char_link',
    type: 'char_link',
    label: 'Vínculo a Ficha (@)',
    desc: 'Conecta otros personajes de tu archivo con avatar, rol y salto en 1 clic',
    icon: 'contact',
    group: 'fields',
    defaultWidth: 'full',
    supportsWidth: true,
    keywords: ['vinculo', 'personaje', 'ficha', 'mencion', 'relacion', 'aliado', 'rival', 'link', 'character', 'avatar'],
  },

  // ── 2. ESTRUCTURA Y TEXTO (Layout blocks) ─────────────────────────
  {
    id: 'collection',
    type: 'collection',
    label: 'Colección / Lista de Tarjetas',
    desc: 'Tarjetas repetibles (+ Añadir) con imagen, etiqueta, búsqueda y colapso (como Habilidades o Arsenal)',
    icon: 'layout-list',
    group: 'layout',
    defaultWidth: 'full',
    supportsWidth: false,
    keywords: ['coleccion', 'collection', 'repetible', 'tarjetas', 'habilidades', 'arsenal', 'hechizos', 'grimorio', 'relaciones', 'inventario', 'lista'],
  },
  {
    id: 'columns',
    type: 'columns',
    label: 'Columnas',
    desc: 'Divide el espacio en 2 o 3 columnas reales con bloques apilados',
    icon: 'columns-2',
    group: 'layout',
    defaultWidth: 'full',
    supportsWidth: false,
    keywords: ['columnas', 'columns', 'layout', 'dividir', 'lado', 'bento', 'fila', 'dos', 'tres', 'grid'],
  },
  {
    id: 'toggle',
    type: 'toggle',
    label: 'Acordeón / Desplegable',
    desc: 'Sección plegable para ocultar y agrupar bloques (lore, fases, secretos)',
    icon: 'chevrons-up-down',
    group: 'layout',
    defaultWidth: 'full',
    supportsWidth: true,
    keywords: ['acordeon', 'toggle', 'desplegable', 'plegable', 'spoiler', 'ocultar', 'colapsar', 'contenedor', 'lore'],
  },
  {
    id: 'card',
    type: 'card',
    label: 'Tarjeta / Grupo',
    desc: 'Recuadro visual con acento propio para agrupar varios bloques como unidad',
    icon: 'box',
    group: 'layout',
    defaultWidth: 'full',
    supportsWidth: true,
    keywords: ['tarjeta', 'card', 'grupo', 'caja', 'contenedor', 'panel', 'agrupar', 'seccion', 'bloque'],
  },
  {
    id: 'tabs',
    type: 'tabs',
    label: 'Pestañas / Fases',
    desc: 'Organiza variantes, formas, fases o builds en pestañas internas',
    icon: 'folder-kanban',
    group: 'layout',
    defaultWidth: 'full',
    supportsWidth: false,
    keywords: ['pestanas', 'tabs', 'fases', 'formas', 'variantes', 'transformaciones', 'builds', 'estados', 'contenedor', 'subpestanas', 'timeskip'],
  },
  {
    id: 'text_block',
    type: 'text_block',
    label: 'Texto libre',
    desc: 'Párrafo editorial o cita sin caja de formulario',
    icon: 'align-left',
    group: 'layout',
    defaultWidth: 'full',
    supportsWidth: false,
    keywords: ['texto', 'text', 'parrafo', 'editorial', 'nota', 'cita'],
  },
  {
    id: 'heading',
    type: 'heading',
    label: 'Encabezado 1',
    desc: 'Título grande de capítulo o bloque principal',
    icon: 'heading-1',
    group: 'layout',
    defaultWidth: 'full',
    supportsWidth: false,
    keywords: ['h1', 'titulo', 'encabezado', 'heading', 'capitulo'],
    headingLevel: 1,
  },
  {
    id: 'heading2',
    type: 'heading',
    label: 'Encabezado 2',
    desc: 'Subtítulo mediano para agrupar campos',
    icon: 'heading-2',
    group: 'layout',
    defaultWidth: 'full',
    supportsWidth: false,
    keywords: ['h2', 'subtitulo', 'encabezado', 'heading'],
    headingLevel: 2,
  },
  {
    id: 'heading3',
    type: 'heading',
    label: 'Encabezado 3',
    desc: 'Encabezado compacto de detalle',
    icon: 'heading-3',
    group: 'layout',
    defaultWidth: 'full',
    supportsWidth: false,
    keywords: ['h3', 'encabezado', 'heading', 'chico'],
    headingLevel: 3,
  },
  {
    id: 'divider',
    type: 'divider',
    label: 'Separador',
    desc: 'Línea divisoria horizontal con color, grosor, estilo y etiqueta opcional',
    icon: 'minus',
    group: 'layout',
    defaultWidth: 'full',
    supportsWidth: false,
    keywords: ['separador', 'divider', 'linea', 'divisor', 'corte', 'hr', 'barra', 'horizontal'],
  },
  {
    id: 'accent_bar',
    type: 'accent_bar',
    label: 'Barra de acento',
    desc: 'Barra visual horizontal o vertical de color libre para dar entonación y jerarquía',
    icon: 'sliders-horizontal',
    group: 'layout',
    defaultWidth: 'full',
    supportsWidth: true,
    keywords: ['barra', 'acento', 'vertical', 'horizontal', 'color', 'linea', 'borde', 'decoracion', 'bar', 'accent'],
  },
  {
    id: 'callout',
    type: 'callout',
    label: 'Nota destacada',
    desc: 'Banner con borde de acento para avisos, reglas o citas',
    icon: 'bookmark',
    group: 'layout',
    defaultWidth: 'full',
    supportsWidth: false,
    keywords: ['aviso', 'nota', 'destacada', 'callout', 'label', 'etiqueta', 'banner'],
  },

  // ── 3. MULTIMEDIA Y ENLACES (Embed blocks) ────────────────────────
  {
    id: 'image',
    type: 'image',
    label: 'Imagen / GIF',
    desc: 'Ilustración 16:9 con recorte, zoom y soporte GIF',
    icon: 'image',
    group: 'media',
    defaultWidth: 'full',
    supportsWidth: true,
    keywords: ['imagen', 'image', 'foto', 'gif', 'media', 'ilustracion'],
  },
  {
    id: 'gallery',
    type: 'gallery',
    label: 'Galería multi-imagen',
    desc: 'Cuadrícula de varias imágenes o GIFs con pie de foto y vista ampliada',
    icon: 'images',
    group: 'media',
    defaultWidth: 'full',
    supportsWidth: true,
    keywords: ['galeria', 'gallery', 'imagenes', 'fotos', 'moodboard', 'album', 'referencias'],
  },
  {
    id: 'link',
    type: 'link',
    label: 'Enlace / Referencia',
    desc: 'Tarjeta con enlace externo a wiki, playlist o documento',
    icon: 'link',
    group: 'media',
    defaultWidth: 'half',
    supportsWidth: true,
    keywords: ['enlace', 'link', 'url', 'referencia', 'web', 'playlist'],
  },
  {
    id: 'audio',
    type: 'audio',
    label: 'Audio / Tema musical',
    desc: 'Incrusta un tema de Spotify, SoundCloud o audio directo',
    icon: 'volume-2',
    group: 'media',
    defaultWidth: 'full',
    supportsWidth: true,
    keywords: ['audio', 'musica', 'ost', 'spotify', 'cancion', 'tema', 'voz'],
  },
  {
    id: 'video',
    type: 'video',
    label: 'Video / Clip',
    desc: 'Incrusta un clip de YouTube o Vimeo dentro de la ficha',
    icon: 'film',
    group: 'media',
    defaultWidth: 'full',
    supportsWidth: true,
    keywords: ['video', 'youtube', 'clip', 'amv', 'embed', 'vimeo'],
  },

  // ── 4. RPG / AVANZADOS (Plegable) ─────────────────────────────────
  {
    id: 'time_cost',
    type: 'time_cost',
    label: 'Tiempos y Coste',
    desc: 'Bloque compacto de TD (Duración), CD y Coste',
    icon: 'clock',
    group: 'rpg',
    defaultWidth: 'full',
    supportsWidth: true,
    keywords: ['tiempos', 'td', 'cd', 'coste', 'cooldown', 'duracion', 'rpg'],
  },
  {
    id: 'rarity',
    type: 'rarity',
    label: 'Rareza',
    desc: 'Selector de 6 rangos (Común a Mítico)',
    icon: 'gem',
    group: 'rpg',
    defaultWidth: 'full',
    supportsWidth: true,
    keywords: ['rareza', 'calidad', 'rango', 'epico', 'legendario', 'mitico', 'rpg'],
  },
];

export const CORE_STUDIO_BLOCKS = STUDIO_BLOCK_CATALOG.filter((b) => b.group !== 'rpg');
export const FIELD_STUDIO_BLOCKS = STUDIO_BLOCK_CATALOG.filter((b) => b.group === 'fields');
export const LAYOUT_STUDIO_BLOCKS = STUDIO_BLOCK_CATALOG.filter((b) => b.group === 'layout');
export const MEDIA_STUDIO_BLOCKS = STUDIO_BLOCK_CATALOG.filter((b) => b.group === 'media');
export const RPG_STUDIO_BLOCKS = STUDIO_BLOCK_CATALOG.filter((b) => b.group === 'rpg');

export function filterStudioBlocks(query: string, includeRpg = false): StudioBlockDef[] {
  const clean = String(query || '')
    .replace(/^\/+/, '')
    .trim()
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '');

  if (!clean) {
    return includeRpg ? STUDIO_BLOCK_CATALOG : CORE_STUDIO_BLOCKS;
  }

  return STUDIO_BLOCK_CATALOG.filter((b) => {
    const haystack = [b.label, b.desc, b.id, b.type, ...b.keywords]
      .join(' ')
      .toLowerCase()
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '');
    return haystack.includes(clean);
  });
}

export function sanitizeExternalUrl(raw: string): string {
  const s = String(raw || '').trim();
  if (!s) return '';
  if (/^https?:\/\//i.test(s)) return s;
  if (/^[a-z0-9-]+(\.[a-z0-9-]+)+/i.test(s)) return `https://${s}`;
  return '';
}

export function parseVideoEmbedUrl(raw: string): string {
  const url = sanitizeExternalUrl(raw);
  if (!url) return '';
  try {
    const u = new URL(url);
    const host = u.hostname.replace(/^www\./, '').toLowerCase();
    if (host === 'youtube.com' || host === 'm.youtube.com' || host === 'music.youtube.com') {
      const v = u.searchParams.get('v');
      if (v) return `https://www.youtube-nocookie.com/embed/${encodeURIComponent(v)}`;
      const parts = u.pathname.split('/').filter(Boolean);
      if ((parts[0] === 'embed' || parts[0] === 'shorts') && parts[1]) {
        return `https://www.youtube-nocookie.com/embed/${encodeURIComponent(parts[1])}`;
      }
    }
    if (host === 'youtu.be') {
      const id = u.pathname.split('/').filter(Boolean)[0];
      if (id) return `https://www.youtube-nocookie.com/embed/${encodeURIComponent(id)}`;
    }
    if (host === 'vimeo.com') {
      const id = u.pathname.split('/').filter(Boolean)[0];
      if (id && /^\d+$/.test(id)) return `https://player.vimeo.com/video/${id}`;
    }
  } catch {
    return '';
  }
  return '';
}

export function parseAudioEmbedInfo(raw: string): { kind: 'spotify' | 'soundcloud' | 'vocaroo' | 'direct' | 'link' | 'none'; src: string } {
  const url = sanitizeExternalUrl(raw);
  if (!url) return { kind: 'none', src: '' };
  try {
    const u = new URL(url);
    const host = u.hostname.replace(/^www\./, '').toLowerCase();
    if (host === 'open.spotify.com') {
      const parts = u.pathname.split('/').filter(Boolean);
      const validKind = ['track', 'album', 'playlist', 'episode'].find((k) => parts.includes(k));
      if (validKind) {
        const idx = parts.indexOf(validKind);
        const itemId = parts[idx + 1];
        if (itemId) {
          return { kind: 'spotify', src: `https://open.spotify.com/embed/${validKind}/${encodeURIComponent(itemId)}?theme=0` };
        }
      }
    }
    if (host.includes('soundcloud.com') && u.pathname.split('/').filter(Boolean).length >= 2) {
      return {
        kind: 'soundcloud',
        src: `https://w.soundcloud.com/player/?url=${encodeURIComponent(url)}&color=%23C8AA6E&auto_play=false&hide_related=true&show_comments=false&show_user=true&show_reposts=false&show_teaser=false`,
      };
    }
    if (host.includes('vocaroo.com') || host === 'voca.ro') {
      const id = u.pathname.split('/').filter(Boolean).pop();
      if (id) {
        return { kind: 'vocaroo', src: `https://vocaroo.com/embed/${encodeURIComponent(id)}?autoplay=0` };
      }
    }
    if (/\.(mp3|ogg|wav|m4a|flac)(\?.*)?$/i.test(u.pathname)) {
      return { kind: 'direct', src: url };
    }
    return { kind: 'link', src: url };
  } catch {
    return { kind: 'none', src: '' };
  }
}

export type StudioWidthKey = 'quarter' | 'third' | 'half' | 'two-thirds' | 'three-quarters' | 'full';

export interface StudioWidthOption {
  id: StudioWidthKey;
  label: string;
  cols: number;
  pct: number;
}

export const STUDIO_WIDTH_OPTIONS: StudioWidthOption[] = [
  { id: 'quarter', label: '25%', cols: 3, pct: 25 },
  { id: 'third', label: '33%', cols: 4, pct: 33 },
  { id: 'half', label: '50%', cols: 6, pct: 50 },
  { id: 'two-thirds', label: '67%', cols: 8, pct: 67 },
  { id: 'three-quarters', label: '75%', cols: 9, pct: 75 },
  { id: 'full', label: '100%', cols: 12, pct: 100 },
];

export function getStudioWidthOption(width?: string): StudioWidthOption {
  return STUDIO_WIDTH_OPTIONS.find((w) => w.id === width) || STUDIO_WIDTH_OPTIONS[STUDIO_WIDTH_OPTIONS.length - 1];
}

export function ratioToStudioWidth(ratio: number): StudioWidthKey {
  const pct = Math.max(20, Math.min(100, ratio * 100));
  let best = STUDIO_WIDTH_OPTIONS[STUDIO_WIDTH_OPTIONS.length - 1];
  let bestDiff = Infinity;
  for (const opt of STUDIO_WIDTH_OPTIONS) {
    const diff = Math.abs(opt.pct - pct);
    if (diff < bestDiff) {
      bestDiff = diff;
      best = opt;
    }
  }
  return best.id;
}

export type StudioImageAspect = '16/9' | '4/3' | '1/1' | '3/4';

export const STUDIO_IMAGE_ASPECTS: { id: StudioImageAspect; label: string; className: string }[] = [
  { id: '16/9', label: '16:9', className: 'aspect-video' },
  { id: '4/3', label: '4:3', className: 'aspect-[4/3]' },
  { id: '1/1', label: '1:1', className: 'aspect-square' },
  { id: '3/4', label: '3:4', className: 'aspect-[3/4]' },
];

export function getStudioImageAspectClass(ratio?: string): string {
  const found = STUDIO_IMAGE_ASPECTS.find((a) => a.id === ratio);
  return found ? found.className : 'aspect-video';
}

export interface StudioLinkMeta {
  title?: string;
  author?: string;
  thumbnail?: string;
  provider?: string;
  url?: string;
}

export interface StudioLinkPreview {
  kind: 'none' | 'spotify' | 'youtube' | 'soundcloud' | 'vimeo' | 'vocaroo' | 'audio' | 'image' | 'bookmark';
  url: string;
  host: string;
  provider: string;
  accent: string;
  embedSrc: string;
  thumbnail: string;
  favicon: string;
  title: string;
  author: string;
  compactSpotify: boolean;
}

const KNOWN_LINK_PLATFORMS: Array<{ match: (host: string) => boolean; provider: string; accent: string }> = [
  { match: (h) => h.includes('spotify.com'), provider: 'Spotify', accent: '#1DB954' },
  { match: (h) => h === 'music.youtube.com', provider: 'YouTube Music', accent: '#FF0033' },
  { match: (h) => h.includes('youtube.com') || h === 'youtu.be', provider: 'YouTube', accent: '#FF0033' },
  { match: (h) => h.includes('soundcloud.com'), provider: 'SoundCloud', accent: '#FF5500' },
  { match: (h) => h.includes('vocaroo.com') || h === 'voca.ro', provider: 'Vocaroo', accent: '#84CC16' },
  { match: (h) => h.includes('vimeo.com'), provider: 'Vimeo', accent: '#1AB7EA' },
  { match: (h) => h.includes('pinterest.'), provider: 'Pinterest', accent: '#E60023' },
  { match: (h) => h.includes('toyhou.se'), provider: 'Toyhouse', accent: '#60A5FA' },
  { match: (h) => h.includes('artstation.com'), provider: 'ArtStation', accent: '#13AFF0' },
  { match: (h) => h.includes('carrd.co'), provider: 'Carrd', accent: '#818CF8' },
  { match: (h) => h.includes('discord.gg') || h.includes('discord.com'), provider: 'Discord', accent: '#5865F2' },
  { match: (h) => h === 'x.com' || h.includes('twitter.com'), provider: 'X / Twitter', accent: '#94A3B8' },
  { match: (h) => h.includes('github.com'), provider: 'GitHub', accent: '#CBD5E1' },
  { match: (h) => h.includes('wikipedia.org'), provider: 'Wikipedia', accent: '#CBD5E1' },
  { match: (h) => h.includes('fandom.com'), provider: 'Fandom Wiki', accent: '#FA005A' },
  { match: (h) => h.includes('deviantart.com'), provider: 'DeviantArt', accent: '#05CC47' },
  { match: (h) => h.includes('instagram.com'), provider: 'Instagram', accent: '#E1306C' },
  { match: (h) => h.includes('tiktok.com'), provider: 'TikTok', accent: '#FE2C55' },
  { match: (h) => h.includes('twitch.tv'), provider: 'Twitch', accent: '#9146FF' },
];

export function parseLinkPreview(raw: string, meta?: StudioLinkMeta | null): StudioLinkPreview {
  const url = sanitizeExternalUrl(raw);
  const empty: StudioLinkPreview = {
    kind: 'none',
    url: '',
    host: '',
    provider: '',
    accent: '',
    embedSrc: '',
    thumbnail: '',
    favicon: '',
    title: '',
    author: '',
    compactSpotify: false,
  };
  if (!url) return empty;

  try {
    const u = new URL(url);
    const host = u.hostname.replace(/^www\./, '').toLowerCase();
    const matchedPlatform = KNOWN_LINK_PLATFORMS.find((p) => p.match(host));
    const provider = (meta && meta.url === url && meta.provider) || matchedPlatform?.provider || host;
    const accent = matchedPlatform?.accent || '';
    const favicon = `https://www.google.com/s2/favicons?domain=${encodeURIComponent(host)}&sz=64`;
    const cachedTitle = meta && meta.url === url ? (meta.title || '') : '';
    const cachedAuthor = meta && meta.url === url ? (meta.author || '') : '';
    const cachedThumb = meta && meta.url === url ? sanitizeExternalUrl(meta.thumbnail || '') : '';

    // 1. Spotify (canción, álbum, playlist, episodio, artista)
    if (host === 'open.spotify.com') {
      const parts = u.pathname.split('/').filter(Boolean);
      const validKind = ['track', 'album', 'playlist', 'episode', 'artist'].find((k) => parts.includes(k));
      if (validKind) {
        const idx = parts.indexOf(validKind);
        const itemId = parts[idx + 1];
        if (itemId) {
          return {
            kind: 'spotify',
            url,
            host,
            provider: 'Spotify',
            accent: '#1DB954',
            embedSrc: `https://open.spotify.com/embed/${validKind}/${encodeURIComponent(itemId)}?theme=0`,
            thumbnail: cachedThumb,
            favicon,
            title: cachedTitle,
            author: cachedAuthor,
            compactSpotify: validKind === 'track' || validKind === 'episode',
          };
        }
      }
    }

    // 2. YouTube / YouTube Music
    if (host === 'youtube.com' || host === 'm.youtube.com' || host === 'music.youtube.com' || host === 'youtu.be') {
      let videoId = '';
      if (host === 'youtu.be') {
        videoId = u.pathname.split('/').filter(Boolean)[0] || '';
      } else {
        videoId = u.searchParams.get('v') || '';
        if (!videoId) {
          const parts = u.pathname.split('/').filter(Boolean);
          if ((parts[0] === 'embed' || parts[0] === 'shorts') && parts[1]) {
            videoId = parts[1];
          }
        }
      }
      if (videoId) {
        const safeId = encodeURIComponent(videoId);
        return {
          kind: 'youtube',
          url,
          host,
          provider: host === 'music.youtube.com' ? 'YouTube Music' : 'YouTube',
          accent: '#FF0033',
          embedSrc: `https://www.youtube-nocookie.com/embed/${safeId}?autoplay=1`,
          thumbnail: cachedThumb || `https://i.ytimg.com/vi/${safeId}/hqdefault.jpg`,
          favicon,
          title: cachedTitle,
          author: cachedAuthor,
          compactSpotify: false,
        };
      }
    }

    // 3. SoundCloud (track / set)
    if (host === 'soundcloud.com' || host === 'm.soundcloud.com') {
      const parts = u.pathname.split('/').filter(Boolean);
      if (parts.length >= 2) {
        return {
          kind: 'soundcloud',
          url,
          host,
          provider: 'SoundCloud',
          accent: '#FF5500',
          embedSrc: `https://w.soundcloud.com/player/?url=${encodeURIComponent(url)}&color=%23c8aa6e&auto_play=false&hide_related=true&show_comments=false&show_user=true&show_reposts=false&show_teaser=false`,
          thumbnail: cachedThumb,
          favicon,
          title: cachedTitle,
          author: cachedAuthor,
          compactSpotify: false,
        };
      }
    }

    // 4. Vocaroo (clips de voz)
    if (host === 'vocaroo.com' || host === 'voca.ro') {
      const parts = u.pathname.split('/').filter(Boolean);
      const id = parts[0] === 'embed' ? parts[1] : parts[0];
      if (id && /^[a-zA-Z0-9_-]{4,}$/.test(id)) {
        return {
          kind: 'vocaroo',
          url,
          host,
          provider: 'Vocaroo',
          accent: '#84CC16',
          embedSrc: `https://vocaroo.com/embed/${encodeURIComponent(id)}?autoplay=0`,
          thumbnail: cachedThumb,
          favicon,
          title: cachedTitle || 'Muestra de voz (Vocaroo)',
          author: cachedAuthor,
          compactSpotify: false,
        };
      }
    }

    // 5. Vimeo
    if (host === 'vimeo.com') {
      const id = u.pathname.split('/').filter(Boolean)[0];
      if (id && /^\d+$/.test(id)) {
        return {
          kind: 'vimeo',
          url,
          host,
          provider: 'Vimeo',
          accent: '#1AB7EA',
          embedSrc: `https://player.vimeo.com/video/${id}`,
          thumbnail: cachedThumb,
          favicon,
          title: cachedTitle,
          author: cachedAuthor,
          compactSpotify: false,
        };
      }
    }

    // 5. Audio directo (.mp3, .ogg, .wav, .m4a, .flac)
    if (/\.(mp3|ogg|wav|m4a|flac)(\?.*)?$/i.test(u.pathname)) {
      const fileName = decodeURIComponent(u.pathname.split('/').pop() || host);
      return {
        kind: 'audio',
        url,
        host,
        provider: 'Audio',
        accent: '',
        embedSrc: url,
        thumbnail: '',
        favicon,
        title: cachedTitle || fileName,
        author: cachedAuthor || host,
        compactSpotify: false,
      };
    }

    // 6. Imagen / GIF directa
    if (/\.(png|jpe?g|webp|gif|avif)(\?.*)?$/i.test(u.pathname)) {
      const fileName = decodeURIComponent(u.pathname.split('/').pop() || host);
      return {
        kind: 'image',
        url,
        host,
        provider: 'Imagen',
        accent: '',
        embedSrc: '',
        thumbnail: url,
        favicon,
        title: cachedTitle || fileName,
        author: host,
        compactSpotify: false,
      };
    }

    // 7. Tarjeta web enriquecida (bookmark)
    return {
      kind: 'bookmark',
      url,
      host,
      provider,
      accent,
      embedSrc: '',
      thumbnail: cachedThumb,
      favicon,
      title: cachedTitle || decodeURIComponent(u.pathname.split('/').filter(Boolean).pop() || host).replace(/[-_]+/g, ' '),
      author: cachedAuthor || host,
      compactSpotify: false,
    };
  } catch {
    return empty;
  }
}

export interface StudioColumnPane {
  id: string;
  width: number;
  fields: Record<string, any>[];
}

export const STUDIO_COLUMN_MIN_WIDTH_2 = 22;
export const STUDIO_COLUMN_MIN_WIDTH_3 = 20;

export function getEqualColumnWidths(count: number): number[] {
  if (count === 3) return [33, 34, 33];
  if (count <= 1) return [100];
  return [50, 50];
}

export function normalizeColumnWidths(widths: number[]): number[] {
  const count = Math.max(2, Math.min(3, widths.length));
  const minW = count === 3 ? STUDIO_COLUMN_MIN_WIDTH_3 : STUDIO_COLUMN_MIN_WIDTH_2;
  const maxW = 100 - minW * (count - 1);
  const raw = widths.slice(0, count).map((w) => {
    const n = Number(w);
    return Number.isFinite(n) && n > 0 ? n : 100 / count;
  });
  const total = raw.reduce((a, b) => a + b, 0) || 100;
  const scaled = raw.map((w) => Math.max(minW, Math.min(maxW, (w / total) * 100)));
  const rounded = scaled.map((w) => Math.round(w));
  const diff = 100 - rounded.reduce((a, b) => a + b, 0);
  if (diff !== 0) {
    const targetIdx = count === 3 ? 1 : 0;
    rounded[targetIdx] = Math.max(minW, Math.min(maxW, rounded[targetIdx] + diff));
  }
  return rounded;
}

export function snapColumnWidthPair(
  leftWidth: number,
  pairSum: number,
  colCount: number
): [number, number] {
  const minW = colCount === 3 ? STUDIO_COLUMN_MIN_WIDTH_3 : STUDIO_COLUMN_MIN_WIDTH_2;
  const maxLeft = pairSum - minW;
  let clamped = Math.max(minW, Math.min(maxLeft, leftWidth));
  const snapPoints = colCount === 2 ? [25, 33, 50, 67, 75] : [25, 33, 50];
  for (const pt of snapPoints) {
    if (pt >= minW && pt <= maxLeft && Math.abs(clamped - pt) <= 1.6) {
      clamped = pt;
      break;
    }
  }
  const roundedLeft = Math.round(clamped);
  const roundedRight = Math.max(minW, Math.round(pairSum - roundedLeft));
  const finalLeft = Math.max(minW, pairSum - roundedRight);
  return [finalLeft, roundedRight];
}

export function createStudioColumnPane(width = 50, fields: Record<string, any>[] = []): StudioColumnPane {
  return {
    id: `col_${crypto.randomUUID().slice(0, 6)}`,
    width,
    fields,
  };
}

export interface StudioTabPane {
  id: string;
  label: string;
  fields: Record<string, any>[];
}

export function createStudioTabPane(label = 'Fase', fields: Record<string, any>[] = []): StudioTabPane {
  return {
    id: `tpane_${crypto.randomUUID().slice(0, 6)}`,
    label,
    fields,
  };
}

export const STUDIO_CONTAINER_TYPES: ReadonlyArray<StudioFieldType> = ['columns', 'toggle', 'card', 'tabs'];

export function isStudioContainerType(type?: string | null): boolean {
  return type === 'columns' || type === 'toggle' || type === 'card' || type === 'tabs';
}

export interface StudioCardAccentOption {
  id: string;
  label: string;
  color: string;
}

export const STUDIO_CARD_ACCENTS: StudioCardAccentOption[] = [
  { id: 'inherit', label: 'Tema', color: '' },
  { id: 'gold', label: 'Dorado', color: '#C8AA6E' },
  { id: 'cyan', label: 'Cian', color: '#38bdf8' },
  { id: 'emerald', label: 'Esmeralda', color: '#10b981' },
  { id: 'purple', label: 'Amatista', color: '#a855f7' },
  { id: 'rose', label: 'Carmesí', color: '#f43f5e' },
  { id: 'amber', label: 'Ámbar', color: '#f59e0b' },
];

export const STUDIO_CARD_ICONS: Array<{ id: string; label: string }> = [
  { id: 'folder-kanban', label: 'Fases' },
  { id: 'box', label: 'Caja' },
  { id: 'layers', label: 'Capas' },
  { id: 'ruler', label: 'Biometría' },
  { id: 'dna', label: 'Cuerpo' },
  { id: 'brain', label: 'Mente' },
  { id: 'heart', label: 'Corazón' },
  { id: 'heart-pulse', label: 'Vitalidad' },
  { id: 'users', label: 'Social' },
  { id: 'book-open', label: 'Creencias' },
  { id: 'scale', label: 'Equilibrio' },
  { id: 'target', label: 'Metas' },
  { id: 'sparkles', label: 'Habilidades' },
  { id: 'sword', label: 'Arsenal' },
  { id: 'shield', label: 'Defensa' },
  { id: 'zap', label: 'Poder' },
  { id: 'flame', label: 'Fuego' },
  { id: 'palette', label: 'Estética' },
  { id: 'eye', label: 'Visión' },
  { id: 'compass', label: 'Rumbo' },
  { id: 'crown', label: 'Estatus' },
  { id: 'gem', label: 'Reliquia' },
  { id: 'scroll-text', label: 'Crónica' },
  { id: 'trophy', label: 'Hazañas' },
  { id: 'star', label: 'Destacado' },
  { id: 'info', label: 'Info' },
  { id: 'flag', label: 'Facción' },
  { id: 'lock', label: 'Secreto' },
  { id: 'package', label: 'Equipo' },
];

export function flattenStudioFields(fields: Record<string, any>[] | undefined | null): Record<string, any>[] {
  if (!Array.isArray(fields)) return [];
  const out: Record<string, any>[] = [];
  const visit = (list: Record<string, any>[]) => {
    for (const f of list) {
      if (!f) continue;
      if (f.type === 'columns' && Array.isArray(f.columns)) {
        for (const pane of f.columns) {
          if (pane && Array.isArray(pane.fields)) {
            visit(pane.fields);
          }
        }
      } else if (f.type === 'tabs' && Array.isArray(f.tabs)) {
        for (const pane of f.tabs) {
          if (pane && Array.isArray(pane.fields)) {
            visit(pane.fields);
          }
        }
      } else if ((f.type === 'toggle' || f.type === 'card') && Array.isArray(f.fields)) {
        visit(f.fields);
      } else {
        out.push(f);
      }
    }
  };
  visit(fields);
  return out;
}

export function createStudioField(blockId: StudioBlockId | StudioFieldType, accentColor = ''): Record<string, any> {
  const id = `fld_${crypto.randomUUID().slice(0, 8)}`;
  const def =
    STUDIO_BLOCK_CATALOG.find((b) => b.id === blockId) ||
    STUDIO_BLOCK_CATALOG.find((b) => b.type === blockId) ||
    STUDIO_BLOCK_CATALOG[1];
  const color = accentColor || '';

  const base: Record<string, any> = {
    id,
    type: def.type,
    label: '',
    icon: def.icon,
    width: def.defaultWidth,
    placeholder: '',
    color,
    value: '',
  };

  switch (def.type) {
    case 'heading':
      base.level = def.headingLevel || 1;
      base.label = base.level === 1 ? 'Encabezado principal' : base.level === 2 ? 'Subtítulo' : 'Encabezado';
      base.placeholder = 'Título...';
      break;
    case 'text_block':
      base.label = '';
      base.placeholder = 'Escribe un párrafo, introducción o cita libre...';
      break;
    case 'callout':
      base.label = 'Nota destacada';
      base.placeholder = '';
      base.customHeight = 0;
      base.enableCharLinks = false;
      base.links = [];
      break;
    case 'textarea':
      base.label = 'Notas o descripción';
      base.placeholder = '';
      base.customHeight = 0;
      base.enableCharLinks = false;
      base.links = [];
      break;
    case 'input':
      base.label = 'Dato';
      base.placeholder = '';
      base.enableCharLinks = false;
      base.links = [];
      break;
    case 'badge_select':
      base.label = 'Etiquetas';
      base.options = ['Opción 1', 'Opción 2', 'Opción 3'];
      base.optionsText = 'Opción 1, Opción 2, Opción 3';
      base.optionColors = {};
      base.multiSelect = false;
      base.selectedValues = ['Opción 1'];
      base.value = 'Opción 1';
      break;
    case 'dropdown':
      base.label = 'Selector';
      base.placeholder = '— Seleccionar opción —';
      base.options = [
        { id: `opt_${crypto.randomUUID().slice(0, 6)}`, label: 'Opción A', description: 'Descripción breve de esta opción...' },
        { id: `opt_${crypto.randomUUID().slice(0, 6)}`, label: 'Opción B', description: '' },
        { id: `opt_${crypto.randomUUID().slice(0, 6)}`, label: 'Opción C', description: '' },
      ];
      base.optionsText = 'Opción A, Opción B, Opción C';
      base.value = '';
      base.allowCustomNote = true;
      base.customNote = '';
      base.customNotePlaceholder = '';
      break;
    case 'checklist':
      base.label = 'Lista';
      base.items = [{ id: `chk_${crypto.randomUUID().slice(0, 6)}`, text: '', done: false }];
      base.value = '';
      break;
    case 'number':
      base.label = 'Cantidad';
      base.value = '';
      base.placeholder = '';
      base.unit = '';
      base.step = 1;
      break;
    case 'stat':
      base.label = 'Recurso';
      base.current = 10;
      base.max = 20;
      base.unit = 'pts';
      break;
    case 'scale':
      base.label = 'Escala';
      base.mode = 'discrete';
      base.min = 1;
      base.max = 5;
      base.leftLabel = 'Bajo';
      base.rightLabel = 'Alto';
      base.value = 3;
      break;
    case 'rating':
      base.label = 'Puntuación';
      base.max = 5;
      base.value = 3;
      break;
    case 'ranking':
      base.label = 'Ranking / Prioridades';
      base.items = [
        { id: `rnk_${crypto.randomUUID().slice(0, 6)}`, text: 'Primero' },
        { id: `rnk_${crypto.randomUUID().slice(0, 6)}`, text: 'Segundo' },
        { id: `rnk_${crypto.randomUUID().slice(0, 6)}`, text: 'Tercero' },
      ];
      base.value = '1. Primero\n2. Segundo\n3. Tercero';
      break;
    case 'matrix':
      base.label = 'Tabla';
      base.columns = ['Columna 1', 'Columna 2'];
      base.rows = [
        { id: `row_${crypto.randomUUID().slice(0, 6)}`, label: 'Fila 1', cells: ['', ''], placeholders: ['', ''] },
        { id: `row_${crypto.randomUUID().slice(0, 6)}`, label: 'Fila 2', cells: ['', ''], placeholders: ['', ''] },
      ];
      base.value = '';
      break;
    case 'date':
      base.label = 'Fecha';
      base.useCalendar = false;
      base.placeholder = '';
      base.value = '';
      break;
    case 'color_palette':
      base.label = 'Paleta de color';
      base.swatches = [
        { id: `sw_${crypto.randomUUID().slice(0, 6)}`, label: 'Principal', hex: '#C8AA6E' },
        { id: `sw_${crypto.randomUUID().slice(0, 6)}`, label: 'Secundario', hex: '#38bdf8' },
      ];
      base.value = 'Principal (#C8AA6E), Secundario (#38bdf8)';
      break;
    case 'char_link':
      base.label = 'Personajes vinculados';
      base.links = [];
      base.value = '';
      break;
    case 'collection': {
      base.label = 'Colección';
      base.itemNoun = 'entrada';
      base.layoutCols = 1;
      base.cardColor = '';
      base.allowCardColor = true;
      base.templateFields = [
        {
          ...createStudioField('badge_select', color),
          label: 'Categoría / Tipo',
          width: 'half',
          options: ['Activa', 'Pasiva', 'Especial'],
          optionsText: 'Activa, Pasiva, Especial',
          optionColors: { Activa: '#C8AA6E', Pasiva: '#10b981', Especial: '#a855f7' },
          selectedValues: [],
          value: '',
        },
        {
          ...createStudioField('input', color),
          label: 'Subtítulo / Etiqueta',
          width: 'half',
          placeholder: 'Detalle breve o clasificación...',
        },
        {
          ...createStudioField('textarea', color),
          label: 'Descripción y efectos',
          width: 'full',
          placeholder: 'Describe detalles, condiciones o lore...',
        },
      ];
      base.schema = {
        showImage: true,
        showTag: true,
        showSubtitle: true,
        showDescription: true,
        showTimeCost: false,
        showCounter: false,
      };
      base.tagPresets = ['Activa', 'Pasiva', 'Especial'];
      base.itemPlaceholders = {
        title: '',
        tag: '',
        subtitle: '',
        description: '',
        td: '',
        cd: '',
        cost: '',
      };
      base.items = [];
      base.value = '';
      break;
    }
    case 'gallery':
      base.label = 'Galería visual';
      base.columns = 3;
      base.items = [];
      base.value = '';
      break;
    case 'image':
      base.label = 'Imagen o referencia';
      base.imageTransform = '';
      base.imageFit = 'cover';
      base.imageIsGif = false;
      base.aspectRatio = '16/9';
      break;
    case 'link':
      base.label = 'Enlace de referencia';
      base.linkTitle = '';
      base.lockMediaUrl = false;
      base.value = '';
      break;
    case 'audio':
      base.label = 'Tema musical / Audio';
      base.audioTitle = '';
      base.lockMediaUrl = false;
      base.value = '';
      break;
    case 'video':
      base.label = 'Video / Clip';
      base.lockMediaUrl = false;
      base.value = '';
      break;
    case 'columns':
      base.label = '';
      base.width = 'full';
      base.columns = [
        createStudioColumnPane(50, []),
        createStudioColumnPane(50, []),
      ];
      break;
    case 'toggle':
      base.label = 'Sección desplegable';
      base.width = 'full';
      base.collapsed = false;
      base.fields = [];
      break;
    case 'card':
      base.label = 'Tarjeta de grupo';
      base.width = 'full';
      base.cardSubtitle = '';
      base.cardColor = '';
      base.cardIcon = 'box';
      base.cardCustomIconUrl = '';
      base.cardStyle = 'framed';
      base.cardBarSide = 'left';
      base.showHeader = true;
      base.showProgress = false;
      base.fields = [];
      break;
    case 'tabs': {
      const firstPane = createStudioTabPane('Base', []);
      const secondPane = createStudioTabPane('Fase 2', []);
      base.label = '';
      base.width = 'full';
      base.tabsStyle = 'underline';
      base.tabsColor = '';
      base.tabsIcon = 'folder-kanban';
      base.tabsCustomIconUrl = '';
      base.activeTabId = firstPane.id;
      base.tabs = [firstPane, secondPane];
      break;
    }
    case 'divider':
      base.label = '';
      base.placeholder = 'Etiqueta opcional...';
      base.barColor = '';
      base.barThickness = 1;
      base.barStyle = 'solid';
      break;
    case 'accent_bar':
      base.label = '';
      base.width = 'full';
      base.barColor = '';
      base.barThickness = 3;
      base.barOrientation = 'horizontal';
      base.barStyle = 'solid';
      base.customHeight = 0;
      base.placeholder = 'Nota o acento opcional...';
      base.value = '';
      break;
    case 'time_cost':
      base.label = 'Tiempos y recurso';
      base.td = '';
      base.cd = '';
      base.cost = '';
      base.tdPlaceholder = '';
      base.cdPlaceholder = '';
      base.costPlaceholder = '';
      break;
    case 'rarity':
      base.label = 'Rareza';
      base.value = 'raro';
      break;
  }

  return base;
}
