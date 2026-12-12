/**
 * utils/exportEngine.js
 * Motor de exportación e importación de respaldo JSON.
 */

import { stripPrototypePollution } from '@core/security/sanitize.ts';

// ═══════════════════════════════════════════════════════════════════
// Backup JSON — exportar / importar
// ═══════════════════════════════════════════════════════════════════

/**
 * Descarga el personaje activo como archivo .json.
 * @param {object} char  El objeto de personaje activo
 */
export function exportCharacterJSON(char) {
  if (!char) return;

  // Desenvolver el Proxy de Alpine.js si está presente para obtener el objeto JavaScript puro
  const rawChar = (typeof window !== 'undefined' && window.Alpine && window.Alpine.raw)
    ? window.Alpine.raw(char)
    : char;

  const data = JSON.parse(JSON.stringify(rawChar));

  // Garantizar que la sección de Power-Scaling se incluya íntegramente
  if (char.powerScaling) {
    const rawPS = (typeof window !== 'undefined' && window.Alpine && window.Alpine.raw)
      ? window.Alpine.raw(char.powerScaling)
      : char.powerScaling;
    data.powerScaling = JSON.parse(JSON.stringify(rawPS));
  }

  const json = JSON.stringify(data, null, 2);
  const blob = new Blob([json], { type: 'application/json' });
  const url = URL.createObjectURL(blob);

  // Agregar timestamp para trazabilidad
  const safeName = (data.name || char.name || 'personaje').replace(/[^a-z0-9_\-\s]/gi, '_');
  const timestamp = new Date().toISOString().slice(0, 10);
  const filename = `ficha_${safeName}_${timestamp}.json`;

  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  a.click();
  URL.revokeObjectURL(url);
}

/**
 * Descarga una copia de seguridad completa (v3) con todos los personajes, carpetas
 * y opcionalmente ajustes, temas personalizados, fondos, favicon, Tier Lists y emojis.
 * @param {Array<object>} charactersList Lista de personajes
 * @param {object|null} [appBundle] Datos adicionales del programa a respaldar
 */
export function exportAllCharactersJSON(charactersList, appBundle = null) {
  const safeChars = Array.isArray(charactersList) ? charactersList : [];
  const hasBundle = Boolean(appBundle && typeof appBundle === 'object');
  if (safeChars.length === 0 && !hasBundle) return;

  const rawList = safeChars.map(char => {
    const rawChar = (typeof window !== 'undefined' && window.Alpine && window.Alpine.raw)
      ? window.Alpine.raw(char)
      : char;
    const data = JSON.parse(JSON.stringify(rawChar));
    if (char.powerScaling) {
      const rawPS = (typeof window !== 'undefined' && window.Alpine && window.Alpine.raw)
        ? window.Alpine.raw(char.powerScaling)
        : char.powerScaling;
      data.powerScaling = JSON.parse(JSON.stringify(rawPS));
    }
    return data;
  });

  const folders = (typeof window !== 'undefined' && window.Alpine?.store('characters')?.folders) || [];
  const payload = {
    type: 'superficha_roster_backup',
    version: hasBundle ? 3 : 2,
    exportedAt: new Date().toISOString(),
    totalCharacters: rawList.length,
    characters: rawList,
    folders: JSON.parse(JSON.stringify(folders))
  };

  if (hasBundle) {
    if (appBundle.settings && typeof appBundle.settings === 'object') {
      payload.appSettings = JSON.parse(JSON.stringify(appBundle.settings));
    }
    if (Array.isArray(appBundle.customThemeKits) && appBundle.customThemeKits.length > 0) {
      payload.customThemeKits = JSON.parse(JSON.stringify(appBundle.customThemeKits));
    }
    if (appBundle.dashboardBg && typeof appBundle.dashboardBg === 'object') {
      payload.dashboardBg = JSON.parse(JSON.stringify(appBundle.dashboardBg));
    }
    if (appBundle.tierlistBg && typeof appBundle.tierlistBg === 'object') {
      payload.tierlistBg = JSON.parse(JSON.stringify(appBundle.tierlistBg));
    }
    if (appBundle.favicon && typeof appBundle.favicon === 'object') {
      payload.favicon = JSON.parse(JSON.stringify(appBundle.favicon));
    }
    if (appBundle.tierlistState && typeof appBundle.tierlistState === 'object') {
      payload.tierlistState = JSON.parse(JSON.stringify(appBundle.tierlistState));
    }
    if (Array.isArray(appBundle.customEmojis) && appBundle.customEmojis.length > 0) {
      payload.customEmojis = JSON.parse(JSON.stringify(appBundle.customEmojis));
    }
  }

  const json = JSON.stringify(payload, null, 2);
  const blob = new Blob([json], { type: 'application/json' });
  const url = URL.createObjectURL(blob);

  const timestamp = new Date().toISOString().slice(0, 10);
  const filename = `superficha_backup_completo_${timestamp}.json`;

  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  a.click();
  URL.revokeObjectURL(url);
}

