# ¿Where is my Ficha? — ROADMAP

> Aplicación web local para crear fichas de personajes de rol, exportarlas y clasificarlas en Tier Lists.
> Stack: **Vite + TypeScript + Alpine.js + Tailwind CSS + Dexie (IndexedDB) + Vitest**

Última revisión: diciembre 2026. Este archivo se actualiza cuando se completa o se agrega algo importante.

---

## Hecho

### Fichas y editor
- [x] Dos formatos de ficha: **Ficha A** (simple) y **Ficha B** (clásica por secciones), con conversor entre ambas.
- [x] Pestañas del editor: Básicos, Cuerpo, Mente, Social, Creencias, Prioridades, Habilidades, Arsenal, Power-Scaling, Extras, Steam y pestañas personalizadas.
- [x] Habilidades (5 tipos) y Arsenal (equipado, cantidad), con salto entre habilidad y arma vinculada.
- [x] Editor de texto enriquecido con selector de color (HEX/RGB/HSL) y emojis.
- [x] Recorte de imágenes con zoom, rotación y espejo; soporte de GIF.
- [x] Auto-guardado, deshacer, bloqueo contra edición y favoritas.

### Archivo de fichas
- [x] Carpetas con logo y color, arrastrar y soltar, apilado automático de fichas.
- [x] Vistas en cuadrícula y panorámica, búsqueda y filtros.

### Tier List
- [x] Tableros con filas editables, arrastre, selección múltiple e imágenes invitadas.
- [x] Importación desde TierMaker y TierBuddy.

### Exportar e importar
- [x] Exportar a **PDF** (editorial), **imagen PNG** y **JSON**.
- [x] Copias de seguridad completas o por carpeta, con importación y vista previa.

### Apariencia y sistema
- [x] Temas y kits con vista previa en cada tarjeta; el header se adapta a la paleta.
- [x] Diseñador de temas con selector de color y vista previa en vivo.
- [x] Tipografías configurables, densidad y forma de esquinas.
- [x] Consola de comandos (atajo `Ctrl` + tecla de acento grave) con autocompletado.
- [x] Favicon personalizable (objetos, jugadores o imagen propia con recorte).
- [x] Pruebas automáticas, `typecheck`, `lint` y `build` en verde.
- [x] Carga inicial optimizada con *code splitting* (`index.js` de 2.57 MB → 435 KB; Cropper y exportadores PDF/PNG bajo demanda).

---

## En progreso / Pendiente
- [ ] Sidebar colapsable en móvil (Ficha B).
- [ ] Migrar los selectores de color nativos que quedan en el editor de filas de la Tier List al selector del sistema.
- [ ] Reducir los warnings de `no-unused-vars` (variables `e` y `_` sin uso).

## Ideas
- [ ] Dividir en módulos los archivos más grandes (`tierlist.store.js`, `settings.store.js`, `modalCustomBlock.ts`, `tabSteam.ts`, `tabPower.ts`, `textFormatterEngine.js`).
- [ ] Unificar los estilos solapados entre `wiki-souls.css`, `variables.css` y `layout.css`.

---

## Descartado
- Exportación de texto para Discord (eliminada).
- Modo «Revista» en Temas y Kits (reemplazado por la vista previa en cada tema).
- Modo Lectura/Edición global y exportación con `window.print()` (reemplazados por el PDF y PNG actuales).
