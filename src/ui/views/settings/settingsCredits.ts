/**
 * @file src/ui/views/settings/settingsCredits.ts
 * Sub-pestaña 7: Créditos del proyecto, librerías/servicios externos y formulario de Feedback.
 */

interface ExternalResourceLink {
  name: string;
  role: string;
  url: string;
}

const LIBRARIES_USED: ExternalResourceLink[] = [
  { name: 'Vite', role: 'Empaquetador y entorno de desarrollo', url: 'https://vite.dev' },
  { name: 'TypeScript', role: 'Tipado estático y módulos de interfaz', url: 'https://www.typescriptlang.org' },
  { name: 'Alpine.js', role: 'Reactividad ligera y componentes (@alpinejs/collapse)', url: 'https://alpinejs.dev' },
  { name: 'Tailwind CSS', role: 'Sistema de utilidades y maquetación', url: 'https://tailwindcss.com' },
  { name: 'Dexie.js', role: 'Base de datos local en IndexedDB (guardado offline)', url: 'https://dexie.org' },
  { name: 'Lucide Icons', role: 'Catálogo de iconografía vectorial', url: 'https://lucide.dev' },
  { name: 'Cropper.js', role: 'Recorte, zoom y encuadre de imágenes', url: 'https://fengyuanchen.github.io/cropperjs/' },
  { name: 'SnapDOM', role: 'Captura visual fiel de fichas y Tier Lists a PNG/WebP', url: 'https://github.com/zumerlab/snapdom' },
  { name: 'pdf-lib', role: 'Generación de dossiers y exportaciones en PDF sin pérdida', url: 'https://pdf-lib.js.org' },
  { name: 'fflate', role: 'Compresión y empaquetado de copias .wimsf.zip', url: 'https://github.com/101arrowz/fflate' },
  { name: 'Vitest', role: 'Suite de pruebas automatizadas', url: 'https://vitest.dev' },
];

const EXTERNAL_SERVICES: ExternalResourceLink[] = [
  { name: 'Google Fonts', role: 'Tipografías y fuentes personalizables', url: 'https://fonts.google.com' },
  { name: 'Minecraft-Heads', role: 'Catálogo de objetos y cabezas para favicons', url: 'https://minecraft-heads.com' },
  { name: 'MC-Heads', role: 'Renderizado 2D y 3D de avatares de Minecraft', url: 'https://mc-heads.net' },
  { name: 'Minotar', role: 'Respaldo de cabezas de jugadores de Minecraft', url: 'https://minotar.net' },
  { name: 'Steam / Steam Card Exchange', role: 'Recursos y catálogo de marcos de perfil', url: 'https://www.steamcardexchange.net' },
  { name: 'TierMaker', role: 'Compatibilidad con importación de plantillas', url: 'https://tiermaker.com' },
  { name: 'TierMaker Pro', role: 'Compatibilidad con importación de listas', url: 'https://tiermakerpro.com' },
  { name: 'wsrv.nl', role: 'Proxy seguro y optimización de imágenes externas', url: 'https://wsrv.nl' },
  { name: 'The Color API', role: 'Nombres y análisis cromático de paletas', url: 'https://www.thecolorapi.com' },
  { name: 'Tally', role: 'Formulario oficial de reportes y sugerencias', url: 'https://tally.so' },
  { name: 'GitHub', role: 'Repositorio y alojamiento del proyecto', url: 'https://github.com/Tizinox/Where-s-my-Ficha' },
];

const FEEDBACK_FORM_URL = 'https://tally.so/r/EqXaNl';

function renderResourceGrid(items: ExternalResourceLink[]): string {
  return items
    .map(
      (item) => `
      <a href="${item.url}" target="_blank" rel="noopener noreferrer"
        class="wiki-settings-card flex items-start justify-between gap-2.5 transition-colors hover:border-[var(--wiki-accent)] group no-underline">
        <div class="min-w-0">
          <div class="text-xs font-semibold text-[var(--wiki-text-main)] group-hover:text-[var(--wiki-accent)] transition-colors truncate">${item.name}</div>
          <div class="text-[11px] mt-0.5 leading-snug" style="color: var(--wiki-text-muted);">${item.role}</div>
        </div>
        <i data-lucide="external-link" class="w-3.5 h-3.5 shrink-0 mt-0.5 opacity-55 group-hover:opacity-100 group-hover:text-[var(--wiki-accent)] transition-all"></i>
      </a>`,
    )
    .join('');
}

