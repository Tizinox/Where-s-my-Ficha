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

interface GlobalModalEntry {
  render: () => string;
  lazyCond?: string;
}

const GLOBAL_MODAL_ENTRIES: readonly GlobalModalEntry[] = [
  // Modales livianos / núcleo de arranque (eager para disponibilidad inmediata y contratos de DOM)
  { render: renderModalCreateSheet },
  { render: renderModalSheetConverter },
  { render: renderModalDashboard },
  { render: renderModalCropper },
  { render: renderModalMultiImagePicker },
  { render: renderModalMediaNotices },
  { render: renderModalFactoryReset },
  { render: renderModalFolders },
  { render: renderModalJsonPreview },
  { render: renderModalTierlistAppearance }, // ya tiene <template x-if> interno

  // Modales pesados montados bajo demanda (<template x-if>) para acelerar Alpine.start() y reducir RAM
  { render: renderModalExport, lazyCond: '$store.app.showExportModal' },
  {
    render: renderModalThemeDesigner,
    lazyCond: '$store.settings.showDesignerModal || $store.settings.showExportKitModal || $store.settings.showImportKitModal',
  },
  { render: renderModalDevConsole, lazyCond: '$store.devConsole.showModal' },
  { render: renderModalHotkeys, lazyCond: '$store.app.showHotkeysModal' },
  {
    render: renderModalSteamCosmetics,
    lazyCond: '$store.steamFrames.isOpen || $store.steamAvatars.isOpen || $store.steamAvatars.showConfirmModal',
  },
  { render: renderModalEmojiPicker, lazyCond: '$store.customEmojis.isPickerOpen' },
  { render: renderModalSteamEmojis, lazyCond: '$store.steamEmojis.isOpen' },
  { render: renderModalBackupExport, lazyCond: '$store.characters.backupExportModal?.isOpen' },
  { render: renderModalCreateCustomTab, lazyCond: '$store.characters.customTabModalOpen' },
  { render: renderModalReuseCustomTab, lazyCond: '$store.characters.sectionReuseModalOpen' },
  { render: renderModalCustomBlock, lazyCond: '$store.characters.blockBuilderModalOpen' },
  { render: renderModalCustomFonts, lazyCond: '$store.settings.showCustomFontsModal' },
  { render: renderModalTierlistExportJson, lazyCond: '$store.tierlist.showExportJsonModal' },
  { render: renderModalTierlistExportVisual, lazyCond: '$store.tierlist.showExportVisualModal' },
];

export function renderGlobalModals(): string {
  return GLOBAL_MODAL_ENTRIES.map(({ render, lazyCond }) =>
    lazyCond
      ? `<div x-data class="contents"><template x-if="${lazyCond}"><div class="contents">\n${render()}\n</div></template></div>`
      : render(),
  ).join('\n');
}

