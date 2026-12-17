'use client'

import { useTheme } from 'next-themes'
import { Sun, Moon } from 'lucide-react'
import { useEffect, useState } from 'react'

/**
 * ThemeToggle — premium dark/light switcher.
 *
 * Visual affordance (so user knows it's clickable):
 * - Persistent subtle ring/glow (gold in dark mode, emerald in light mode)
 * - Hover: scale 1.1 + icon rotates 20deg
 * - Active press: scale 0.92 + icon scales down
 * - Focus-visible: gold outline for keyboard users
 *
 * The button uses min 44x44px touch target (Material Design standard).
 * Class `theme-toggle-btn` is hooked in globals.css for the effects.
 */
export function ThemeToggle() {
  const { theme, setTheme } = useTheme()
  const [mounted, setMounted] = useState(false)

  // Mount-detection pattern required by next-themes: useTheme() returns
  // theme=undefined on the server, so we must render a placeholder until
  // mounted to avoid hydration mismatch. This is the documented exception
  // to the react-hooks/set-state-in-effect rule.
  // eslint-disable-next-line react-hooks/set-state-in-effect
  useEffect(() => setMounted(true), [])

  // Premium cross-fade: enable a short-lived global transition class so all
  // surfaces/ink morph smoothly (350ms) instead of snapping between themes.
  const toggleTheme = () => {
    if (typeof document !== 'undefined') {
      const root = document.documentElement
      root.classList.add('theme-switching')
      window.setTimeout(() => root.classList.remove('theme-switching'), 420)
    }
    setTheme(theme === 'dark' ? 'light' : 'dark')
  }

  if (!mounted) {
    // Placeholder matches final button size to prevent layout shift.
    return <div className="w-10 h-10 sm:w-11 sm:h-11 shrink-0" aria-hidden />
  }

  const isDark = theme === 'dark'

  return (
    <button
      onClick={toggleTheme}
      className="theme-toggle-btn flex items-center justify-center w-10 h-10 sm:w-11 sm:h-11 shrink-0 rounded-full text-[#003527] dark:text-[#ffe088]"
      aria-label={isDark ? 'Aktifkan mode terang' : 'Aktifkan mode gelap'}
      aria-pressed={isDark}
      title={isDark ? 'Mode Terang' : 'Mode Gelap'}
      type="button"
    >
      {/* Icon wrapper with key-based remount to trigger CSS transition
          on theme change. The new icon fades+rotates in. */}
      <span
        key={isDark ? 'sun' : 'moon'}
        className="flex items-center justify-center"
        style={{
          animation: 'theme-icon-in 0.4s cubic-bezier(0.34, 1.56, 0.64, 1)',
        }}
      >
        {isDark ? (
          <Sun className="h-[18px] w-[18px] sm:h-5 sm:w-5" strokeWidth={2.2} />
        ) : (
          <Moon className="h-[18px] w-[18px] sm:h-5 sm:w-5" strokeWidth={2.2} />
        )}
      </span>
    </button>
  )
}

export default ThemeToggle
