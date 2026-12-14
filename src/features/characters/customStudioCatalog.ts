/**
 * @file src/features/characters/customStudioCatalog.ts
 * Catálogo completo estilo Tally para el Estudio de Secciones Personalizadas.
 *
 * Categorías (adaptadas a fichas de personaje / rol, omitiendo bloques ajenos como Pagos, Firma o Teléfono):
 * - fields: Campos y Datos (Respuesta corta, larga, Etiquetas, Desplegable, Checklist, Número, Medidor, Escala lineal, Puntuación, Ranking, Matriz, Fecha)
 * - layout: Estructura y Texto (Texto fijo, Encabezados H1/H2/H3, Separador, Aviso/Etiqueta destacada)
 * - media:  Multimedia y Enlaces (Imagen/GIF, Enlace, Audio/Tema musical, Video/Clip)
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
  | 'text_block'
  | 'heading'
  | 'heading2'
  | 'heading3'
  | 'divider'
  | 'callout'
  | 'image'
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
    label: 'Escala lineal',
    desc: 'Espectro numerado entre dos extremos (ej. Frío ↔ Cálido)',
    icon: 'sliders-horizontal',
    group: 'fields',
    defaultWidth: 'full',
    supportsWidth: true,
    keywords: ['escala', 'lineal', 'linear', 'scale', 'eje', 'espectro', 'rango'],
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

  // ── 2. ESTRUCTURA Y TEXTO (Layout blocks) ─────────────────────────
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
    desc: 'Línea divisoria horizontal limpia con etiqueta opcional',
    icon: 'minus',
    group: 'layout',
    defaultWidth: 'full',
    supportsWidth: false,
    keywords: ['separador', 'divider', 'linea', 'divisor', 'corte', 'hr'],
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

export function parseAudioEmbedInfo(raw: string): { kind: 'spotify' | 'direct' | 'link' | 'none'; src: string } {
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
  kind: 'none' | 'spotify' | 'youtube' | 'soundcloud' | 'vimeo' | 'audio' | 'image' | 'bookmark';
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

    // 4. Vimeo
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
      base.placeholder = 'Escribe una regla, advertencia o frase importante...';
      break;
    case 'textarea':
      base.label = 'Notas o descripción';
      base.placeholder = 'Escribe aquí...';
      break;
    case 'input':
      base.label = 'Dato';
      base.placeholder = 'Valor breve...';
      break;
    case 'badge_select':
      base.label = 'Etiquetas';
      base.options = ['Opción 1', 'Opción 2', 'Opción 3'];
      base.optionsText = 'Opción 1, Opción 2, Opción 3';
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
      base.customNotePlaceholder = 'Nota o valor personalizado...';
      break;
    case 'checklist':
      base.label = 'Lista';
      base.items = [{ id: `chk_${crypto.randomUUID().slice(0, 6)}`, text: '', done: false }];
      base.value = '';
      break;
    case 'number':
      base.label = 'Cantidad';
      base.value = 0;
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
        { id: `row_${crypto.randomUUID().slice(0, 6)}`, label: 'Fila 1', cells: ['', ''] },
        { id: `row_${crypto.randomUUID().slice(0, 6)}`, label: 'Fila 2', cells: ['', ''] },
      ];
      base.value = '';
      break;
    case 'date':
      base.label = 'Fecha';
      base.useCalendar = false;
      base.placeholder = 'Ej: 14 de Octubre · Año 412';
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
    case 'divider':
      base.label = '';
      base.placeholder = 'Etiqueta opcional...';
      break;
    case 'time_cost':
      base.label = 'Tiempos y recurso';
      base.td = '';
      base.cd = '';
      base.cost = '';
      break;
    case 'rarity':
      base.label = 'Rareza';
      base.value = 'raro';
      break;
  }

  return base;
}