/**
 * Descarga una copia de seguridad en JSON de todos los personajes de una carpeta específica.
 * @param {string} folderId ID de la carpeta ('unassigned' o UUID)
 * @param {Array<object>} charactersList Lista de personajes
 * @param {Array<object>} foldersList Lista de carpetas
 */
export function exportFolderCharactersJSON(folderId, charactersList, foldersList = []) {
  if (!Array.isArray(charactersList) || charactersList.length === 0) return;

  const targetFolder = foldersList.find(f => f.id === folderId) || null;
  const folderName = targetFolder ? targetFolder.name : (folderId === 'unassigned' ? 'Sin Carpeta' : 'Carpeta');

  const filteredChars = charactersList.filter(char => {
    if (folderId === 'unassigned') {
      return !char.folderId;
    }
    return char.folderId === folderId;
  });

  if (filteredChars.length === 0) return;

  const rawList = filteredChars.map(char => {
    const rawChar = (typeof window !== 'undefined' && window.Alpine && window.Alpine.raw)
      ? window.Alpine.raw(char)
      : char;
    const data = JSON.parse(JSON.stringify(rawChar));
    if (char.powerScaling) {
      const rawPS = (typeof window !== 'undefined' && window.Alpine && window.Alpine.raw)
        ? window.Alpine.raw(char.powerScaling)
        : char.powerScaling;
      data.powerScaling = JSON.parse(JSON.stringify(rawPS));
    }
    return data;
  });

  const payloadFolders = targetFolder ? [JSON.parse(JSON.stringify(targetFolder))] : [];
  const payload = {
    type: 'superficha_roster_backup',
    subType: 'superficha_folder_backup',
    version: 2,
    exportedAt: new Date().toISOString(),
    folder: targetFolder ? JSON.parse(JSON.stringify(targetFolder)) : { id: 'unassigned', name: 'Sin Carpeta' },
    totalCharacters: rawList.length,
    characters: rawList,
    folders: payloadFolders
  };

  const json = JSON.stringify(payload, null, 2);
  const blob = new Blob([json], { type: 'application/json' });
  const url = URL.createObjectURL(blob);

  const safeName = folderName.replace(/[^a-z0-9_\-\s]/gi, '_').trim().replace(/\s+/g, '_');
  const timestamp = new Date().toISOString().slice(0, 10);
  const filename = `superficha_carpeta_${safeName}_${timestamp}.json`;

  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  a.click();
  URL.revokeObjectURL(url);
}

/**
 * Genera el string JSON de todos los personajes de una carpeta para el portapapeles.
 * @param {string} folderId
 * @param {Array<object>} charactersList
 * @param {Array<object>} foldersList
 * @returns {string|null}
 */
export function buildFolderJSONString(folderId, charactersList, foldersList = []) {
  if (!Array.isArray(charactersList)) return null;

  const targetFolder = foldersList.find(f => f.id === folderId) || null;

  const filteredChars = charactersList.filter(char => {
    if (folderId === 'unassigned') {
      return !char.folderId;
    }
    return char.folderId === folderId;
  });

  const rawList = filteredChars.map(char => {
    const rawChar = (typeof window !== 'undefined' && window.Alpine && window.Alpine.raw)
      ? window.Alpine.raw(char)
      : char;
    const data = JSON.parse(JSON.stringify(rawChar));
    if (char.powerScaling) {
      const rawPS = (typeof window !== 'undefined' && window.Alpine && window.Alpine.raw)
        ? window.Alpine.raw(char.powerScaling)
        : char.powerScaling;
      data.powerScaling = JSON.parse(JSON.stringify(rawPS));
    }
    return data;
  });

  const payloadFolders = targetFolder ? [JSON.parse(JSON.stringify(targetFolder))] : [];
  const payload = {
    type: 'superficha_roster_backup',
    subType: 'superficha_folder_backup',
    version: 2,
    exportedAt: new Date().toISOString(),
    folder: targetFolder ? JSON.parse(JSON.stringify(targetFolder)) : { id: 'unassigned', name: 'Sin Carpeta' },
    totalCharacters: rawList.length,
    characters: rawList,
    folders: payloadFolders
  };

  return JSON.stringify(payload, null, 2);
}

/**
 * Parsea y valida el contenido JSON de una ficha o paquete de respaldo.
 * @param {string|object} content
 * @returns {object}
 */
