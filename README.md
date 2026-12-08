# ¿Where is my Ficha?

Aplicación web local para crear fichas de personajes de rol, exportarlas y clasificarlas en Tier Lists interactivas. Todo se guarda en tu navegador (IndexedDB); no necesita cuenta ni servidor.

## Qué incluye
- **Fichas** en dos formatos (A simple y B clásica), con habilidades, arsenal, Power-Scaling, galería y pestañas personalizadas.
- **Archivo de fichas** con carpetas, favoritas, búsqueda y vistas en cuadrícula o panorámica.
- **Tier List** con arrastre, imágenes invitadas e importación desde TierMaker.
- **Exportar** a PDF, imagen PNG o JSON, y copias de seguridad completas o por carpeta.
- **Temas y kits** personalizables, tipografías, consola de comandos y favicon propio.

## Requisitos
- [Node.js](https://nodejs.org/) 18 o superior.

## Uso
```bash
npm install      # instala dependencias
npm run dev      # servidor de desarrollo
npm run build    # compilación de producción en /dist
npm run preview  # previsualiza la compilación
```

## Calidad
```bash
npm run typecheck   # TypeScript
npm test            # pruebas (Vitest)
npm run lint        # ESLint
```

## Estructura
```
src/
  app/        estado global de la app (navegación, modales, exportar, recorte)
  core/       utilidades base (base de datos, medios, texto enriquecido, seguridad, UI)
  features/   lógica por módulo (personajes, tier list, ajustes, exportación, consola, Steam)
  ui/         vistas, pestañas, modales y estilos
tests/        pruebas automáticas
public/       recursos estáticos y datos (cabezas de Minecraft, Steam, Power-Scaling)
```

## Hoja de ruta
Consulta [ROADMAP.md](ROADMAP.md).

## En caso de no querer instalarlo
Puedes acceder al sitio parcial de pruebas de esta aplicacion dandole [click aqui](https://where-is-my-ficha.vercel.app/)