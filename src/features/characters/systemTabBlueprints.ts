/**
 * @file src/features/characters/systemTabBlueprints.ts
 * Planos de referencia (solo lectura / copiables) de las categorías del sistema
 * traducidos a bloques reales del Estudio de Secciones Personalizadas.
 * Permite al usuario inspeccionar cómo están construidas las pestañas nativas
 * y clonar cualquiera como una sección personalizada editable sin alterar las del sistema.
 */

import { createStudioField, createStudioColumnPane } from './customStudioCatalog';

export interface SystemTabBlueprintMeta {
  id: string;
  label: string;
  icon: string;
  accentColor: string;
  description: string;
  buildFields: () => Record<string, any>[];
}

function makeField(type: any, overrides: Record<string, any> = {}): Record<string, any> {
  const f = createStudioField(type, overrides.color || '');
  return { ...f, ...overrides };
}

function makeCard(
  label: string,
  cardSubtitle: string,
  fields: Record<string, any>[],
  opts: { cardColor?: string; width?: string; showProgress?: boolean } = {}
): Record<string, any> {
  const c = createStudioField('card', opts.cardColor || '');
  c.label = label;
  c.cardSubtitle = cardSubtitle;
  c.cardColor = opts.cardColor || '';
  c.width = opts.width || 'full';
  c.showHeader = true;
  c.showProgress = opts.showProgress ?? true;
  c.fields = fields;
  return c;
}

function makeColumns(leftFields: Record<string, any>[], rightFields: Record<string, any>[], widths: [number, number] = [50, 50]): Record<string, any> {
  const cols = createStudioField('columns');
  cols.columns = [
    createStudioColumnPane(widths[0], leftFields),
    createStudioColumnPane(widths[1], rightFields),
  ];
  return cols;
}

