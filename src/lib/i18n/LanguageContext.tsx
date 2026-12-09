'use client'

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from 'react'
import { dictionaries, translate, asKey, type Language } from './dictionaries'

/**
 * LanguageProvider — client-side language switcher for ID/EN.
 *
 * Design decisions:
 * - Persists choice in localStorage (`mdta-language`) so it survives reloads.
 * - First visit: auto-detects browser language (en* → English, else Indonesian).
 * - Default is ALWAYS 'id' on server + first client render (SSR-safe, no
 *   hydration mismatch — the switch happens inside useEffect after hydration).
 * - Syncs `document.documentElement.lang` so screen readers + browsers pick
 *   the right pronunciation/translation hints.
 */

const STORAGE_KEY = 'mdta-language'

interface LanguageContextValue {
  lang: Language
  setLang: (lang: Language) => void
  /** Translate a dictionary key, with {param} interpolation support. */
  t: (key: string, params?: Record<string, string | number>) => string
  /** Section label for a PageSection id (e.g. 'berita' → 'News' / 'Berita'). */
  sectionLabel: (page: string) => string
}

const LanguageContext = createContext<LanguageContextValue | null>(null)

export function LanguageProvider({ children }: { children: ReactNode }) {
  const [lang, setLangState] = useState<Language>('id')

  // Load saved preference (or detect browser language) after hydration.
  // setState-in-effect is REQUIRED here: the server must render 'id' so SSR
  // HTML matches the first client render (no hydration mismatch). We switch
  // the language afterwards — the same documented pattern ThemeToggle uses
  // for next-themes. Effect runs ONCE.
  useEffect(() => {
    let next: Language | null = null
    try {
      const saved = localStorage.getItem(STORAGE_KEY)
      if (saved === 'id' || saved === 'en') {
        next = saved
      } else {
        // First visit — auto-detect from browser language.
        // Only switch to English when the browser is clearly English,
        // otherwise keep Indonesian (the site's primary audience).
        const nav = (navigator.languages?.[0] || navigator.language || 'id').toLowerCase()
        if (nav.startsWith('en')) next = 'en'
      }
    } catch {
      // localStorage unavailable (private mode) — stay on default.
    }
    if (next && next !== 'id') {
      // eslint-disable-next-line react-hooks/set-state-in-effect
      setLangState(next)
    }
  }, [])

  // Keep <html lang> in sync for a11y (screen readers) + SEO hints.
  useEffect(() => {
    document.documentElement.lang = lang
  }, [lang])

  const setLang = useCallback((next: Language) => {
    setLangState(next)
    try {
      localStorage.setItem(STORAGE_KEY, next)
    } catch {
      // ignore persistence failures
    }
  }, [])

  const t = useCallback(
    (key: string, params?: Record<string, string | number>) =>
      translate(lang, asKey(key), params),
    [lang],
  )

  const sectionLabel = useCallback(
    (page: string) => translate(lang, asKey(`section.${page}`)),
    [lang],
  )

  const value = useMemo(
    () => ({ lang, setLang, t, sectionLabel }),
    [lang, setLang, t, sectionLabel],
  )

  return <LanguageContext.Provider value={value}>{children}</LanguageContext.Provider>
}

export function useLanguage(): LanguageContextValue {
  const ctx = useContext(LanguageContext)
  if (!ctx) {
    throw new Error('useLanguage must be used within <LanguageProvider>')
  }
  return ctx
}

/** Non-throwing variant — returns Indonesian defaults outside a provider (admin pages). */
export function useLanguageSafe(): LanguageContextValue {
  const ctx = useContext(LanguageContext)
  if (!ctx) {
    return {
      lang: 'id',
      setLang: () => {},
      t: (key, params) => translate('id', asKey(key), params),
      sectionLabel: (page) => translate('id', asKey(`section.${page}`)),
    }
  }
  return ctx
}

/** Direct dictionary access when a component needs the full map (rare). */
export function getDictionary(lang: Language) {
  return dictionaries[lang]
}
