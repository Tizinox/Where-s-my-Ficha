/**
 * store/characters/submodels.js
 * Submodelos del personaje: Habilidades, Armas, Galería, Relaciones, Facciones,
 * Power Scaling, Objetos Secundarios, Ejes de Personalidad, Citas y Selector de Colores.
 */

import { compressImageWithStats, isValidImageFile, isAnimatedImageFile, inferImageMime } from '@core/media/imageCompressor.js';
import { isMediaGifUrl, isMediaWebpUrl } from '@core/db/mediaBlobStore.ts';
import { getDefaultPersonalityAxes } from './schema.js';
import { parseLinkPreview, sanitizeExternalUrl } from './customStudioCatalog.ts';
import { rollWeightedPowerMatrix, POWER_RARITIES, getTierRarity } from '@features/characters/data/powerScalingRandomizer.js';

export function createSubmodelMethods() {
  return {
    // ── Frases y Citas del Personaje ────────────────────────────
    quoteRotationIndex: 0,
    quoteRotationTimer: null,

    startQuoteRotation() {
      if (this.quoteRotationTimer) clearInterval(this.quoteRotationTimer);
      this.quoteRotationTimer = setInterval(() => {
        this.quoteRotationIndex++;
      }, 7000);
    },

    addQuote(quoteText, allowEmpty = false) {
      if (!this.active) return;
      if (this.active.isLocked) {
        window.Alpine?.store('app')?.toast?.('Ficha protegida contra edición.', 'warning');
        return;
      }
      if (!this.active.basics) this.active.basics = {};
      if (!Array.isArray(this.active.basics.quotes)) this.active.basics.quotes = [];

      const trimmed = String(quoteText || '').trim();
      if (!trimmed && !allowEmpty) return;

      this.active.basics.quotes.push(trimmed);
      if (this.active.basics.showQuoteOnCard === undefined) {
        this.active.basics.showQuoteOnCard = true;
      }
      if (this.active.basics.rotateQuotesOnCard === undefined) {
        this.active.basics.rotateQuotesOnCard = true;
      }
      this.scheduleAutoSave();
    },

    updateQuote(index, newText) {
      if (!this.active || !this.active.basics || !Array.isArray(this.active.basics.quotes)) return;
      if (index >= 0 && index < this.active.basics.quotes.length) {
        this.active.basics.quotes[index] = String(newText || '');
        this.scheduleAutoSave();
      }
    },

    removeQuote(index) {
      if (!this.active || !this.active.basics || !Array.isArray(this.active.basics.quotes)) return;
      if (index >= 0 && index < this.active.basics.quotes.length) {
        if (typeof this.pushUndoSnapshot === 'function') {
          this.pushUndoSnapshot('Eliminar cita');
        }
        this.active.basics.quotes.splice(index, 1);
        this.scheduleAutoSave();
        window.Alpine?.store('app')?.toast('Cita eliminada.', 'info', {
          label: 'DESHACER (Ctrl+Z)',
          onClick: () => this.undo(),
          duration: 6000
        });
      }
    },

    getFeaturedQuote(char) {
      if (!char || !char.basics) return '';
      if (char.basics.showQuoteOnCard === false) return '';
      const quotes = Array.isArray(char.basics.quotes) ? char.basics.quotes.filter(q => q && String(q).trim()) : [];
      if (quotes.length === 0) return '';
      if (char.basics.rotateQuotesOnCard !== false && quotes.length > 1) {
        const idx = this.quoteRotationIndex % quotes.length;
        return String(quotes[idx] || '').trim();
      }
      return String(quotes[0] || '').trim();
    },

    getLiveArchiveQuote() {
      const pool = Array.isArray(this.filteredList) && this.filteredList.length > 0
        ? this.filteredList
        : (Array.isArray(this.list) ? this.list : []);
      const candidates = [];
      for (const c of pool) {
        if (!c || !c.basics) continue;
        const quotes = Array.isArray(c.basics.quotes)
          ? c.basics.quotes.map(q => String(q || '').trim()).filter(Boolean)
          : [];
        if (quotes.length === 0) continue;
        candidates.push({
          charId: c.id,
          charName: c.name || c.basics.fullName || 'Sin Nombre',
          quotes,
        });
      }
      if (candidates.length === 0) return null;
      const idx = Math.abs(Number(this.quoteRotationIndex) || 0) % candidates.length;
      const picked = candidates[idx];
      const qIdx = Math.floor((Math.abs(Number(this.quoteRotationIndex) || 0)) / candidates.length) % picked.quotes.length;
      return {
        charId: picked.charId,
        charName: picked.charName,
        quote: picked.quotes[qIdx] || picked.quotes[0],
      };
    },

    // ── Integración con API de Colores (TheColorAPI) ────────
    async fetchColorName(field, hex) {
      if (!this.active || !hex) return;
      const hexClean = String(hex).replace('#', '').trim();
      if (!hexClean) return;
      try {
        const res = await fetch(`https://www.thecolorapi.com/id?hex=${hexClean}`);
        if (!res.ok) return;
        const data = await res.json();
        const colorName = data?.name?.value;
        if (colorName && this.active.body) {
          const currentVal = String(this.active.body[field] || '').trim();
          const lastApi = String(this.active.body[field + 'LastApi'] || '').trim();
          const isCustom = Boolean(this.active.body[field + 'IsCustom']);

          if (!currentVal || !isCustom || currentVal === lastApi) {
            this.active.body[field] = colorName;
            this.active.body[field + 'LastApi'] = colorName;
            this.active.body[field + 'IsCustom'] = false;
            this.scheduleAutoSave();
          }
        }
      } catch (e) {
        console.warn('[characters] Error al consultar TheColorAPI:', e);
      }
    },

    onColorTextInput(field) {
      if (!this.active || !this.active.body) return;
      const val = String(this.active.body[field] || '').trim();
      const lastApi = String(this.active.body[field + 'LastApi'] || '').trim();

      if (!val) {
        this.active.body[field + 'IsCustom'] = false;
        this.active.body[field + 'LastApi'] = '';
      } else if (val !== lastApi) {
        this.active.body[field + 'IsCustom'] = true;
      }

      this.scheduleAutoSave();
    },

    // ── Módulo de Habilidades ──────────────────────────────────
    _ensureSubmodelUnlocked() {
      if (!this.active) return false;
      if (this.active.isLocked) {
        window.Alpine?.store('app')?.toast?.('Ficha protegida contra edición.', 'warning');
        return false;
      }
      return true;
    },

    addSkill(type = 'active') {
      if (!this._ensureSubmodelUnlocked()) return;
      if (!Array.isArray(this.active.skills)) this.active.skills = [];
      const newSkill = {
        id: crypto.randomUUID(),
        type,
        title: '',
        summary: '',
        effect: '',
        td: '',
        cd: '',
        cost: '',
        condicion: '',
        tier: '',
        range: '',
        elementType: '',
        drawback: '',
        tags: [],
        imageDataUrl: '',
        imageIsGif: false,
        imageFit: 'cover',
      };
      this.active.skills.push(newSkill);
      this.scheduleAutoSave();
      return newSkill.id;
    },

    duplicateSkill(skillId) {
      if (!this._ensureSubmodelUnlocked() || !Array.isArray(this.active.skills)) return;
      const index = this.active.skills.findIndex(s => s.id === skillId);
      if (index === -1) return;
      const original = this.active.skills[index];
      const copy = JSON.parse(JSON.stringify(original));
      copy.id = crypto.randomUUID();
      copy.title = original.title ? `${original.title} (Copia)` : 'Habilidad (Copia)';
      this.active.skills.splice(index + 1, 0, copy);
      this.scheduleAutoSave();
      window.Alpine?.store('app')?.toast('Habilidad duplicada.', 'success');
      return copy.id;
    },

    reorderSkills(fromIndex, toIndex) {
      if (!this._ensureSubmodelUnlocked() || !Array.isArray(this.active.skills)) return;
      if (fromIndex === toIndex || fromIndex < 0 || toIndex < 0) return;
      if (fromIndex >= this.active.skills.length || toIndex >= this.active.skills.length) return;
      const [moved] = this.active.skills.splice(fromIndex, 1);
      this.active.skills.splice(toIndex, 0, moved);
      this.scheduleAutoSave();
    },

    reorderSkillsById(fromId, toId) {
      if (!this._ensureSubmodelUnlocked() || !Array.isArray(this.active.skills)) return;
      if (!fromId || !toId || fromId === toId) return;
      const fromIndex = this.active.skills.findIndex(s => s.id === fromId);
      const toIndex = this.active.skills.findIndex(s => s.id === toId);
      if (fromIndex === -1 || toIndex === -1) return;
      this.reorderSkills(fromIndex, toIndex);
    },

    moveSkillById(skillId, delta) {
      if (!this._ensureSubmodelUnlocked() || !Array.isArray(this.active.skills)) return;
      const idx = this.active.skills.findIndex(s => s.id === skillId);
      if (idx === -1) return;
      const targetIdx = idx + delta;
      if (targetIdx < 0 || targetIdx >= this.active.skills.length) return;
      this.reorderSkills(idx, targetIdx);
    },

    reorderTabs(fromIndex, toIndex) {
      window.Alpine?.store('app')?.reorderTabs(fromIndex, toIndex);
    },

    removeSkill(skillId) {
      if (!this._ensureSubmodelUnlocked() || !Array.isArray(this.active.skills)) return;
      if (typeof this.pushUndoSnapshot === 'function') {
        this.pushUndoSnapshot('Eliminar habilidad');
      }
      this.active.skills = this.active.skills.filter(s => s.id !== skillId);
      // Limpiar referencias huérfanas en Arsenal
      if (Array.isArray(this.active.weapons)) {
        this.active.weapons.forEach(w => {
          if (w && w.linkedSkillId === skillId) {
            w.linkedSkillId = '';
          }
        });
      }
      this.scheduleAutoSave();
      window.Alpine?.store('app')?.toast('Habilidad eliminada.', 'info', {
        label: 'DESHACER (Ctrl+Z)',
        onClick: () => this.undo(),
        duration: 6000
      });
    },

    uploadSkillImage(event, skillId) {
      const file = event.target.files?.[0];
      if (!file || !this._ensureSubmodelUnlocked()) {
        if (event?.target) event.target.value = '';
        return;
      }
      if (!isValidImageFile(file)) {
        window.Alpine?.store('app')?.toast('Selecciona una imagen, WebP o GIF válido.', 'warning');
        event.target.value = '';
        return;
      }
      window.Alpine?.store('app')?.openCropper(file, 'skill', skillId);
      event.target.value = '';
    },

    async processCroppedSkill(file, skillId) {
      if (!this.active) return;
      const skill = this.active.skills?.find(s => s.id === skillId);
      if (!skill) return;
      try {
        const { dataUrl, compressedKB } = await compressImageWithStats(file, 1280, 720);
        skill.imageDataUrl = dataUrl;
        skill.imageTransform = '';
        skill.imageIsGif = false;
        if (!skill.imageFit) skill.imageFit = 'cover';
        this.scheduleAutoSave();
        window.Alpine?.store('app')?.toast(`Habilidad actualizada y optimizada a ${compressedKB}KB (WebP)`, 'success');
      } catch (e) {
        window.Alpine?.store('app')?.toast('Error al procesar la imagen de la habilidad.', 'error');
      }
    },

    async processCroppedSkillGif(dataUrl, cssTransform, skillId) {
      if (!this.active) return;
      const skill = this.active.skills?.find(s => s.id === skillId);
      if (!skill) return;
      skill.imageDataUrl = dataUrl;
      skill.imageTransform = cssTransform;
      skill.imageIsGif = true;
      skill.imageFit = 'cover';
      this.scheduleAutoSave();
      window.Alpine?.store('app')?.toast('GIF animado de habilidad configurado con encuadre interactivo.', 'success');
    },

    async flipSkillImage(skillId) {
      const skill = this.active?.skills?.find(s => s.id === skillId);
      if (!skill || !skill.imageDataUrl) return;

      const isGif = skill.imageIsGif || isMediaGifUrl(skill.imageDataUrl);
      if (isGif) {
        skill.imageTransform = this._toggleCssFlipX(skill.imageTransform || '');
        this.scheduleAutoSave();
        window.Alpine?.store('app')?.toast('Efecto espejo aplicado al GIF.', 'success');
        return;
      }

      try {
        const flipped = await this._transformDataUrl(skill.imageDataUrl, (img, canvas, ctx) => {
          canvas.width = img.width;
          canvas.height = img.height;
          ctx.translate(canvas.width, 0);
          ctx.scale(-1, 1);
          ctx.drawImage(img, 0, 0);
        });
        skill.imageDataUrl = flipped;
        skill.imageTransform = '';
        this.scheduleAutoSave();
        window.Alpine?.store('app')?.toast('Efecto espejo aplicado a la habilidad.', 'success');
      } catch (err) {
        window.Alpine?.store('app')?.toast('No se pudo aplicar efecto espejo a la habilidad.', 'error');
      }
    },

    async rotateSkillImage(skillId) {
      const skill = this.active?.skills?.find(s => s.id === skillId);
      if (!skill || !skill.imageDataUrl) return;

      const isGif = skill.imageIsGif || isMediaGifUrl(skill.imageDataUrl);
      if (isGif) {
        skill.imageTransform = this._rotateCssTransform(skill.imageTransform || '', 90);
        this.scheduleAutoSave();
        window.Alpine?.store('app')?.toast('GIF rotado 90° con éxito.', 'success');
        return;
      }

      try {
        const rotated = await this._transformDataUrl(skill.imageDataUrl, (img, canvas, ctx) => {
          canvas.width = img.height;
          canvas.height = img.width;
          ctx.translate(canvas.width / 2, canvas.height / 2);
          ctx.rotate((90 * Math.PI) / 180);
          ctx.drawImage(img, -img.width / 2, -img.height / 2);
        });
        skill.imageDataUrl = rotated;
        skill.imageTransform = '';
        this.scheduleAutoSave();
        window.Alpine?.store('app')?.toast('Habilidad rotada 90° con éxito.', 'success');
      } catch (err) {
        window.Alpine?.store('app')?.toast('No se pudo rotar la habilidad.', 'error');
      }
    },

    async reCropSkillImage(skillId) {
      if (!this._ensureSubmodelUnlocked()) return;
      const skill = this.active?.skills?.find(s => s.id === skillId);
      if (!skill || !skill.imageDataUrl) {
        window.Alpine?.store('app')?.toast('No hay imagen para recortar.', 'info');
        return;
      }
      try {
        const res = await fetch(skill.imageDataUrl);
        const blob = await res.blob();
        const isGifData = isMediaGifUrl(skill.imageDataUrl) || blob.type === 'image/gif';
        const isWebpData = isMediaWebpUrl(skill.imageDataUrl) || blob.type === 'image/webp';
        const ext = isGifData ? 'gif' : (isWebpData ? 'webp' : 'png');
        const mime = isGifData ? 'image/gif' : (isWebpData ? 'image/webp' : (blob.type || 'image/png'));
        const file = new File([blob], `skill_${skillId}_recrop.${ext}`, { type: mime });
        window.Alpine?.store('app')?.openCropper(file, 'skill', skillId);
      } catch (e) {
        window.Alpine?.store('app')?.toast('Error al abrir el recortador.', 'error');
      }
    },

    toggleSkillImageFit(skillId) {
      if (!this._ensureSubmodelUnlocked() || !Array.isArray(this.active.skills)) return;
      const skill = this.active.skills.find(s => s.id === skillId);
      if (!skill) return;
      skill.imageFit = skill.imageFit === 'cover' ? 'contain' : 'cover';
      this.scheduleAutoSave();
      const modeLabel = skill.imageFit === 'cover' ? 'Rellenar (Zoom)' : 'Encajar (Completo)';
      window.Alpine?.store('app')?.toast(`Ajuste de habilidad: ${modeLabel}`, 'info');
    },

    removeSkillImage(skillId) {
      if (!this._ensureSubmodelUnlocked()) return;
      const skill = this.active.skills.find(s => s.id === skillId);
      if (!skill) return;
      if (typeof this.pushUndoSnapshot === 'function') {
        this.pushUndoSnapshot('Quitar imagen de habilidad');
      }
      skill.imageDataUrl = '';
      skill.imageTransform = '';
      skill.imageIsGif = false;
      skill.imageFit = 'contain';
      this.scheduleAutoSave();
      window.Alpine?.store('app')?.toast('Imagen de la habilidad eliminada.', 'info', {
        label: 'DESHACER (Ctrl+Z)',
        onClick: () => this.undo(),
        duration: 6000
      });
    },

    // ── Galería Extras (Sin límite, carga múltiple, GIF y reordenado) ──
    async uploadGalleryFiles(fileList) {
      if (!this._ensureSubmodelUnlocked()) return;
      const files = Array.from(fileList || []).filter(f => isValidImageFile(f));
      if (files.length === 0) {
        window.Alpine?.store('app')?.toast('Selecciona una o más imágenes válidas (PNG, JPG, WebP o GIF).', 'warning');
        return;
      }
      if (!this.active.extras) this.active.extras = {};
      if (!Array.isArray(this.active.extras.gallery)) this.active.extras.gallery = [];

      let addedCount = 0;
      let lastKB = 0;

      for (const rawFile of files) {
        try {
          const inferred = inferImageMime(rawFile);
          const file = (!rawFile.type && inferred) ? new File([rawFile], rawFile.name || 'image', { type: inferred }) : rawFile;
          const isAnimated = await isAnimatedImageFile(file);
          if (isAnimated && file.size <= 8 * 1024 * 1024) {
            const dataUrl = await new Promise((resolve, reject) => {
              const reader = new FileReader();
              reader.onload = () => resolve(String(reader.result || ''));
              reader.onerror = reject;
              reader.readAsDataURL(file);
            });
            const kb = Math.max(1, Math.round(file.size / 1024));
            this.active.extras.gallery.push({
              id: crypto.randomUUID(),
              dataUrl,
              originalKB: kb,
              compressedKB: kb,
              imageFit: 'contain',
              isGif: true,
              caption: '',
            });
            addedCount++;
            lastKB = kb;
          } else {
            const { dataUrl, originalKB, compressedKB } = await compressImageWithStats(file);
            this.active.extras.gallery.push({
              id: crypto.randomUUID(),
              dataUrl,
              originalKB,
              compressedKB,
              imageFit: 'contain',
              isGif: false,
              caption: '',
            });
            addedCount++;
            lastKB = compressedKB;
          }
        } catch {
          // Continuar con el resto si un archivo puntual falla
        }
      }

      if (addedCount > 0) {
        this.scheduleAutoSave();
        const msg = addedCount === 1
          ? `Imagen añadida a la galería (${lastKB} KB).`
          : `${addedCount} imágenes añadidas a la galería.`;
        window.Alpine?.store('app')?.toast(msg, 'success');
      } else {
        window.Alpine?.store('app')?.toast('Error al procesar las imágenes seleccionadas.', 'error');
      }
    },

    async uploadGalleryImage(event) {
      const files = event?.target?.files;
      if (files && files.length > 0) {
        await this.uploadGalleryFiles(files);
      }
      if (event?.target) event.target.value = '';
    },

    async processCroppedGallery(file) {
      if (!this._ensureSubmodelUnlocked()) return;
      if (!this.active.extras) this.active.extras = {};
      if (!Array.isArray(this.active.extras.gallery)) this.active.extras.gallery = [];
      try {
        const { dataUrl, originalKB, compressedKB } = await compressImageWithStats(file);
        this.active.extras.gallery.push({
          id: crypto.randomUUID(),
          dataUrl,
          originalKB,
          compressedKB,
          imageFit: 'contain',
          isGif: false,
          caption: '',
        });
        this.scheduleAutoSave();
        window.Alpine?.store('app')?.toast(`Imagen añadida a la galería (${compressedKB} KB).`, 'success');
      } catch (e) {
        window.Alpine?.store('app')?.toast('Error al procesar la imagen.', 'error');
      }
    },

    moveGalleryImage(imgId, delta) {
      if (!this._ensureSubmodelUnlocked() || !Array.isArray(this.active.extras?.gallery)) return;
      const list = this.active.extras.gallery;
      const idx = list.findIndex(g => g.id === imgId);
      const target = idx + delta;
      if (idx === -1 || target < 0 || target >= list.length) return;
      const [moved] = list.splice(idx, 1);
      list.splice(target, 0, moved);
      this.scheduleAutoSave();
    },

    removeGalleryImage(imgId) {
      if (!this._ensureSubmodelUnlocked() || !Array.isArray(this.active.extras?.gallery)) return;
      if (typeof this.pushUndoSnapshot === 'function') {
        this.pushUndoSnapshot('Eliminar imagen de galería');
      }
      this.active.extras.gallery = this.active.extras.gallery.filter(g => g.id !== imgId);
      this.scheduleAutoSave();
      window.Alpine?.store('app')?.toast('Imagen eliminada de la galería.', 'info', {
        label: 'DESHACER (Ctrl+Z)',
        onClick: () => this.undo(),
        duration: 6000
      });
    },

    toggleGalleryImageFit(imgId) {
      if (!this._ensureSubmodelUnlocked() || !Array.isArray(this.active.extras?.gallery)) return;
      const img = this.active.extras.gallery.find(g => g.id === imgId);
      if (img) {
        img.imageFit = img.imageFit === 'cover' ? 'contain' : 'cover';
        this.scheduleAutoSave();
        const modeLabel = img.imageFit === 'cover' ? 'Rellenar (Zoom)' : 'Encajar (Completo)';
        window.Alpine?.store('app')?.toast(`Ajuste de imagen: ${modeLabel}`, 'info');
      }
    },

    // ── Matriz de Relaciones ────────────────────────────────────
    addRelation(initialBondType = 'Aliado') {
      if (!this.active) return null;
      if (!this.active.social) this.active.social = {};
      if (!Array.isArray(this.active.social.relations)) {
        this.active.social.relations = [];
      }
      const isExplicitEmpty = initialBondType === '' || initialBondType === 'Personalizado';
      const resolvedBond = isExplicitEmpty
        ? ''
        : (typeof initialBondType === 'string' && initialBondType.trim() ? initialBondType.trim() : 'Aliado');
      const newRel = {
        id: crypto.randomUUID(),
        name: '',
        linkedCharId: '',
        bondType: resolvedBond,
        status: '',
        description: '',
      };
      this.active.social.relations.push(newRel);
      this.scheduleAutoSave();
      return newRel.id;
    },

    linkRelationToCharacter(relationId, targetCharId) {
      if (!this.active || !Array.isArray(this.active.social?.relations)) return false;
      const rel = this.active.social.relations.find(r => r.id === relationId);
      const target = (this.list || []).find(c => c && c.id === targetCharId);
      if (!rel || !target) return false;
      rel.linkedCharId = target.id;
      rel.name = (target.basics?.name || target.name || 'Sin nombre').trim();
      this.scheduleAutoSave();
      return true;
    },

    unlinkRelationCharacter(relationId) {
      if (!this.active || !Array.isArray(this.active.social?.relations)) return false;
      const rel = this.active.social.relations.find(r => r.id === relationId);
      if (!rel) return false;
      rel.linkedCharId = '';
      this.scheduleAutoSave();
      return true;
    },

    moveRelation(fromIdx, toIdx) {
      if (!this.active || !Array.isArray(this.active.social?.relations)) return;
      const list = this.active.social.relations;
      if (fromIdx === toIdx || fromIdx < 0 || toIdx < 0 || fromIdx >= list.length || toIdx >= list.length) return;
      if (typeof this.pushUndoSnapshot === 'function') {
        this.pushUndoSnapshot('Reordenar relaciones');
      }
      const [moved] = list.splice(fromIdx, 1);
      list.splice(toIdx, 0, moved);
      this.scheduleAutoSave();
    },

    removeRelation(relationId) {
      if (!this.active || !Array.isArray(this.active.social?.relations)) return;
      if (typeof this.pushUndoSnapshot === 'function') {
        this.pushUndoSnapshot('Eliminar relación');
      }
      this.active.social.relations = this.active.social.relations.filter(r => r.id !== relationId);
      this.scheduleAutoSave();
      window.Alpine?.store('app')?.toast('Relación eliminada.', 'info', {
        label: 'DESHACER (Ctrl+Z)',
        onClick: () => this.undo(),
        duration: 6000
      });
    },

    // ── Matriz de Facciones ────────────────────────────────────
    addFactionRelation() {
      if (!this.active) return;
      if (!this.active.social) this.active.social = {};
      if (!Array.isArray(this.active.social.factions)) {
        this.active.social.factions = [];
      }
      this.active.social.factions.push({
        id: crypto.randomUUID(),
        name: '',
        affinity: 'Neutral',
      });
      this.scheduleAutoSave();
    },

    removeFactionRelation(factionId) {
      if (!this.active || !Array.isArray(this.active.social?.factions)) return;
      if (typeof this.pushUndoSnapshot === 'function') {
        this.pushUndoSnapshot('Eliminar facción');
      }
      this.active.social.factions = this.active.social.factions.filter(f => f.id !== factionId);
      this.scheduleAutoSave();
      window.Alpine?.store('app')?.toast('Facción eliminada.', 'info', {
        label: 'DESHACER (Ctrl+Z)',
        onClick: () => this.undo(),
        duration: 6000
      });
    },

    // ── Armas y Artefactos ─────────────────────────────────────
    addWeapon() {
      if (!this._ensureSubmodelUnlocked()) return;
      if (!Array.isArray(this.active.weapons)) this.active.weapons = [];
      const newWeapon = {
        id: crypto.randomUUID(),
        imageDataUrl: '',
        imageFit: 'contain',
        imageOrientation: 'horizontal',
        name: '',
        rarity: 'Común',
        rarityColor: '',
        equipState: '',
        quantity: null,
        weaponType: '',
        tags: [],
        damage: '',
        range: '',
        cd: '',
        td: '',
        linkedSkillId: '',
        properties: '',
        lore: '',
      };
      this.active.weapons.push(newWeapon);
      this.scheduleAutoSave();
      return newWeapon.id;
    },

    duplicateWeapon(weaponId) {
      if (!this._ensureSubmodelUnlocked() || !Array.isArray(this.active.weapons)) return;
      const index = this.active.weapons.findIndex(w => w.id === weaponId);
      if (index === -1) return;
      const original = this.active.weapons[index];
      const copy = JSON.parse(JSON.stringify(original));
      copy.id = crypto.randomUUID();
      copy.name = original.name ? `${original.name} (Copia)` : 'Arma (Copia)';
      this.active.weapons.splice(index + 1, 0, copy);
      this.scheduleAutoSave();
      window.Alpine?.store('app')?.toast('Arma / Artefacto duplicado.', 'success');
      return copy.id;
    },

    reorderWeapons(fromIndex, toIndex) {
      if (!this._ensureSubmodelUnlocked() || !Array.isArray(this.active.weapons)) return;
      if (fromIndex === toIndex || fromIndex < 0 || toIndex < 0) return;
      if (fromIndex >= this.active.weapons.length || toIndex >= this.active.weapons.length) return;
      const [moved] = this.active.weapons.splice(fromIndex, 1);
      this.active.weapons.splice(toIndex, 0, moved);
      this.scheduleAutoSave();
    },

    reorderWeaponsById(fromId, toId) {
      if (!this._ensureSubmodelUnlocked() || !Array.isArray(this.active.weapons)) return;
      if (!fromId || !toId || fromId === toId) return;
      const fromIndex = this.active.weapons.findIndex(w => w.id === fromId);
      const toIndex = this.active.weapons.findIndex(w => w.id === toId);
      if (fromIndex === -1 || toIndex === -1) return;
      this.reorderWeapons(fromIndex, toIndex);
    },

    moveWeaponById(weaponId, delta) {
      if (!this._ensureSubmodelUnlocked() || !Array.isArray(this.active.weapons)) return;
      const idx = this.active.weapons.findIndex(w => w.id === weaponId);
      if (idx === -1) return;
      const targetIdx = idx + delta;
      if (targetIdx < 0 || targetIdx >= this.active.weapons.length) return;
      this.reorderWeapons(idx, targetIdx);
    },

    removeWeapon(weaponId) {
      if (!this._ensureSubmodelUnlocked() || !Array.isArray(this.active.weapons)) return;
      if (typeof this.pushUndoSnapshot === 'function') {
        this.pushUndoSnapshot('Eliminar arma/artefacto');
      }
      this.active.weapons = this.active.weapons.filter(w => w.id !== weaponId);
      this.scheduleAutoSave();
      window.Alpine?.store('app')?.toast('Arma / Artefacto eliminado.', 'info', {
        label: 'DESHACER (Ctrl+Z)',
        onClick: () => this.undo(),
        duration: 6000
      });
    },

    setWeaponRarityColor(weaponId, colorHex = '') {
      if (!this._ensureSubmodelUnlocked() || !Array.isArray(this.active.weapons)) return false;
      const weapon = this.active.weapons.find(w => w.id === weaponId);
      if (!weapon) return false;
      const normalized = typeof colorHex === 'string' ? colorHex.trim() : '';
      weapon.rarityColor = normalized;
      this.scheduleAutoSave();
      return true;
    },

    uploadWeaponImage(event, weaponId) {
      const file = event.target.files?.[0];
      if (!file || !this._ensureSubmodelUnlocked()) {
        if (event?.target) event.target.value = '';
        return;
      }
      if (!isValidImageFile(file)) {
        window.Alpine?.store('app')?.toast('Selecciona un archivo de imagen, WebP o GIF válido.', 'warning');
        event.target.value = '';
        return;
      }
      window.Alpine?.store('app')?.openCropper(file, 'weapon', weaponId);
      event.target.value = '';
    },

    async processCroppedWeapon(file, weaponId, orientation = null) {
      if (!this.active) return;
      const weapon = this.active.weapons?.find(w => w.id === weaponId);
      if (!weapon) return;
      try {
        const { dataUrl, compressedKB } = await compressImageWithStats(file);
        weapon.imageDataUrl = dataUrl;
        weapon.imageTransform = '';
        weapon.imageIsGif = false;
        if (orientation) weapon.imageOrientation = orientation;
        if (!weapon.imageFit) weapon.imageFit = 'contain';
        this.scheduleAutoSave();
        const orientLabel = (weapon.imageOrientation === 'vertical' || weapon.imageOrientation === 'tall') ? 'vertical' : 'horizontal';
        window.Alpine?.store('app')?.toast(`Arma guardada en formato ${orientLabel} (${compressedKB}KB WebP)`, 'success');
      } catch (e) {
        window.Alpine?.store('app')?.toast('Error al procesar la imagen del arma.', 'error');
      }
    },

    async processCroppedWeaponGif(dataUrl, cssTransform, weaponId, orientation = null) {
      if (!this.active) return;
      const weapon = this.active.weapons?.find(w => w.id === weaponId);
      if (!weapon) return;
      weapon.imageDataUrl = dataUrl;
      weapon.imageTransform = cssTransform;
      weapon.imageIsGif = true;
      if (orientation) weapon.imageOrientation = orientation;
      if (!weapon.imageFit) weapon.imageFit = 'contain';
      this.scheduleAutoSave();
      window.Alpine?.store('app')?.toast('GIF animado de arma configurado con éxito.', 'success');
    },

    async flipWeaponImage(weaponId) {
      const weapon = this.active?.weapons?.find(w => w.id === weaponId);
      if (!weapon || !weapon.imageDataUrl) return;

      const isGif = weapon.imageIsGif || isMediaGifUrl(weapon.imageDataUrl);
      if (isGif) {
        weapon.imageTransform = this._toggleCssFlipX(weapon.imageTransform || '');
        this.scheduleAutoSave();
        window.Alpine?.store('app')?.toast('Efecto espejo aplicado al GIF.', 'success');
        return;
      }

      try {
        const flipped = await this._transformDataUrl(weapon.imageDataUrl, (img, canvas, ctx) => {
          canvas.width = img.width;
          canvas.height = img.height;
          ctx.translate(canvas.width, 0);
          ctx.scale(-1, 1);
          ctx.drawImage(img, 0, 0);
        });
        weapon.imageDataUrl = flipped;
        weapon.imageTransform = '';
        this.scheduleAutoSave();
        window.Alpine?.store('app')?.toast('Efecto espejo aplicado al arma.', 'success');
      } catch (err) {
        window.Alpine?.store('app')?.toast('No se pudo aplicar efecto espejo al arma.', 'error');
      }
    },

    async rotateWeaponImage(weaponId) {
      const weapon = this.active?.weapons?.find(w => w.id === weaponId);
      if (!weapon || !weapon.imageDataUrl) return;

      const nextOrientation = (weapon.imageOrientation === 'vertical' || weapon.imageOrientation === 'tall')
        ? 'horizontal'
        : 'vertical';

      const isGif = weapon.imageIsGif || isMediaGifUrl(weapon.imageDataUrl);
      if (isGif) {
        weapon.imageTransform = this._rotateCssTransform(weapon.imageTransform || '', 90);
        weapon.imageOrientation = nextOrientation;
        this.scheduleAutoSave();
        window.Alpine?.store('app')?.toast(`GIF rotado 90° (Orientación: ${nextOrientation}).`, 'success');
        return;
      }

      try {
        const rotated = await this._transformDataUrl(weapon.imageDataUrl, (img, canvas, ctx) => {
          canvas.width = img.height;
          canvas.height = img.width;
          ctx.translate(canvas.width / 2, canvas.height / 2);
          ctx.rotate((90 * Math.PI) / 180);
          ctx.drawImage(img, -img.width / 2, -img.height / 2);
        });
        weapon.imageDataUrl = rotated;
        weapon.imageTransform = '';
        weapon.imageOrientation = nextOrientation;
        this.scheduleAutoSave();
        window.Alpine?.store('app')?.toast(`Arma rotada 90° (Orientación: ${nextOrientation}).`, 'success');
      } catch (err) {
        window.Alpine?.store('app')?.toast('No se pudo rotar el arma.', 'error');
      }
    },

    toggleWeaponImageOrientation(weaponId) {
      if (!this._ensureSubmodelUnlocked()) return;
      const weapon = this.active?.weapons?.find(w => w.id === weaponId);
      if (!weapon) return;
      const current = weapon.imageOrientation || 'horizontal';
      if (current === 'horizontal') {
        weapon.imageOrientation = 'vertical';
      } else if (current === 'vertical') {
        weapon.imageOrientation = 'tall';
      } else if (current === 'tall') {
        weapon.imageOrientation = 'horizontal';
      } else {
        weapon.imageOrientation = 'horizontal';
      }
      this.scheduleAutoSave();
      const labelMap = { horizontal: 'Horizontal (16:9)', vertical: 'Vertical (3:4)', tall: 'Vertical Alargado (9:16)' };
      window.Alpine?.store('app')?.toast(`Formato de arma: ${labelMap[weapon.imageOrientation] || weapon.imageOrientation}`, 'info');
    },

    async reCropWeaponImage(weaponId) {
      if (!this._ensureSubmodelUnlocked()) return;
      const weapon = this.active?.weapons?.find(w => w.id === weaponId);
      if (!weapon || !weapon.imageDataUrl) {
        window.Alpine?.store('app')?.toast('No hay imagen para recortar.', 'info');
        return;
      }
      try {
        const res = await fetch(weapon.imageDataUrl);
        const blob = await res.blob();
        const isGifData = isMediaGifUrl(weapon.imageDataUrl) || blob.type === 'image/gif';
        const isWebpData = isMediaWebpUrl(weapon.imageDataUrl) || blob.type === 'image/webp';
        const ext = isGifData ? 'gif' : (isWebpData ? 'webp' : 'png');
        const mime = isGifData ? 'image/gif' : (isWebpData ? 'image/webp' : (blob.type || 'image/png'));
        const file = new File([blob], `weapon_${weaponId}_recrop.${ext}`, { type: mime });
        window.Alpine?.store('app')?.openCropper(file, 'weapon', weaponId);
      } catch (e) {
        window.Alpine?.store('app')?.toast('Error al abrir el recortador.', 'error');
      }
    },

    removeWeaponImage(weaponId) {
      if (!this._ensureSubmodelUnlocked()) return;
      const weapon = this.active?.weapons?.find(w => w.id === weaponId);
      if (weapon) {
        if (typeof this.pushUndoSnapshot === 'function') {
          this.pushUndoSnapshot('Quitar imagen de arma');
        }
        weapon.imageDataUrl = '';
        weapon.imageTransform = '';
        weapon.imageIsGif = false;
        this.scheduleAutoSave();
        window.Alpine?.store('app')?.toast('Imagen del arma eliminada.', 'info', {
          label: 'DESHACER (Ctrl+Z)',
          onClick: () => this.undo(),
          duration: 6000
        });
      }
    },

    toggleWeaponImageFit(weaponId) {
      if (!this._ensureSubmodelUnlocked()) return;
      const weapon = this.active?.weapons?.find(w => w.id === weaponId);
      if (weapon) {
        weapon.imageFit = weapon.imageFit === 'cover' ? 'contain' : 'cover';
        this.scheduleAutoSave();
        const modeLabel = weapon.imageFit === 'cover' ? 'Rellenar (Zoom)' : 'Encajar (Completo)';
        window.Alpine?.store('app')?.toast(`Ajuste de imagen: ${modeLabel}`, 'info');
      }
    },

    // ── Power-Scaling ──────────────────────────────────────────
    addFeat() {
      if (!this.active) return;
      if (!Array.isArray(this.active.powerScaling.feats)) {
        this.active.powerScaling.feats = [];
      }
      this.active.powerScaling.feats.unshift({
        id: crypto.randomUUID(),
        title: '',
        targetStat: '',
        tier: '',
        auditState: 'consistent',
        context: '',
        link: '',
      });
      this.scheduleAutoSave();
    },

    removeFeat(id) {
      if (!this.active) return;
      if (typeof this.pushUndoSnapshot === 'function') {
        this.pushUndoSnapshot('Eliminar hazaña');
      }
      this.active.powerScaling.feats = this.active.powerScaling.feats.filter(f => f.id !== id);
      this.scheduleAutoSave();
      window.Alpine?.store('app')?.toast('Hazaña eliminada.', 'info', {
        label: 'DESHACER (Ctrl+Z)',
        onClick: () => this.undo(),
        duration: 6000
      });
    },

    addHaxTag() {
      if (!this.active) return;
      const tag = (this.active.powerScaling.haxInput || '').trim();
      if (!tag) return;
      if (!Array.isArray(this.active.powerScaling.haxList)) {
        this.active.powerScaling.haxList = [];
      }
      if (!this.active.powerScaling.haxList.includes(tag)) {
        this.active.powerScaling.haxList.push(tag);
      }
      this.active.powerScaling.haxInput = '';
      this.scheduleAutoSave();
    },

    removeHaxTag(index) {
      if (!this.active || !Array.isArray(this.active.powerScaling.haxList)) return;
      if (typeof this.pushUndoSnapshot === 'function') {
        this.pushUndoSnapshot('Eliminar hax');
      }
      this.active.powerScaling.haxList.splice(index, 1);
      this.scheduleAutoSave();
      window.Alpine?.store('app')?.toast('Hax eliminado.', 'info', {
        label: 'DESHACER (Ctrl+Z)',
        onClick: () => this.undo(),
        duration: 6000
      });
    },

    addResistanceTag(customTag = null) {
      if (!this.active) return;
      const rawTag = (customTag !== null ? customTag : (this.active.powerScaling.resistancesInput || ''));
      const tag = (rawTag || '').trim();
      if (!tag) return;
      if (!Array.isArray(this.active.powerScaling.resistancesList)) {
        this.active.powerScaling.resistancesList = [];
      }
      if (!this.active.powerScaling.resistancesList.includes(tag)) {
        this.active.powerScaling.resistancesList.push(tag);
      }
      if (customTag === null) {
        this.active.powerScaling.resistancesInput = '';
      }
      this.scheduleAutoSave();
    },

    removeResistanceTag(index) {
      if (!this.active || !Array.isArray(this.active.powerScaling.resistancesList)) return;
      if (typeof this.pushUndoSnapshot === 'function') {
        this.pushUndoSnapshot('Eliminar resistencia');
      }
      this.active.powerScaling.resistancesList.splice(index, 1);
      this.scheduleAutoSave();
      window.Alpine?.store('app')?.toast('Resistencia eliminada.', 'info', {
        label: 'DESHACER (Ctrl+Z)',
        onClick: () => this.undo(),
        duration: 6000
      });
    },

    toggleResistancePreset(tag) {
      if (!this.active) return;
      if (!Array.isArray(this.active.powerScaling.resistancesList)) {
        this.active.powerScaling.resistancesList = [];
      }
      const list = this.active.powerScaling.resistancesList;
      const idx = list.indexOf(tag);
      if (idx >= 0) {
        list.splice(idx, 1);
      } else {
        list.push(tag);
      }
      this.scheduleAutoSave();
    },

    async randomizePowerMatrix() {
      if (!this.active || !this.active.powerScaling) return;
      await window.Alpine?.store('app')?.ensurePowerScalingLoaded?.();
      const ps = this.active.powerScaling;
      const powerOptions = window.Alpine?.store('app')?.powerOptions;
      if (!powerOptions) return;

      const rollResult = rollWeightedPowerMatrix(powerOptions);
      if (!rollResult) return;

      Object.assign(ps, rollResult.attributes);
      this.scheduleAutoSave();

      const rarity = rollResult.rarity;
      const tierLabel = rollResult.tierLabel || rollResult.tierValue;

      if (typeof document !== 'undefined') {
        const cards = document.querySelectorAll('.power-attribute-card');
        const glowClass = rarity.id === 'mythic'
          ? 'matrix-flash-mythic'
          : (rarity.id === 'legendary' ? 'matrix-flash-legendary' : 'matrix-flash-glow');

        cards.forEach(card => {
          card.classList.remove('matrix-flash-glow', 'matrix-flash-legendary', 'matrix-flash-mythic');
          card.style.setProperty('--rarity-flash-color', rarity.glowColor || 'rgba(0, 240, 255, 0.8)');
          void card.offsetWidth;
          card.classList.add(glowClass);
        });
        setTimeout(() => {
          cards.forEach(card => card.classList.remove('matrix-flash-glow', 'matrix-flash-legendary', 'matrix-flash-mythic'));
        }, 1100);
      }

      // Notificación estilizada según la rareza obtenida
      const appStore = window.Alpine?.store('app');
      if (rarity.id === 'mythic') {
        appStore?.toast?.(`¡TIRADA MÍTICA! Nivel Divino: ${tierLabel} (Probabilidad: ~1%)`, 'success');
      } else if (rarity.id === 'legendary') {
        appStore?.toast?.(`¡TIRADA LEGENDARIA! Nivel Hiperversal: ${tierLabel} (~2.5%)`, 'success');
      } else if (rarity.id === 'epic') {
        appStore?.toast?.(`¡Tirada Épica! Nivel Cósmico / Multiversal: ${tierLabel}`, 'info');
      } else if (rarity.id === 'rare') {
        appStore?.toast?.(`Tirada Rara: Nivel Planetario / Estelar: ${tierLabel}`, 'info');
      } else if (rarity.id === 'uncommon') {
        appStore?.toast?.(`Tirada: Nivel Urbano / Geográfico: ${tierLabel}`, 'info');
      } else {
        appStore?.toast?.(`Tirada: Nivel Terrenal / Humano: ${tierLabel}`, 'info');
      }

      return rollResult;
    },

    getPowerScalingRarity(tierValue) {
      const powerOptions = window.Alpine?.store('app')?.powerOptions;
      return getTierRarity(tierValue, powerOptions?.overallTier || []);
    },

    getPowerRaritiesList() {
      return POWER_RARITIES;
    },

    // ── Objetivos Secundarios (Prioridades) ─────────────────────
    addSecondaryGoal(initialStatus = 'in_progress') {
      if (!this.active) return;
      if (!this.active.priorities) {
        this.active.priorities = {
          mainGoal: '',
          secondaryGoals: [],
          greatestFear: '',
          deepMotivation: '',
          currentConflict: '',
          maxLoyalty: '',
          sacrificeLine: '',
        };
      }
      if (!Array.isArray(this.active.priorities.secondaryGoals)) {
        if (typeof this.active.priorities.secondaryGoals === 'string' && this.active.priorities.secondaryGoals.trim()) {
          this.active.priorities.secondaryGoals = [{
            id: 'goal_' + Date.now(),
            text: this.active.priorities.secondaryGoals.trim(),
            status: 'in_progress'
          }];
        } else {
          this.active.priorities.secondaryGoals = [];
        }
      }

      const validStatuses = ['in_progress', 'completed', 'pending', 'abandoned'];
      const normalizedStatus = validStatuses.includes(initialStatus) ? initialStatus : 'in_progress';

      const newGoal = {
        id: 'goal_' + Date.now() + '_' + Math.random().toString(36).substring(2, 7),
        text: '',
        status: normalizedStatus,
      };

      this.active.priorities.secondaryGoals.push(newGoal);
      this._persist(this.active);
      this.scheduleAutoSave();
    },

    cycleSecondaryGoalStatus(goalId) {
      if (!this.active?.priorities?.secondaryGoals) return;
      const goal = this.active.priorities.secondaryGoals.find(g => g.id === goalId);
      if (!goal) return;

      const order = ['in_progress', 'completed', 'pending', 'abandoned'];
      const currentIdx = order.indexOf(goal.status || 'in_progress');
      const nextIdx = (currentIdx + 1) % order.length;
      goal.status = order[nextIdx];

      this._persist(this.active);
      this.scheduleAutoSave();
    },

    reorderSecondaryGoals(fromIdx, toIdx) {
      if (!this.active?.priorities?.secondaryGoals) return;
      const goals = this.active.priorities.secondaryGoals;
      if (fromIdx < 0 || fromIdx >= goals.length || toIdx < 0 || toIdx >= goals.length) return;

      const [item] = goals.splice(fromIdx, 1);
      goals.splice(toIdx, 0, item);

      this._persist(this.active);
      this.scheduleAutoSave();
    },

    removeSecondaryGoal(goalId) {
      if (!this.active?.priorities?.secondaryGoals) return;
      if (typeof this.pushUndoSnapshot === 'function') {
        this.pushUndoSnapshot('Eliminar objetivo secundario');
      }
      this.active.priorities.secondaryGoals = this.active.priorities.secondaryGoals.filter(g => g.id !== goalId);
      this._persist(this.active);
      this.scheduleAutoSave();
      window.Alpine?.store('app')?.toast('Objetivo eliminado.', 'info', {
        label: 'DESHACER (Ctrl+Z)',
        onClick: () => this.undo(),
        duration: 6000
      });
    },

    // ── Ejes de Personalidad (Mente) ───────────────────────────
    addPersonalityAxis(leftLabel = 'Nuevo Polo Izq.', rightLabel = 'Nuevo Polo Der.', defaultValue = 50, category = 'General') {
      if (!this.active) return;
      if (!this.active.mind) this.active.mind = {};
      if (!Array.isArray(this.active.mind.axes)) {
        this.active.mind.axes = [];
      }

      const cleanVal = isNaN(Number(defaultValue)) ? 50 : Math.max(0, Math.min(100, Number(defaultValue)));
      const newAxis = {
        id: crypto.randomUUID(),
        leftLabel: (leftLabel || 'Polo Izquierdo').trim(),
        rightLabel: (rightLabel || 'Polo Derecho').trim(),
        value: cleanVal,
        category: (category || 'General').trim()
      };

      this.active.mind.axes.push(newAxis);
      this._persist(this.active);
      this.scheduleAutoSave();
      window.Alpine?.store('app')?.toast(`Eje «${newAxis.leftLabel} ⟷ ${newAxis.rightLabel}» añadido.`, 'success');
      return newAxis.id;
    },

    removePersonalityAxis(axisId) {
      if (!this.active?.mind?.axes) return;
      if (typeof this.pushUndoSnapshot === 'function') {
        this.pushUndoSnapshot('Eliminar eje de personalidad');
      }
      this.active.mind.axes = this.active.mind.axes.filter(a => a.id !== axisId);
      this._persist(this.active);
      this.scheduleAutoSave();
      window.Alpine?.store('app')?.toast('Eje de personalidad eliminado.', 'info', {
        label: 'DESHACER (Ctrl+Z)',
        onClick: () => this.undo(),
        duration: 6000
      });
    },

    reorderPersonalityAxes(fromIdx, toIdx) {
      if (!this.active?.mind?.axes) return;
      const axes = this.active.mind.axes;
      if (fromIdx < 0 || fromIdx >= axes.length || toIdx < 0 || toIdx >= axes.length) return;

      const [moved] = axes.splice(fromIdx, 1);
      axes.splice(toIdx, 0, moved);

      this._persist(this.active);
      this.scheduleAutoSave();
    },

    resetPersonalityAxes() {
      if (!this.active) return;
      if (!this.active.mind) this.active.mind = {};
      if (typeof this.pushUndoSnapshot === 'function') {
        this.pushUndoSnapshot('Restaurar ejes de personalidad');
      }
      this.active.mind.axes = getDefaultPersonalityAxes();
      this._persist(this.active);
      this.scheduleAutoSave();
      window.Alpine?.store('app')?.toast('Ejes de personalidad restaurados a 15 ejes predeterminados.', 'success', {
        label: 'DESHACER',
        onClick: () => this.undo(),
        duration: 6000
      });
    },

    // ── Multimedia, Voz y Banda Sonora (Extras) ────────────────
    getExtrasLinkPreview(rawUrl, meta = null) {
      return parseLinkPreview(rawUrl || '', meta || null);
    },

    addExtrasMediaTrack(rawTitle = '', rawUrl = '', rawTag = '') {
      if (!this.active) return null;
      if (!this.active.extras) this.active.extras = {};
      if (!Array.isArray(this.active.extras.mediaTracks)) {
        this.active.extras.mediaTracks = [];
      }

      let title = String(rawTitle || '').trim();
      let url = String(rawUrl || '').trim();
      const tag = String(rawTag || '').trim();

      // Si el usuario pegó directamente un enlace en el campo de título, lo movemos a URL
      if (!url && /^https?:\/\//i.test(title)) {
        url = title;
        title = '';
      }
      if (!title && !url) return null;

      if (typeof this.pushUndoSnapshot === 'function') {
        this.pushUndoSnapshot('Añadir tema musical');
      }

      const cleanUrl = url ? (sanitizeExternalUrl(url) || url) : '';
      const track = {
        id: 'trk_' + Date.now() + '_' + Math.random().toString(36).substring(2, 7),
        title,
        url: cleanUrl,
        tag,
        notes: '',
        meta: null,
      };

      this.active.extras.mediaTracks.push(track);
      this._persist?.(this.active);
      this.scheduleAutoSave?.();

      if (cleanUrl) {
        this.enrichExtrasTrackMeta(track);
      }
      return track;
    },

    removeExtrasMediaTrack(trackId) {
      if (!this.active?.extras?.mediaTracks) return;
      if (typeof this.pushUndoSnapshot === 'function') {
        this.pushUndoSnapshot('Eliminar tema musical');
      }
      this.active.extras.mediaTracks = this.active.extras.mediaTracks.filter(t => t.id !== trackId);
      this._persist?.(this.active);
      this.scheduleAutoSave?.();
      window.Alpine?.store('app')?.toast('Tema eliminado.', 'info', {
        label: 'DESHACER',
        onClick: () => this.undo(),
        duration: 5000
      });
    },

    moveExtrasMediaTrack(trackId, direction = 0) {
      const list = this.active?.extras?.mediaTracks;
      if (!Array.isArray(list) || list.length < 2) return;
      const idx = list.findIndex(t => t.id === trackId);
      const targetIdx = idx + direction;
      if (idx < 0 || targetIdx < 0 || targetIdx >= list.length) return;
      const [moved] = list.splice(idx, 1);
      list.splice(targetIdx, 0, moved);
      this._persist?.(this.active);
      this.scheduleAutoSave?.();
    },

    moveVoiceActorUrlToSample() {
      const ex = this.active?.extras;
      if (!ex) return;
      const actorVal = String(ex.voiceActor || '').trim();
      if (!/^https?:\/\//i.test(actorVal)) return;
      ex.voiceUrl = actorVal;
      ex.voiceActor = '';
      this._persist?.(this.active);
      this.scheduleAutoSave?.();
      this.enrichExtrasVoiceMeta();
      window.Alpine?.store('app')?.toast('Enlace movido a Muestra de voz.', 'success');
    },

    async enrichExtrasVoiceMeta() {
      const ex = this.active?.extras;
      if (!ex || typeof fetch === 'undefined') return;
      const url = sanitizeExternalUrl(ex.voiceUrl || '');
      if (!url) {
        ex.voiceMeta = null;
        return;
      }
      if (ex.voiceMeta && ex.voiceMeta.url === url && ex.voiceMeta.title) return;
      if (ex._enrichingVoiceUrl === url) return;
      ex._enrichingVoiceUrl = url;
      try {
        const res = await fetch(`https://noembed.com/embed?url=${encodeURIComponent(url)}`);
        if (!res.ok) return;
        const data = await res.json();
        if (!data || data.error) return;
        if (sanitizeExternalUrl(ex.voiceUrl || '') !== url) return;
        const meta = {
          url,
          title: typeof data.title === 'string' ? data.title.trim() : '',
          author: typeof data.author_name === 'string' ? data.author_name.trim() : '',
          thumbnail: typeof data.thumbnail_url === 'string' ? sanitizeExternalUrl(data.thumbnail_url) : '',
          provider: typeof data.provider_name === 'string' ? data.provider_name.trim() : '',
        };
        if (meta.title || meta.thumbnail || meta.author) {
          ex.voiceMeta = meta;
          this.scheduleAutoSave();
        }
      } catch {
        // Silencioso si está offline o el dominio no soporta oEmbed
      } finally {
        if (ex._enrichingVoiceUrl === url) delete ex._enrichingVoiceUrl;
      }
    },

    async enrichExtrasTrackMeta(track) {
      if (!track || typeof fetch === 'undefined') return;
      const url = sanitizeExternalUrl(track.url || '');
      if (!url) {
        track.meta = null;
        return;
      }
      if (track.meta && track.meta.url === url && track.meta.title) return;
      if (track._enrichingUrl === url) return;
      track._enrichingUrl = url;
      try {
        const res = await fetch(`https://noembed.com/embed?url=${encodeURIComponent(url)}`);
        if (!res.ok) return;
        const data = await res.json();
        if (!data || data.error) return;
        if (sanitizeExternalUrl(track.url || '') !== url) return;
        const meta = {
          url,
          title: typeof data.title === 'string' ? data.title.trim() : '',
          author: typeof data.author_name === 'string' ? data.author_name.trim() : '',
          thumbnail: typeof data.thumbnail_url === 'string' ? sanitizeExternalUrl(data.thumbnail_url) : '',
          provider: typeof data.provider_name === 'string' ? data.provider_name.trim() : '',
        };
        if (meta.title || meta.thumbnail || meta.author) {
          track.meta = meta;
          if (!track.title && meta.title) {
            track.title = meta.title;
          }
          this.scheduleAutoSave();
        }
      } catch {
        // Silencioso si está offline o el dominio no soporta oEmbed
      } finally {
        if (track._enrichingUrl === url) delete track._enrichingUrl;
      }
    }
  };
}