export const SYSTEM_TAB_BLUEPRINTS: SystemTabBlueprintMeta[] = [
  {
    id: 'body',
    label: 'Cuerpo y Fisiología',
    icon: 'dna',
    accentColor: '#38bdf8',
    description: 'Biometría, paleta cromática de ojos/cabello/piel, vestimenta y rasgos físicos.',
    buildFields: () => [
      makeCard(
        'Biometría y paleta cromática',
        'Medidas físicas, constitución corporal y sus tonos de ojos, cabello y piel.',
        [
          makeField('input', { label: 'Estatura', placeholder: 'Ej. 1,78 m', width: 'third' }),
          makeField('input', { label: 'Peso', placeholder: 'Ej. 72 kg', width: 'third' }),
          makeField('badge_select', {
            label: 'Complexión / Constitución',
            options: ['Delgado', 'Atlético', 'Fibroso', 'Robusto', 'Menudo', 'Corpulento'],
            optionsText: 'Delgado, Atlético, Fibroso, Robusto, Menudo, Corpulento',
            multiSelect: true,
            selectedValues: [],
            value: '',
          }),
          makeField('color_palette', {
            label: 'Paleta corporal (Ojos · Cabello · Piel)',
            swatches: [
              { id: 'sw_eyes', label: 'Ojos', hex: '#3b82f6' },
              { id: 'sw_hair', label: 'Cabello', hex: '#1e293b' },
              { id: 'sw_skin', label: 'Piel', hex: '#d4a373' },
            ],
            value: 'Ojos (#3b82f6), Cabello (#1e293b), Piel (#d4a373)',
          }),
        ],
        { cardColor: '#38bdf8' }
      ),
      makeColumns([
        makeField('textarea', { label: 'Descripción física y vestimenta', placeholder: 'Estilo de ropa, accesorios y presencia...' }),
        makeField('badge_select', {
          label: 'Marcas y modificaciones',
          options: ['Cicatrices', 'Tatuajes', 'Piercings', 'Prótesis', 'Marcas rituales', 'Ninguna'],
          optionsText: 'Cicatrices, Tatuajes, Piercings, Prótesis, Marcas rituales, Ninguna',
          multiSelect: true,
          selectedValues: [],
          value: '',
        }),
      ], [
        makeField('input', { label: 'Voz y expresión habitual', placeholder: 'Ej. Grave, pausada, mirada serena...' }),
        makeField('textarea', { label: 'Salud, fisiología y aura', placeholder: 'Condiciones físicas, resistencia o presencia...' }),
      ]),
    ],
  },
  {
    id: 'mind',
    label: 'Mente y Psicología',
    icon: 'brain',
    accentColor: '#a855f7',
    description: 'Temperamento, virtudes y defectos, semáforo de sanidad y ejes continuos de personalidad.',
    buildFields: () => [
      makeCard(
        'Perfil psicológico y arquetipo',
        'Temperamento base, carácter cotidiano, fortalezas internas y aristas oscuras.',
        [
          makeField('badge_select', {
            label: 'Temperamento base',
            options: ['Sereno', 'Analítico', 'Impulsivo', 'Empático', 'Cínico', 'Obsesivo', 'Resiliente'],
            optionsText: 'Sereno, Analítico, Impulsivo, Empático, Cínico, Obsesivo, Resiliente',
            multiSelect: true,
            selectedValues: [],
            value: '',
          }),
          makeField('textarea', { label: 'Resumen de personalidad', placeholder: 'Cómo piensa, siente y trata a los demás...' }),
        ],
        { cardColor: '#a855f7' }
      ),
      makeColumns([
        makeField('textarea', { label: 'Virtudes / Rasgos positivos', placeholder: 'Fortalezas personales y cualidades...' }),
      ], [
        makeField('textarea', { label: 'Defectos / Rasgos negativos', placeholder: 'Debilidades de carácter, vicios o errores...' }),
      ]),
      makeCard(
        'Estabilidad emocional y sanidad',
        'Estado mental actual, heridas abiertas y detonantes.',
        [
          makeField('badge_select', {
            label: 'Estado de sanidad',
            options: ['Estable', 'Hiperalerta', 'Bajo estrés', 'Inestable', 'Fragmentado', 'Colapso'],
            optionsText: 'Estable, Hiperalerta, Bajo estrés, Inestable, Fragmentado, Colapso',
            optionColors: {
              Estable: '#10b981',
              Hiperalerta: '#38bdf8',
              'Bajo estrés': '#f59e0b',
              Inestable: '#f97316',
              Fragmentado: '#f43f5e',
              Colapso: '#a855f7',
            },
            multiSelect: false,
            selectedValues: ['Estable'],
            value: 'Estable',
          }),
          makeField('scale', {
            label: 'Eje emocional',
            mode: 'continuous',
            min: 0,
            max: 100,
            leftLabel: 'Frío / Calculador',
            rightLabel: 'Apasionado / Impulsivo',
            value: 50,
          }),
          makeField('scale', {
            label: 'Eje moral',
            mode: 'continuous',
            min: 0,
            max: 100,
            leftLabel: 'Altruista',
            rightLabel: 'Pragmático / Egoísta',
            value: 50,
          }),
        ],
        { cardColor: '#f43f5e' }
      ),
    ],
  },
  {
    id: 'social',
    label: 'Social y Relaciones',
    icon: 'users',
    accentColor: '#10b981',
    description: 'Identidad pública, vínculos con otros personajes (@Ficha) y colección de relaciones y facciones.',
    buildFields: () => [
      makeCard(
        'Identidad pública y estatus',
        'Posición social, facción principal y la máscara que proyecta ante los demás.',
        [
          makeField('input', { label: 'Afiliación / Facción principal', placeholder: 'Organización, gremio o casa...' }),
          makeField('input', { label: 'Estatus social y reputación', placeholder: 'Cómo es conocido en su entorno...' }),
          makeField('badge_select', {
            label: 'Idiomas y estilo de trato',
            options: ['Común', 'Lengua Antigua', 'Diplomático', 'Directo', 'Reservado', 'Carismático'],
            optionsText: 'Común, Lengua Antigua, Diplomático, Directo, Reservado, Carismático',
            multiSelect: true,
            selectedValues: [],
            value: '',
          }),
        ],
        { cardColor: '#10b981' }
      ),
      makeField('char_link', {
        label: 'Vínculos directos con fichas del archivo (@)',
        links: [],
        value: '',
      }),
      makeField('collection', {
        label: 'Relaciones y facciones',
        itemNoun: 'vínculo',
        layoutCols: 2,
        schema: {
          showImage: true,
          showTag: true,
          showSubtitle: true,
          showDescription: true,
          showTimeCost: false,
          showCounter: false,
        },
        tagPresets: ['Aliado', 'Rival', 'Enemigo', 'Familia', 'Mentor', 'Neutral'],
        itemPlaceholders: {
          title: 'Contacto o facción...',
          tag: 'Aliado / Rival',
          subtitle: 'Rol o vínculo exacto...',
          description: 'Historia del vínculo, confianza actual y dinámica...',
          td: '',
          cd: '',
          cost: '',
        },
        items: [
          {
            id: 'rel_tpl_1',
            title: 'Contacto o facción',
            subtitle: 'Rol o vínculo exacto',
            tag: 'Aliado',
            color: '#10b981',
            image: '',
            imageTransform: '',
            imageIsGif: false,
            description: 'Historia del vínculo, confianza actual y dinámica...',
            td: '',
            cd: '',
            cost: '',
            counter: 1,
            collapsed: false,
          },
        ],
      }),
    ],
  },
  {
    id: 'beliefs',
    label: 'Creencias y Filosofía',
    icon: 'book-open',
    accentColor: '#f59e0b',
    description: 'Código moral, espiritualidad, cosmovisión, contradicciones internas y línea roja.',
    buildFields: () => [
      makeCard(
        'Filosofía central, fe y cosmovisión',
        'La brújula ética que sostiene sus decisiones y cómo interpreta el mundo.',
        [
          makeField('badge_select', {
            label: 'Arquetipo moral',
            options: ['Código de honor', 'Pragmático', 'Altruista', 'Justicia estricta', 'Supervivencia', 'Caótico libre'],
            optionsText: 'Código de honor, Pragmático, Altruista, Justicia estricta, Supervivencia, Caótico libre',
            multiSelect: true,
            selectedValues: [],
            value: '',
          }),
          makeField('textarea', { label: 'Código moral y principios', placeholder: 'Principios que guían sus decisiones...' }),
          makeField('textarea', { label: 'Religión, fe o dogma', placeholder: 'Espiritualidad, deidades o escepticismo...' }),
        ],
        { cardColor: '#f59e0b' }
      ),
      makeField('callout', {
        label: 'Línea roja infranqueable',
        value: '',
        placeholder: 'El límite absoluto que jamás cruzaría (o lo que pasaría si lo cruza)...',
      }),
    ],
  },
  {
    id: 'priorities',
    label: 'Prioridades y Metas',
    icon: 'target',
    accentColor: '#C8AA6E',
    description: 'Meta cumbre, lista de hitos marcables, jerarquía de valores y conflictos.',
    buildFields: () => [
      makeCard(
        'Metas, ambición e hitos',
        'El norte principal que persigue, su urgencia y los pasos intermedios.',
        [
          makeField('input', { label: 'Objetivo principal / Meta cumbre', placeholder: 'La meta que organiza su arco actual...' }),
          makeField('badge_select', {
            label: 'Horizonte temporal',
            options: ['Inmediata', 'Corto plazo', 'Largo plazo', 'Meta de vida'],
            optionsText: 'Inmediata, Corto plazo, Largo plazo, Meta de vida',
            optionColors: {
              Inmediata: '#f43f5e',
              'Corto plazo': '#f59e0b',
              'Largo plazo': '#38bdf8',
              'Meta de vida': '#C8AA6E',
            },
            multiSelect: false,
            selectedValues: [],
            value: '',
          }),
          makeField('checklist', {
            label: 'Hitos y metas secundarias',
            items: [
              { id: 'hit_1', text: 'Primer paso clave', done: false },
              { id: 'hit_2', text: 'Objetivo intermedio', done: false },
            ],
            value: '',
          }),
        ],
        { cardColor: '#C8AA6E' }
      ),
      makeField('ranking', {
        label: 'Jerarquía de valores (de mayor a menor)',
        items: [
          { id: 'val_1', text: 'Deber' },
          { id: 'val_2', text: 'Vínculos' },
          { id: 'val_3', text: 'Supervivencia' },
        ],
        value: '1. Deber\n2. Vínculos\n3. Supervivencia',
      }),
    ],
  },
  {
    id: 'skills',
    label: 'Habilidades y Poderes',
    icon: 'sparkles',
    accentColor: '#a855f7',
    description: 'Colección repetible de técnicas con imagen, tipo (Activa/Pasiva/Definitiva), TD/CD/Coste y efectos.',
    buildFields: () => [
      makeField('heading', { level: 2, label: 'Repertorio de habilidades' }),
      makeField('collection', {
        label: 'Habilidades y técnicas',
        itemNoun: 'habilidad',
        layoutCols: 2,
        schema: {
          showImage: true,
          showTag: true,
          showSubtitle: true,
          showDescription: true,
          showTimeCost: true,
          showCounter: false,
        },
        tagPresets: ['Activa', 'Pasiva', 'Definitiva', 'Reacción', 'Transformación'],
        itemPlaceholders: {
          title: 'Nombre de la habilidad...',
          tag: 'Activa / Pasiva',
          subtitle: 'Elemento / Escuela...',
          description: 'Descripción mecánica, alcance, condiciones y efectos...',
          td: 'Instantánea',
          cd: '2 turnos',
          cost: '15 MP',
        },
        items: [
          {
            id: 'sk_tpl_1',
            title: 'Técnica principal',
            subtitle: 'Elemento / Escuela',
            tag: 'Activa',
            color: '#a855f7',
            image: '',
            imageTransform: '',
            imageIsGif: false,
            description: 'Descripción mecánica, alcance, condiciones y efectos...',
            td: 'Instantánea',
            cd: '2 turnos',
            cost: '15 MP',
            counter: 1,
            collapsed: false,
          },
        ],
      }),
    ],
  },
  {
    id: 'weapons',
    label: 'Arsenal y Artefactos',
    icon: 'sword',
    accentColor: '#f43f5e',
    description: 'Colección repetible de armas y equipo con imagen, rareza, estado/cantidad y propiedades.',
    buildFields: () => [
      makeField('heading', { level: 2, label: 'Armamento, reliquias y equipo' }),
      makeField('collection', {
        label: 'Arsenal y artefactos',
        itemNoun: 'arma',
        layoutCols: 2,
        schema: {
          showImage: true,
          showTag: true,
          showSubtitle: true,
          showDescription: true,
          showTimeCost: false,
          showCounter: true,
        },
        tagPresets: ['Equipada', 'Secundaria', 'Inventario', 'Legendaria', 'Reliquia'],
        itemPlaceholders: {
          title: 'Nombre del arma o artefacto...',
          tag: 'Equipada / Reliquia',
          subtitle: 'Tipo · Material · Rareza...',
          description: 'Propiedades especiales, filo, munición o historia del artefacto...',
          td: '',
          cd: '',
          cost: '',
        },
        items: [
          {
            id: 'wp_tpl_1',
            title: 'Arma principal',
            subtitle: 'Tipo · Material · Rareza',
            tag: 'Equipada',
            color: '#f43f5e',
            image: '',
            imageTransform: '',
            imageIsGif: false,
            description: 'Propiedades especiales, filo, munición o historia del artefacto...',
            td: '',
            cd: '',
            cost: '',
            counter: 1,
            collapsed: false,
          },
        ],
      }),
    ],
  },
  {
    id: 'power',
    label: 'Power Scaling y Hazañas',
    icon: 'zap',
    accentColor: '#f59e0b',
    description: 'Desplegables con buscador y descripciones, tabla de resistencias y colección de hazañas.',
    buildFields: () => [
      makeColumns([
        makeField('dropdown', {
          label: 'Potencia de ataque (AP)',
          placeholder: '— Seleccionar nivel —',
          allowCustomNote: true,
          customNote: '',
          customNotePlaceholder: 'Nota o cálculo...',
          options: [
            { id: 'ap1', label: 'Nivel Muro (9-B)', description: 'Capaz de destruir muros o estructuras pequeñas.' },
            { id: 'ap2', label: 'Nivel Edificio (8-C)', description: 'Energía equivalente a demoler un edificio.' },
            { id: 'ap3', label: 'Nivel Ciudad (7-B)', description: 'Impacto destructivo a escala urbana.' },
            { id: 'ap4', label: 'Nivel Continental (6-A)', description: 'Capaz de alterar continentes enteros.' },
          ],
          optionsText: 'Nivel Muro (9-B), Nivel Edificio (8-C), Nivel Ciudad (7-B), Nivel Continental (6-A)',
          value: '',
        }),
        makeField('dropdown', {
          label: 'Velocidad de combate',
          placeholder: '— Seleccionar velocidad —',
          allowCustomNote: true,
          customNote: '',
          customNotePlaceholder: 'Mach, reacción, desplazamiento...',
          options: [
            { id: 'sp1', label: 'Subsónica', description: 'Más rápido que el ojo humano.' },
            { id: 'sp2', label: 'Supersónica', description: 'Supera la barrera del sonido (Mach 1+).' },
            { id: 'sp3', label: 'Hipersónica', description: 'Mach 5 a Mach 100.' },
            { id: 'sp4', label: 'Relativista / Luz', description: 'Fracción significativa o igual a c.' },
          ],
          optionsText: 'Subsónica, Supersónica, Hipersónica, Relativista / Luz',
          value: '',
        }),
      ], [
        makeField('textarea', { label: 'Hax y habilidades especiales', placeholder: 'Manipulación espacial, negación, regeneración...' }),
        makeField('textarea', { label: 'Debilidades y límites', placeholder: 'Vulnerabilidades claras y condiciones de derrota...' }),
      ]),
      makeField('collection', {
        label: 'Registro de hazañas (Feat Log)',
        itemNoun: 'hazaña',
        layoutCols: 1,
        schema: {
          showImage: true,
          showTag: true,
          showSubtitle: true,
          showDescription: true,
          showTimeCost: false,
          showCounter: false,
        },
        tagPresets: ['Fuerza', 'Velocidad', 'Resistencia', 'Hax', 'Intelecto'],
        itemPlaceholders: {
          title: 'Título de la hazaña...',
          tag: 'Fuerza / Hax',
          subtitle: 'Capítulo / Escena de referencia...',
          description: 'Contexto exacto de la hazaña y justificación del nivel...',
          td: '',
          cd: '',
          cost: '',
        },
        items: [
          {
            id: 'ft_tpl_1',
            title: 'Hazaña destacada',
            subtitle: 'Capítulo / Escena de referencia',
            tag: 'Fuerza',
            color: '#f59e0b',
            image: '',
            imageTransform: '',
            imageIsGif: false,
            description: 'Contexto exacto de la hazaña y justificación del nivel...',
            td: '',
            cd: '',
            cost: '',
            counter: 1,
            collapsed: false,
          },
        ],
      }),
    ],
  },
  {
    id: 'extras',
    label: 'Extras y Moodboard',
    icon: 'palette',
    accentColor: '#ec4899',
    description: 'Concepto narrativo, estética, paleta cromática, galería multi-imagen y tema musical.',
    buildFields: () => [
      makeColumns([
        makeField('textarea', { label: 'Concepto e inspiraciones', placeholder: 'Obras, mitos o personajes que inspiraron la idea...' }),
        makeField('color_palette', {
          label: 'Paleta estética / Moodboard',
          swatches: [
            { id: 'mb_1', label: 'Base', hex: '#1e1b4b' },
            { id: 'mb_2', label: 'Acento', hex: '#C8AA6E' },
            { id: 'mb_3', label: 'Contraste', hex: '#ec4899' },
          ],
          value: 'Base (#1e1b4b), Acento (#C8AA6E), Contraste (#ec4899)',
        }),
      ], [
        makeField('audio', { label: 'Tema musical / Voz de referencia', value: '' }),
        makeField('textarea', { label: 'Curiosidades y notas de rol', placeholder: 'Dinámicas favoritas, trivias o detalles ocultos...' }),
      ]),
      makeField('gallery', {
        label: 'Galería de referencias',
        columns: 3,
        items: [],
        value: '',
      }),
    ],
  },
];

export function getSystemTabBlueprint(id: string): SystemTabBlueprintMeta | null {
  return SYSTEM_TAB_BLUEPRINTS.find((b) => b.id === id) || null;
}

export function createSystemBlueprintPreviewTab(id: string): Record<string, any> | null {
  const bp = getSystemTabBlueprint(id);
  if (!bp) return null;
  return {
    id: `sys_preview_${bp.id}`,
    blueprintId: bp.id,
    label: bp.label,
    icon: bp.icon,
    accentColor: bp.accentColor,
    description: bp.description,
    isSystemPreview: true,
    blocks: [
      {
        id: `blk_sys_${bp.id}`,
        title: bp.label,
        icon: bp.icon,
        accentColor: bp.accentColor,
        isCollapsed: false,
        isPageRoot: true,
        fields: bp.buildFields(),
      },
    ],
  };
}
