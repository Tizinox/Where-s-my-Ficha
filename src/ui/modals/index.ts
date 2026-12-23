/**
 * @file src/ui/modals/index.ts
 * Compositor central de los modales y diálogos globales del sistema.
 */

import { renderModalCreateSheet } from './modalCreateSheet';
import { renderModalSheetConverter } from './modalSheetConverter';
import { renderModalDashboard } from './modalDashboard';
import { renderModalExport } from './modalExport';
import { renderModalCropper } from './modalCropper';
import { renderModalMultiImagePicker } from './modalMultiImagePicker';
import { renderModalMediaNotices } from './modalMediaNotices';
import { renderModalThemeDesigner } from './modalThemeDesigner';
import { renderModalDevConsole } from './modalDevConsole';
import { renderModalHotkeys } from './modalHotkeys';
import { renderModalFactoryReset } from './modalFactoryReset';
import { renderModalFolders } from './modalFolders';
import { renderModalSteamCosmetics } from './modalSteamCosmetics';
import { renderModalEmojiPicker } from './modalEmojiPicker';
import { renderModalSteamEmojis } from './modalSteamEmojis';
import { renderModalJsonPreview } from './modalJsonPreview';
import { renderModalBackupExport } from './modalBackupExport';
import { renderModalCreateCustomTab } from './modalCreateCustomTab';
import { renderModalReuseCustomTab } from './modalReuseCustomTab';
import { renderModalCustomBlock } from './modalCustomBlock';
import { renderModalTierlistAppearance } from './modalTierlistAppearance';
import { renderModalCustomFonts } from './modalCustomFonts';
import { renderModalTierlistExportJson } from '@ui/views/tierlist/modalTierlistExportJson';
import { renderModalTierlistExportVisual } from '@ui/views/tierlist/modalTierlistExportVisual';

const GLOBAL_MODAL_RENDERERS = [
  renderModalCreateSheet,
  renderModalSheetConverter,
  renderModalDashboard,
  renderModalExport,
  renderModalCropper,
  renderModalMultiImagePicker,
  renderModalMediaNotices,
  renderModalThemeDesigner,
  renderModalDevConsole,
  renderModalHotkeys,
  renderModalFactoryReset,
  renderModalFolders,
  renderModalSteamCosmetics,
  renderModalEmojiPicker,
  renderModalSteamEmojis,
  renderModalJsonPreview,
  renderModalBackupExport,
  renderModalCreateCustomTab,
  renderModalReuseCustomTab,
  renderModalCustomBlock,
  renderModalTierlistAppearance,
  renderModalCustomFonts,
  renderModalTierlistExportJson,
  renderModalTierlistExportVisual,
] as const;

export function renderGlobalModals(): string {
  return GLOBAL_MODAL_RENDERERS.map((renderModal) => renderModal()).join('\n');
}