export function renderSettingsCredits(): string {
  return `<!-- SUB-PESTAÑA 7: CRÉDITOS Y FEEDBACK -->
<div class="space-y-5">

  <div class="wiki-settings-pane-head">
    <h2 class="wiki-settings-pane-title">Créditos y Feedback</h2>
    <p class="wiki-settings-pane-desc">Quién construyó Where's My Ficha, las herramientas que lo hacen posible y cómo ayudarnos a mejorarlo.</p>
  </div>

  <!-- 1. AYÚDANOS A MEJORAR (FEEDBACK Y REPORTES) -->
  <section class="wiki-settings-section space-y-4">
    <div class="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
      <div class="flex items-start gap-2.5 min-w-0">
        <i data-lucide="message-square-text" class="w-4 h-4 shrink-0 mt-0.5" style="color: var(--wiki-accent);"></i>
        <div>
          <div class="text-sm font-semibold text-[var(--wiki-text-main)]">Ayúdanos a mejorar</div>
          <p class="text-xs mt-0.5 m-0" style="color: var(--wiki-text-muted);">
            ¿Encontraste un fallo, algo no se ve bien o tienes una idea para el programa? Envíanos tu reporte o propuesta a través del formulario oficial.
          </p>
        </div>
      </div>

      <a href="${FEEDBACK_FORM_URL}" target="_blank" rel="noopener noreferrer"
        class="wiki-flat-btn is-primary shrink-0 no-underline">
        <i data-lucide="external-link" class="w-3.5 h-3.5"></i>
        <span>Enviar Feedback / Reportar error</span>
      </a>
    </div>

    <!-- Pautas y expectativas claras -->
    <div class="wiki-settings-card space-y-2.5" style="border-color: var(--wiki-border-strong, var(--wiki-border));">
      <div class="flex items-center gap-2 text-xs font-semibold text-[var(--wiki-text-main)]">
        <i data-lucide="info" class="w-3.5 h-3.5 shrink-0" style="color: var(--wiki-accent);"></i>
        <span>Pautas antes de enviar tu reporte o sugerencia</span>
      </div>

      <ul class="space-y-2 text-xs m-0 pl-4 list-disc" style="color: var(--wiki-text-muted);">
        <li>
          <strong class="text-[var(--wiki-text-main)]">Tiempos de respuesta:</strong>
          Where's My Ficha es un proyecto independiente mantenido en tiempo libre. No cuenta con soporte 24/7 ni plazos fijos de respuesta o solución; todos los envíos se leen, pero pueden tardar varios días o semanas en revisarse.
        </li>
        <li>
          <strong class="text-[var(--wiki-text-main)]">Evaluación de propuestas:</strong>
          Agradecemos cada idea, pero enviar una sugerencia no garantiza que vaya a ser aprobada ni implementada. Algunas propuestas pueden quedar descartadas o pospuestas si se salen del alcance técnico, afectan el rendimiento o no encajan con la visión del proyecto.
        </li>
        <li>
          <strong class="text-[var(--wiki-text-main)]">Orden de prioridades:</strong>
          Los errores críticos (pérdida de datos, fallos de guardado, exportación o bloqueo de pantalla) tienen prioridad por encima de ajustes cosméticos o peticiones muy específicas.
        </li>
        <li>
          <strong class="text-[var(--wiki-text-main)]">Haz reportes claros:</strong>
          Indicar en qué sección ocurrió, qué navegador/dispositivo usabas y adjuntar una captura de pantalla ayuda muchísimo a reproducir y resolver el fallo más rápido.
        </li>
        <li>
          <strong class="text-[var(--wiki-text-main)]">Respeto y paciencia:</strong>
          Los envíos duplicados, vacíos o redactados de forma exigente o irrespetuosa podrán ser descartados sin respuesta.
        </li>
      </ul>
    </div>
  </section>

  <!-- 2. CRÉDITOS DEL PROYECTO -->
  <section class="wiki-settings-section space-y-4">
    <div class="flex items-center justify-between gap-2">
      <div class="text-sm font-semibold text-[var(--wiki-text-main)]">Créditos del Proyecto</div>
      <a href="https://github.com/Tizinox/Where-s-my-Ficha" target="_blank" rel="noopener noreferrer"
        class="text-xs font-medium inline-flex items-center gap-1 hover:underline no-underline"
        style="color: var(--wiki-accent);">
        <span>Repositorio en GitHub</span>
        <i data-lucide="external-link" class="w-3 h-3"></i>
      </a>
    </div>

    <div class="grid grid-cols-1 sm:grid-cols-2 gap-3">
      <!-- Creador -->
      <div class="wiki-settings-card flex items-start gap-3">
        <img src="/assets/credits/tizinox.png" alt="Tizinox"
          class="w-10 h-10 object-contain shrink-0 select-none mt-0.5" draggable="false" />
        <div class="min-w-0">
          <div class="text-sm font-semibold text-[var(--wiki-text-main)]">Tizinox</div>
          <div class="text-[11px] font-mono uppercase tracking-wider mt-0.5" style="color: var(--wiki-accent);">Creador del proyecto</div>
          <p class="text-xs mt-1.5 m-0 leading-relaxed" style="color: var(--wiki-text-muted);">
            Dirección general, concepto original, diseño de experiencia, pruebas y visión comunitaria de Where's My Ficha.
          </p>
        </div>
      </div>

      <!-- Co-creador y Programador Principal -->
      <div class="wiki-settings-card flex items-start gap-3">
        <img src="/assets/credits/antigravity.png" alt="Antigravity"
          class="w-10 h-10 object-contain shrink-0 select-none mt-0.5" draggable="false" />
        <div class="min-w-0">
          <div class="text-sm font-semibold text-[var(--wiki-text-main)]">Antigravity</div>
          <div class="text-[11px] font-mono uppercase tracking-wider mt-0.5" style="color: var(--wiki-accent);">Co-creador y programador principal</div>
          <p class="text-xs mt-1.5 m-0 leading-relaxed" style="color: var(--wiki-text-muted);">
            Arquitectura técnica, desarrollo de la interfaz, motores de exportación, temas, almacenamiento local y sistema de Tier List.
          </p>
        </div>
      </div>
    </div>

    <!-- Agradecimientos Especiales -->
    <div class="wiki-settings-card flex items-start gap-3 pt-3 border-t"
      style="border-color: var(--wiki-border);">
      <i data-lucide="heart" class="w-4 h-4 shrink-0 mt-0.5" style="color: var(--wiki-accent);"></i>
      <div class="space-y-1">
        <div class="text-xs font-semibold text-[var(--wiki-text-main)]">Agradecimientos especiales a la comunidad</div>
        <p class="text-xs m-0 leading-relaxed" style="color: var(--wiki-text-muted);">
          Gracias de corazón a todas las personas que utilizan <strong class="text-[var(--wiki-text-main)]">Where's My Ficha</strong> para dar vida a sus personajes, ordenar sus mundos y crear sus Tier Lists. De verdad significa muchísimo que un proyecto hecho con dedicación sea tomado en cuenta por una comunidad tan vasta y que sirva realmente para el propósito con el que fue hecho.
        </p>
      </div>
    </div>
  </section>

  <!-- 3. LIBRERÍAS Y TECNOLOGÍAS -->
  <section class="wiki-settings-section space-y-3">
    <div class="flex items-center gap-2">
      <i data-lucide="code-2" class="w-4 h-4 shrink-0" style="color: var(--wiki-accent);"></i>
      <div>
        <div class="text-sm font-semibold text-[var(--wiki-text-main)]">Librerías y Tecnologías</div>
        <p class="text-xs m-0" style="color: var(--wiki-text-muted);">Proyectos de código abierto utilizados en el desarrollo de la aplicación.</p>
      </div>
    </div>

    <div class="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
      ${renderResourceGrid(LIBRARIES_USED)}
    </div>
  </section>

  <!-- 4. PÁGINAS Y SERVICIOS EXTERNOS -->
  <section class="wiki-settings-section !border-b-0 space-y-3">
    <div class="flex items-center gap-2">
      <i data-lucide="globe" class="w-4 h-4 shrink-0" style="color: var(--wiki-accent);"></i>
      <div>
        <div class="text-sm font-semibold text-[var(--wiki-text-main)]">Páginas y Servicios Utilizados</div>
        <p class="text-xs m-0" style="color: var(--wiki-text-muted);">Recursos, APIs y plataformas que complementan las funciones del programa.</p>
      </div>
    </div>

    <div class="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
      ${renderResourceGrid(EXTERNAL_SERVICES)}
    </div>
  </section>

</div>`;
}
