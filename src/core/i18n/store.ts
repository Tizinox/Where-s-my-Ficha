/**
 * @file src/core/i18n/store.ts
 * Store reactivo Alpine ($store.i18n) para acceder a traducciones y cambiar idioma desde la UI.
 */

import {
  SUPPORTED_LOCALES,
  detectBrowserLocale,
  getActiveLocale,
  getLocaleMeta,
  getLocalePreference,
  setLocalePreference,
  t,
  type LocaleCode,
  type LocalePreference,
} from './index.ts';
import type { TOptions } from 'i18next';

interface AlpineLike {
  store: (name: string, value?: unknown) => unknown;
}

export interface I18nStore {
  preference: LocalePreference;
  locale: LocaleCode;
  browserLocale: LocaleCode;
  supportedLocales: typeof SUPPORTED_LOCALES;
  isSwitching: boolean;
  readonly browserLocaleName: string;
  readonly activeLocaleName: string;
  t: (key: string, options?: TOptions) => string;
  selectLocale: (nextPreference: LocalePreference) => Promise<void>;
}

export function registerI18nStore(Alpine: AlpineLike): void {
  const browserLocale = detectBrowserLocale();

  const store: I18nStore = {
    preference: getLocalePreference(),
    locale: getActiveLocale(),
    browserLocale,
    supportedLocales: SUPPORTED_LOCALES,
    isSwitching: false,

    get browserLocaleName(): string {
      return getLocaleMeta(this.browserLocale).nativeName;
    },

    get activeLocaleName(): string {
      return getLocaleMeta(this.locale).nativeName;
    },

    t(key: string, options?: TOptions): string {
      return t(key, options);
    },

    async selectLocale(nextPreference: LocalePreference): Promise<void> {
      if (this.isSwitching) return;
      const previousLocale = this.locale;
      this.isSwitching = true;

      try {
        const nextLocale = await setLocalePreference(nextPreference, {
          reload: true,
          beforeReload: () => {
            const win = window as unknown as { __wimsfSaveAllPendingNow?: () => void };
            win.__wimsfSaveAllPendingNow?.();
          },
        });
        this.preference = getLocalePreference();
        this.locale = nextLocale;

        // Si el idioma efectivo no cambió (ej. pasar de 'es' a 'auto' en navegador español),
        // no hubo recarga: liberamos el estado.
        if (nextLocale === previousLocale) {
          this.isSwitching = false;
        }
      } catch (err) {
        console.error('[i18n] Error cambiando idioma:', err);
        this.isSwitching = false;
      }
    },
  };

  Alpine.store('i18n', store);
}
