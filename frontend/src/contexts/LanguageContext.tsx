'use client';

import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
import enMessages from '../../messages/en.json';
import skMessages from '../../messages/sk.json';
import plMessages from '../../messages/pl.json';
import csMessages from '../../messages/cs.json';
import deMessages from '../../messages/de.json';
import huMessages from '../../messages/hu.json';
import { setApiErrorTranslator } from '@/lib/apiErrorTranslation';
import { savePushNotificationTexts } from '@/lib/pushNotificationTexts';
import {
  normalizeOfferCountryCode,
  type OfferCountryCode,
} from '@/shared/countryRegistry';
import {
  isGeoDetectionCacheFresh,
  readGeoDetectionCache,
  readLastManualOfferCountry,
  writeGeoDetectionCache,
  writeLastManualOfferCountry,
} from '@/shared/offerCountryPreference';

export {
  GEO_DETECTION_CACHE_KEY,
  GEO_DETECTION_FAILURE_TTL_MS,
  GEO_DETECTION_SUCCESS_TTL_MS,
  isGeoDetectionCacheFresh,
  readGeoDetectionCache,
  writeGeoDetectionCache,
} from '@/shared/offerCountryPreference';

type SupportedLocale = 'sk' | 'en' | 'pl' | 'cs' | 'de' | 'hu';
type CountryCode = OfferCountryCode | null;
type StoredCountryCode = Exclude<CountryCode, null>;

type LanguageContextValue = {
  locale: SupportedLocale;
  setLocale: (locale: SupportedLocale) => void;
  t: (key: string, fallback?: string) => string;
  country: CountryCode;
  searchCountry: CountryCode;
  setCountry: (country: CountryCode) => void;
};

const LanguageContext = createContext<LanguageContextValue | undefined>(undefined);

export function isSupportedCountryCode(value: unknown): value is StoredCountryCode {
  return Boolean(normalizeOfferCountryCode(value));
}

export function localeFromCountry(country: CountryCode): SupportedLocale | null {
  if (country === 'PL') return 'pl';
  if (country === 'SK') return 'sk';
  if (country === 'CZ') return 'cs';
  if (country === 'DE' || country === 'AT') return 'de';
  if (country === 'HU') return 'hu';
  return null;
}

/**
 * Jazyk prehliadača zúžený na jazyky aplikácie (pl, sk, cs, de, hu, en). Jazyk mimo nich, prázdny jazyk aj chyba pri
 * čítaní jazyka prehliadača dajú angličtinu: zvyšok sveta dostane angličtinu (R2, nález 332).
 */
export function localeFromBrowser(): SupportedLocale {
  try {
    const navLang = (navigator.languages && navigator.languages[0]) || navigator.language || '';
    const value = navLang.toLowerCase();
    if (value.startsWith('pl')) return 'pl';
    if (value.startsWith('sk')) return 'sk';
    if (value.startsWith('cs') || value.startsWith('cz')) return 'cs';
    if (value.startsWith('de')) return 'de';
    if (value.startsWith('hu')) return 'hu';
    if (value.startsWith('en')) return 'en';
  } catch {}
  return 'en';
}

function getByPath(messages: Record<string, unknown>, key: string): unknown {
  let current: unknown = messages;
  for (const segment of key.split('.')) {
    if (!current || typeof current !== 'object') return undefined;
    current = (current as Record<string, unknown>)[segment];
  }
  return current;
}