export function parseAndValidateJSON(content) {
  let parsed;
  if (typeof content === 'string') {
    try {
      parsed = JSON.parse(content);
    } catch (e) {
      throw new Error('El texto no corresponde a un formato JSON válido.');
    }
  } else if (content && typeof content === 'object') {
    parsed = content;
  } else {
    throw new Error('Contenido JSON no válido o vacío.');
  }

  if (!parsed || typeof parsed !== 'object') {
    throw new Error('Formato JSON inválido.');
  }

  parsed = stripPrototypePollution(parsed);

  const sanitizeChar = (data) => {
    if (!data || typeof data !== 'object') return null;
    if (data.character && typeof data.character === 'object') {
      data = data.character;
    }
    if (!data.id && !data.name) return null;
    data.basics = data.basics || {};
    data.body = data.body || {};
    data.mind = data.mind || {};
    data.social = data.social || {};
    data.beliefs = data.beliefs || {};
    data.priorities = data.priorities || {};
    data.skills = Array.isArray(data.skills) ? data.skills : [];
    data.weapons = Array.isArray(data.weapons) ? data.weapons : [];
    data.powerScaling = data.powerScaling || {};
    data.extras = data.extras || {};
    return data;
  };

  // Caso 1: Paquete de Respaldo Completo (v2/v3) o Carpeta
  if (parsed.type === 'superficha_roster_backup' && Array.isArray(parsed.characters)) {
    const validChars = parsed.characters.map(sanitizeChar).filter(Boolean);
    const appBundle = {
      settings: parsed.appSettings && typeof parsed.appSettings === 'object' ? parsed.appSettings : null,
      customThemeKits: Array.isArray(parsed.customThemeKits) ? parsed.customThemeKits : [],
      dashboardBg: parsed.dashboardBg && typeof parsed.dashboardBg === 'object' ? parsed.dashboardBg : null,
      tierlistBg: parsed.tierlistBg && typeof parsed.tierlistBg === 'object' ? parsed.tierlistBg : null,
      favicon: parsed.favicon && typeof parsed.favicon === 'object' ? parsed.favicon : null,
      tierlistState: parsed.tierlistState && typeof parsed.tierlistState === 'object' ? parsed.tierlistState : null,
      customEmojis: Array.isArray(parsed.customEmojis) ? parsed.customEmojis : [],
    };
    const hasAppBundle = Boolean(
      appBundle.settings ||
      appBundle.customThemeKits.length > 0 ||
      appBundle.dashboardBg ||
      appBundle.tierlistBg ||
      appBundle.favicon ||
      appBundle.tierlistState ||
      appBundle.customEmojis.length > 0
    );

    if (validChars.length === 0 && !hasAppBundle) {
      throw new Error('El paquete de respaldo no contiene personajes ni ajustes válidos.');
    }
    const folders = Array.isArray(parsed.folders) && parsed.folders.length > 0
      ? parsed.folders
      : (parsed.folder ? [parsed.folder] : []);
    return {
      isRosterBackup: true,
      version: parsed.version || 2,
      subType: parsed.subType || null,
      folder: parsed.folder || null,
      totalCharacters: validChars.length,
      characters: validChars,
      folders: folders,
      exportedAt: parsed.exportedAt || null,
      appBundle: hasAppBundle ? appBundle : null,
      hasAppBundle,
    };
  }

  // Caso 2: Array plano de personajes JSON
  if (Array.isArray(parsed)) {
    const validChars = parsed.map(sanitizeChar).filter(Boolean);
    if (validChars.length === 0) {
      throw new Error('El archivo no contiene personajes válidos.');
    }
    return {
      isRosterBackup: true,
      totalCharacters: validChars.length,
      characters: validChars,
      folders: []
    };
  }

  // Caso 3: Personaje individual
  const singleChar = sanitizeChar(parsed);
  if (!singleChar) {
    throw new Error('El JSON no contiene información válida de personaje (falta ID o Nombre).');
  }

  return singleChar;
}

/**
 * Lee un archivo JSON o string directo y devuelve el objeto parseado (individual o paquete masivo).
 * Valida que tenga al menos los campos mínimos del schema.
 * @param {File|string} fileOrText
 * @returns {Promise<object>}
 */
export async function importCharacterJSON(fileOrText) {
  if (!fileOrText) {
    throw new Error('No se seleccionó ningún archivo o texto.');
  }

  if (typeof fileOrText === 'string') {
    return parseAndValidateJSON(fileOrText);
  }

  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = (e) => {
      try {
        const result = parseAndValidateJSON(e.target.result);
        resolve(result);
      } catch (error) {
        console.error('Error de parseo JSON:', error);
        reject(error);
      }
    };
    reader.onerror = () => reject(new Error('Error al leer el archivo físico.'));
    reader.readAsText(fileOrText, 'utf-8');
  });
}
