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
  opts: {
    cardColor?: string;
    cardIcon?: string;
    cardStyle?: 'framed' | 'transparent' | 'section';
    cardBarSide?: 'left' | 'top' | 'none';
    width?: string;
    showProgress?: boolean;
  } = {}
): Record<string, any> {
  const c = createStudioField('card', opts.cardColor || '');
  c.label = label;
  c.cardSubtitle = cardSubtitle;
  c.cardColor = opts.cardColor || '';
  c.cardIcon = opts.cardIcon || 'box';
  c.cardStyle = opts.cardStyle || 'framed';
  c.cardBarSide = opts.cardBarSide || 'left';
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
          makeField('input', { label: 'Edad aparente', placeholder: 'Ej. 24 años', width: 'third' }),
          makeField('badge_select', {
            label: 'Complexión / Constitución',
            width: 'full',
            options: ['Delgado', 'Atlético', 'Fibroso', 'Robusto', 'Menudo', 'Corpulento'],
            optionsText: 'Delgado, Atlético, Fibroso, Robusto, Menudo, Corpulento',
            multiSelect: true,
            selectedValues: [],
            value: '',
          }),
          makeField('divider', { barColor: '#38bdf8', barThickness: 1, barStyle: 'gradient' }),
          makeField('color_palette', {
            label: 'Paleta corporal (Ojos · Cabello · Piel)',
            width: 'full',
            swatches: [
              { id: 'sw_eyes', label: 'Ojos', hex: '#3b82f6' },
              { id: 'sw_hair', label: 'Cabello', hex: '#1e293b' },
              { id: 'sw_skin', label: 'Piel', hex: '#d4a373' },
            ],
            value: 'Ojos (#3b82f6), Cabello (#1e293b), Piel (#d4a373)',
          }),
        ],
        { cardColor: '#38bdf8', cardIcon: 'ruler', cardStyle: 'framed', cardBarSide: 'left' }
      ),
      makeColumns([
        makeCard(
          'Presencia y vestimenta',
          'Estilo cotidiano, marcas distintivas y accesorios.',
          [
            makeField('textarea', { label: 'Descripción física y vestimenta', placeholder: 'Estilo de ropa, accesorios y presencia...' }),
            makeField('badge_select', {
              label: 'Marcas y modificaciones',
              options: ['Cicatrices', 'Tatuajes', 'Piercings', 'Prótesis', 'Marcas rituales', 'Ninguna'],
              optionsText: 'Cicatrices, Tatuajes, Piercings, Prótesis, Marcas rituales, Ninguna',
              multiSelect: true,
              selectedValues: [],
              value: '',
            }),
          ],
          { cardColor: '#38bdf8', cardIcon: 'sparkles', cardStyle: 'section', cardBarSide: 'left', showProgress: false }
        ),
      ], [
        makeCard(
          'Fisiología, voz y aura',
          'Expresión vocal, postura y estado corporal general.',
          [
            makeField('input', { label: 'Voz y expresión habitual', placeholder: 'Ej. Grave, pausada, mirada serena...' }),
            makeField('textarea', { label: 'Salud, fisiología y aura', placeholder: 'Condiciones físicas, resistencia o presencia...' }),
          ],
          { cardColor: '#10b981', cardIcon: 'heart-pulse', cardStyle: 'section', cardBarSide: 'left', showProgress: false }
        ),
      ]),
    ],
  },
  {
    id: 'mind',
    label: 'Mente y Psicología',
    icon: 'brain',
    accentColor: '',
    description: 'Temperamento, virtudes y defectos, semáforo de sanidad y ejes continuos de personalidad.',
    buildFields: () => [
      makeCard(
        'Perfil psicológico y arquetipo',
        'Temperamento base, carácter cotidiano, fortalezas internas y aristas oscuras.',
        [
          makeField('badge_select', {
            label: 'Temperamento base',
            width: 'full',
            options: ['Sereno', 'Analítico', 'Impulsivo', 'Empático', 'Cínico', 'Obsesivo', 'Resiliente'],
            optionsText: 'Sereno, Analítico, Impulsivo, Empático, Cínico, Obsesivo, Resiliente',
            multiSelect: true,
            selectedValues: [],
            value: '',
          }),
          makeField('textarea', {
            label: 'Resumen de personalidad y temperamento',
            width: 'full',
            placeholder: 'Marca rasgos rápidos arriba o describe cómo piensa, siente y trata a los demás...',
          }),
          makeColumns([
            makeField('divider', { barColor: '#10b981', barThickness: 2, barStyle: 'solid' }),
            makeField('textarea', { label: 'Virtudes / Rasgos positivos', placeholder: 'Cualidades positivas y fortalezas personales...' }),
          ], [
            makeField('divider', { barColor: '#f43f5e', barThickness: 2, barStyle: 'solid' }),
            makeField('textarea', { label: 'Defectos / Rasgos negativos', placeholder: 'Debilidades de carácter, errores frecuentes o vicios...' }),
          ]),
        ],
        { cardColor: '', cardIcon: 'brain', cardStyle: 'framed', cardBarSide: 'left' }
      ),
      makeCard(
        'Estabilidad emocional, sanidad y vulnerabilidades',
        'Estado mental actual, heridas abiertas, detonantes y ejes continuos de personalidad.',
        [
          makeField('badge_select', {
            label: 'Estado de sanidad',
            width: 'full',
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
          makeField('divider', { barColor: '', barThickness: 1, barStyle: 'gradient' }),
          makeField('scale', {
            label: 'Eje emocional',
            width: 'half',
            mode: 'continuous',
            min: 0,
            max: 100,
            leftLabel: 'Frío / Calculador',
            rightLabel: 'Apasionado / Impulsivo',
            value: 50,
          }),
          makeField('scale', {
            label: 'Eje moral',
            width: 'half',
            mode: 'continuous',
            min: 0,
            max: 100,
            leftLabel: 'Altruista',
            rightLabel: 'Pragmático / Egoísta',
            value: 50,
          }),
        ],
        { cardColor: '', cardIcon: 'shield', cardStyle: 'framed', cardBarSide: 'left' }
      ),
    ],
  },
  {
    id: 'social',
    label: 'Social y Relaciones',
    icon: 'users',
    accentColor: '#10b981',
    description: 'Identidad pública, vínculos directos (@Ficha) y colección modular de relaciones y facciones.',
    buildFields: () => [
      makeCard(
        'Identidad pública y estatus',
        'Posición social, facción principal y la máscara que proyecta ante los demás.',
        [
          makeField('input', { label: 'Afiliación / Facción principal', placeholder: 'Organización, gremio o casa...', width: 'half' }),
          makeField('input', { label: 'Estatus social y reputación', placeholder: 'Cómo es conocido en su entorno...', width: 'half' }),
          makeField('badge_select', {
            label: 'Idiomas y estilo de trato',
            width: 'full',
            options: ['Común', 'Lengua Antigua', 'Diplomático', 'Directo', 'Reservado', 'Carismático'],
            optionsText: 'Común, Lengua Antigua, Diplomático, Directo, Reservado, Carismático',
            multiSelect: true,
            selectedValues: [],
            value: '',
          }),
          makeField('textarea', {
            label: 'Dinámica social y menciones clave',
            width: 'full',
            placeholder: 'Escribe cómo se relaciona con su círculo o vincula fichas con @...',
            enableCharLinks: true,
            links: [],
          }),
        ],
        { cardColor: '#10b981', cardIcon: 'users', cardStyle: 'framed', cardBarSide: 'left' }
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
        cardColor: '#10b981',
        allowCardColor: true,
        templateFields: [
          makeField('image', { label: 'Retrato / Emblema', width: 'third' }),
          makeField('badge_select', {
            label: 'Tipo de vínculo',
            width: 'two-thirds',
            options: ['Aliado', 'Rival', 'Enemigo', 'Familia', 'Mentor', 'Neutral'],
            optionsText: 'Aliado, Rival, Enemigo, Familia, Mentor, Neutral',
            optionColors: {
              Aliado: '#10b981',
              Rival: '#f59e0b',
              Enemigo: '#f43f5e',
              Familia: '#38bdf8',
              Mentor: '#a855f7',
              Neutral: '#94a3b8',
            },
            multiSelect: false,
            selectedValues: [],
            value: '',
          }),
          makeField('input', { label: 'Rol o posición', placeholder: 'Ej. Capitán de guardia, hermana mayor...', width: 'full' }),
          makeField('textarea', {
            label: 'Historia y dinámica del vínculo',
            placeholder: 'Confianza actual, conflictos o recuerdos compartidos...',
            width: 'full',
            enableCharLinks: true,
            links: [],
          }),
        ],
        items: [],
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
            width: 'full',
            options: ['Código de honor', 'Pragmático', 'Altruista', 'Justicia estricta', 'Supervivencia', 'Caótico libre'],
            optionsText: 'Código de honor, Pragmático, Altruista, Justicia estricta, Supervivencia, Caótico libre',
            multiSelect: true,
            selectedValues: [],
            value: '',
          }),
          makeField('textarea', { label: 'Código moral y principios', width: 'half', placeholder: 'Principios que guían sus decisiones...' }),
          makeField('textarea', { label: 'Religión, fe o dogma', width: 'half', placeholder: 'Espiritualidad, deidades o escepticismo...' }),
        ],
        { cardColor: '#f59e0b', cardIcon: 'book-open', cardStyle: 'framed', cardBarSide: 'left' }
      ),
      makeField('accent_bar', {
        label: 'Límite ético',
        barColor: '#f43f5e',
        barOrientation: 'horizontal',
        barThickness: 3,
      }),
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
          makeField('input', { label: 'Objetivo principal / Meta cumbre', width: 'two-thirds', placeholder: 'La meta que organiza su arco actual...' }),
          makeField('badge_select', {
            label: 'Horizonte temporal',
            width: 'third',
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
          makeField('divider', { barColor: '#C8AA6E', barThickness: 1, barStyle: 'gradient' }),
          makeField('checklist', {
            label: 'Hitos y metas secundarias',
            width: 'full',
            items: [
              { id: 'hit_1', text: 'Primer paso clave', done: false },
              { id: 'hit_2', text: 'Objetivo intermedio', done: false },
            ],
            value: '',
          }),
        ],
        { cardColor: '#C8AA6E', cardIcon: 'target', cardStyle: 'framed', cardBarSide: 'left' }
      ),
      makeCard(
        'Jerarquía de valores',
        'Ordena de mayor a menor prioridad lo que realmente guía al personaje.',
        [
          makeField('ranking', {
            label: 'Orden de prioridades',
            width: 'full',
            items: [
              { id: 'val_1', text: 'Deber' },
              { id: 'val_2', text: 'Vínculos' },
              { id: 'val_3', text: 'Supervivencia' },
            ],
            value: '1. Deber\n2. Vínculos\n3. Supervivencia',
          }),
        ],
        { cardColor: '#C8AA6E', cardIcon: 'award', cardStyle: 'section', cardBarSide: 'left', showProgress: false }
      ),
    ],
  },
  {
    id: 'skills',
    label: 'Habilidades y Poderes',
    icon: 'sparkles',
    accentColor: '#a855f7',
    description: 'Colección modular repetible de técnicas con imagen, tipo, tiempos (TD/CD/Coste) y efectos mecánicos.',
    buildFields: () => [
      makeField('collection', {
        label: 'Repertorio de habilidades',
        itemNoun: 'habilidad',
        layoutCols: 2,
        cardColor: '#a855f7',
        allowCardColor: true,
        templateFields: [
          makeField('image', { label: 'Ícono / Captura', width: 'third' }),
          makeField('badge_select', {
            label: 'Tipo de habilidad',
            width: 'two-thirds',
            options: ['Activa', 'Pasiva', 'Definitiva', 'Reacción', 'Transformación'],
            optionsText: 'Activa, Pasiva, Definitiva, Reacción, Transformación',
            optionColors: {
              Activa: '#38bdf8',
              Pasiva: '#10b981',
              Definitiva: '#f43f5e',
              Reacción: '#f59e0b',
              Transformación: '#a855f7',
            },
            multiSelect: false,
            selectedValues: [],
            value: '',
          }),
          makeField('input', { label: 'Elemento / Escuela', placeholder: 'Ej. Pirokinesis, Esgrima astral...', width: 'half' }),
          makeField('input', { label: 'Alcance / Objetivo', placeholder: 'Ej. 15 m · Área circular...', width: 'half' }),
          makeField('time_cost', { label: 'Tiempos y Coste (TD / CD / Coste)', width: 'full' }),
          makeField('textarea', {
            label: 'Efecto y descripción mecánica',
            placeholder: 'Condiciones de activación, daño, escalado y restricciones...',
            width: 'full',
          }),
        ],
        items: [],
      }),
    ],
  },
  {
    id: 'weapons',
    label: 'Arsenal y Artefactos',
    icon: 'sword',
    accentColor: '#f43f5e',
    description: 'Colección modular repetible de armas, reliquias y equipo con imagen, rareza, estado y propiedades.',
    buildFields: () => [
      makeField('collection', {
        label: 'Arsenal y artefactos',
        itemNoun: 'arma',
        layoutCols: 2,
        cardColor: '#f43f5e',
        allowCardColor: true,
        templateFields: [
          makeField('image', { label: 'Ilustración / Silueta', width: 'third' }),
          makeField('badge_select', {
            label: 'Rareza y estado',
            width: 'two-thirds',
            options: ['Común', 'Rara', 'Épica', 'Legendaria', 'Reliquia', 'Equipada'],
            optionsText: 'Común, Rara, Épica, Legendaria, Reliquia, Equipada',
            optionColors: {
              Común: '#94a3b8',
              Rara: '#38bdf8',
              Épica: '#a855f7',
              Legendaria: '#f59e0b',
              Reliquia: '#f43f5e',
              Equipada: '#10b981',
            },
            multiSelect: true,
            selectedValues: [],
            value: '',
          }),
          makeField('input', { label: 'Tipo y material', placeholder: 'Ej. Espada bastarda · Acero lunar...', width: 'half' }),
          makeField('input', { label: 'Daño / Cargas', placeholder: 'Ej. 2d8 cortante · 3 cargas...', width: 'half' }),
          makeField('textarea', {
            label: 'Propiedades e historia del artefacto',
            placeholder: 'Efectos especiales, forja, origen o vínculo con su portador...',
            width: 'full',
            enableCharLinks: true,
            links: [],
          }),
        ],
        items: [],
      }),
    ],
  },
  {
    id: 'power',
    label: 'Power Scaling y Hazañas',
    icon: 'zap',
    accentColor: '#f59e0b',
    description: 'Desplegables con buscador y descripciones, debilidades y registro modular de hazañas.',
    buildFields: () => [
      makeCard(
        'Parámetros de combate y límites',
        'Nivel destructivo, velocidad de reacción, hax clave y vulnerabilidades.',
        [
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
        ],
        { cardColor: '#f59e0b', cardIcon: 'zap', cardStyle: 'framed', cardBarSide: 'left' }
      ),
      makeField('collection', {
        label: 'Registro de hazañas (Feat Log)',
        itemNoun: 'hazaña',
        layoutCols: 1,
        cardColor: '#f59e0b',
        allowCardColor: true,
        templateFields: [
          makeField('badge_select', {
            label: 'Categoría',
            width: 'half',
            options: ['Fuerza', 'Velocidad', 'Resistencia', 'Hax', 'Intelecto'],
            optionsText: 'Fuerza, Velocidad, Resistencia, Hax, Intelecto',
            optionColors: {
              Fuerza: '#f43f5e',
              Velocidad: '#38bdf8',
              Resistencia: '#10b981',
              Hax: '#a855f7',
              Intelecto: '#f59e0b',
            },
            multiSelect: false,
            selectedValues: [],
            value: '',
          }),
          makeField('input', { label: 'Capítulo / Escena de referencia', placeholder: 'Ej. Arco 2 · Cap. 14...', width: 'half' }),
          makeField('image', { label: 'Evidencia / Captura', width: 'third' }),
          makeField('textarea', {
            label: 'Contexto y justificación del nivel',
            placeholder: 'Detalle exacto de la hazaña, condiciones y cálculo...',
            width: 'two-thirds',
          }),
        ],
        items: [],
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
        makeCard(
          'Concepto y estética',
          'Inspiraciones originales y paleta cromática.',
          [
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
          ],
          { cardColor: '#ec4899', cardIcon: 'palette', cardStyle: 'section', cardBarSide: 'left', showProgress: false }
        ),
      ], [
        makeCard(
          'Ambiente y notas de rol',
          'Tema musical, voz y detalles adicionales.',
          [
            makeField('audio', { label: 'Tema musical / Voz de referencia', value: '' }),
            makeField('textarea', {
              label: 'Curiosidades y notas de rol',
              placeholder: 'Dinámicas favoritas, trivias o detalles ocultos...',
              enableCharLinks: true,
              links: [],
            }),
          ],
          { cardColor: '#a855f7', cardIcon: 'music', cardStyle: 'section', cardBarSide: 'left', showProgress: false }
        ),
      ]),
      makeField('divider', { barColor: '#ec4899', barThickness: 1, barStyle: 'gradient' }),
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
