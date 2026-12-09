'use client'

import { Globe, Check } from 'lucide-react'
import { useEffect, useState } from 'react'
import { useLanguage } from '@/lib/i18n/LanguageContext'
import { languages, type Language } from '@/lib/i18n/dictionaries'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu'

/**
 * LanguageSwitcher — ID/EN switcher matching ThemeToggle's visual language.
 *
 * - Same 40/44px round button + same hover/active affordances.
 * - Dropdown shows both languages with a check mark on the active one.
 * - Placeholder before mount prevents hydration mismatch (same pattern
 *   as ThemeToggle, required because lang is read from localStorage).
 * - aria: aria-haspopup + aria-expanded handled by Radix; button labelled
 *   in the CURRENT language so it's discoverable for screen reader users.
 */
export function LanguageSwitcher() {
  const { lang, setLang, t } = useLanguage()
  const [mounted, setMounted] = useState(false)

  // Same mount pattern as ThemeToggle: lang is persisted in localStorage,
  // unknown during SSR — render a same-size placeholder until mounted.
  // eslint-disable-next-line react-hooks/set-state-in-effect
  useEffect(() => setMounted(true), [])

  if (!mounted) {
    return <div className="w-10 h-10 sm:w-11 sm:h-11 shrink-0" aria-hidden />
  }

  const active = languages.find((l) => l.code === lang)

  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <button
          type="button"
          className="theme-toggle-btn flex items-center justify-center w-10 h-10 sm:w-11 sm:h-11 shrink-0 rounded-full text-[#003527] dark:text-[#f5f5f0]"
          aria-label={`${t('lang.label')}: ${active?.label ?? 'ID'}`}
          title={`${t('lang.label')}: ${active?.label ?? 'ID'}`}
        >
          <Globe className="h-[18px] w-[18px] sm:h-5 sm:w-5" strokeWidth={2.2} />
          {/* Small badge showing active language code */}
          <span
            className="absolute bottom-0.5 right-0.5 text-[8px] font-bold leading-none bg-[#cca72f] text-[#003527] rounded-full px-1 py-px pointer-events-none"
            aria-hidden
          >
            {active?.shortLabel}
          </span>
        </button>
      </DropdownMenuTrigger>
      <DropdownMenuContent
        align="end"
        sideOffset={8}
        className="w-44 rounded-xl border-[#e4e2de] bg-[#fbf9f5] shadow-premium-lg dark:border-[#064e3b]/50 dark:bg-[#0d221a]"
      >
        <p className="px-3 pt-2 pb-1 text-[10px] font-bold uppercase tracking-widest text-[#895033]">
          {t('lang.label')}
        </p>
        {languages.map((l) => {
          const isActive = l.code === lang
          return (
            <DropdownMenuItem
              key={l.code}
              onClick={() => setLang(l.code as Language)}
              className={`gap-2.5 rounded-lg cursor-pointer text-sm transition-colors ${
                isActive
                  ? 'bg-[#003527]/10 dark:bg-[#064e3b]/40 text-[#003527] dark:text-[#ffe088] font-semibold'
                  : 'text-[#003527] dark:text-[#f5f5f0]'
              }`}
              aria-current={isActive ? 'true' : undefined}
            >
              <span className="w-5 flex justify-center">
                {isActive ? <Check className="h-4 w-4 text-[#cca72f]" /> : null}
              </span>
              {l.label}
            </DropdownMenuItem>
          )
        })}
      </DropdownMenuContent>
    </DropdownMenu>
  )
}

export default LanguageSwitcher