export function LanguageProvider({ children }: { children: React.ReactNode }) {
  const [locale, setLocaleState] = useState<SupportedLocale>('sk');
  const [country, setCountryState] = useState<CountryCode>(null);
  const [searchCountry, setSearchCountryState] = useState<CountryCode>(null);
  const manualCountryRef = useRef<OfferCountryCode | ''>('');
  const explicitLocaleRef = useRef(false);

  /**
   * Atribút `lang` na `<html>` sleduje jazyk aplikácie (používajú ho čítačky obrazovky, ponuka prekladu v prehliadači aj
   * kontrola pravopisu). Úvodné HTML zo servera má pevné `lang="sk"`, lebo server jazyk nepozná; po načítaní sa vyrovná
   * s jazykom aplikácie (nález 335).
   */
  useEffect(() => {
    document.documentElement.lang = locale;
  }, [locale]);

  useEffect(() => {
    let hasSavedLocale = false;
    try {
      const saved = window.localStorage.getItem('appLocale');
      if (saved === 'en' || saved === 'sk' || saved === 'pl' || saved === 'cs' || saved === 'de' || saved === 'hu') {
        setLocaleState(saved as SupportedLocale);
        hasSavedLocale = true;
      }
    } catch {}

    const savedManualCountry = readLastManualOfferCountry();
    if (savedManualCountry) {
      manualCountryRef.current = savedManualCountry;
      setCountryState(savedManualCountry);
      if (!hasSavedLocale) {
        setLocaleState(localeFromBrowser());
      }
    }

    const applyDetectedCountry = (nextCountry: CountryCode) => {
      // Search uses IP geography only; form preferences retain their manual priority.
      setSearchCountryState(nextCountry);
      const currentManualCountry =
        manualCountryRef.current || readLastManualOfferCountry();
      if (currentManualCountry) {
        manualCountryRef.current = currentManualCountry;
        setCountryState(currentManualCountry);
      } else if (nextCountry) {
        setCountryState(nextCountry);
      }
      if (!hasSavedLocale && !explicitLocaleRef.current) {
        setLocaleState(
          savedManualCountry
            ? localeFromBrowser()
            : localeFromCountry(nextCountry) ?? localeFromBrowser(),
        );
      }
    };

    const cachedGeo = readGeoDetectionCache();
    if (cachedGeo && isGeoDetectionCacheFresh(cachedGeo)) {
      applyDetectedCountry(cachedGeo.status === 'ok' ? cachedGeo.country : null);
      return;
    }

    let cancelled = false;

    const detectByIp = async () => {
      try {
        const res = await fetch('https://ipapi.co/json/');
        if (!res.ok) throw new Error('ipapi failed');
        const data = await res.json();
        if (cancelled) return;

        const detectedCountry = normalizeOfferCountryCode(data?.country_code) || null;

        writeGeoDetectionCache({
          country: detectedCountry,
          detectedAt: Date.now(),
          status: detectedCountry ? 'ok' : 'failed',
        });
        applyDetectedCountry(detectedCountry);
      } catch {
        if (!cancelled) {
          writeGeoDetectionCache({
            country: null,
            detectedAt: Date.now(),
            status: 'failed',
          });
          applyDetectedCountry(null);
        }
      }
    };

    void detectByIp();

    return () => {
      cancelled = true;
    };
  }, []);

  const setLocale = useCallback((next: SupportedLocale) => {
    explicitLocaleRef.current = true;
    setLocaleState(next);
    try {
      window.localStorage.setItem('appLocale', next);
    } catch {}
  }, []);

  const setCountry = useCallback((next: CountryCode) => {
    const normalized = writeLastManualOfferCountry(next);
    manualCountryRef.current = normalized;
    setCountryState(normalized || null);
  }, []);

  const messages = useMemo(() => {
    if (locale === 'en') return enMessages as unknown as Record<string, unknown>;
    if (locale === 'pl') return plMessages as unknown as Record<string, unknown>;
    if (locale === 'cs') return csMessages as unknown as Record<string, unknown>;
    if (locale === 'de') return deMessages as unknown as Record<string, unknown>;
    if (locale === 'hu') return huMessages as unknown as Record<string, unknown>;
    return skMessages as unknown as Record<string, unknown>;
  }, [locale]);

  /**
   * Preklad chýb servera podľa kódu (nález 385, R96): `getApiErrorMessage` a `getFieldErrorMessage` nie sú v Reacte, preto
   * im provider zaregistruje prekladač pre aktuálny jazyk (`apiErrors.<kód>` v katalógu). Slovenčina ostáva pri texte zo
   * servera. Pri zmene jazyka a pri odpojení providera sa prekladač zruší, aby sa nepoužil starý jazyk.
   */
  useEffect(() => {
    if (locale === 'sk') {
      setApiErrorTranslator(null);
      return undefined;
    }
    setApiErrorTranslator((code) => {
      const value = getByPath(messages, `apiErrors.${code}`);
      return typeof value === 'string' ? value : undefined;
    });
    return () => setApiErrorTranslator(null);
  }, [locale, messages]);

  const t = useCallback(
    (key: string, fallback?: string) => {
      const value = getByPath(messages, key);
      if (typeof value === 'string') return value as string;
      return fallback ?? key;
    },
    [messages]
  );

  /** Service worker nevidí jazyk aplikácie, preto mu preložené texty upozornení ukladáme do cache (nález 489). */
  useEffect(() => {
    void savePushNotificationTexts({
      title: t('notifications.messagePushTitle', 'Nová správa'),
      body: t('notifications.messagePushBody', 'Máte novú správu v aplikácii Svaply.'),
      open: t('notifications.messagePushOpen', 'Otvoriť'),
      close: t('common.close', 'Zavrieť'),
    });
  }, [t]);

  const value = useMemo<LanguageContextValue>(
    () => ({ locale, setLocale, t, country, searchCountry, setCountry }),
    [locale, setLocale, t, country, searchCountry, setCountry]
  );

  return <LanguageContext.Provider value={value}>{children}</LanguageContext.Provider>;
}

export function useLanguage(): LanguageContextValue {
  const ctx = useContext(LanguageContext);
  if (!ctx) throw new Error('useLanguage must be used within LanguageProvider');
  return ctx;
}
