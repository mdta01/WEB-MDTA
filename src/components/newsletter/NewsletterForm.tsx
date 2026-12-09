'use client'

import { useState } from 'react'
import { Mail, Send, Loader2, CheckCircle2, ShieldCheck, RefreshCw } from 'lucide-react'
import { toast } from 'sonner'
import { useLanguage } from '@/lib/i18n/LanguageContext'

/**
 * NewsletterForm — public subscribe form for the madrasah newsletter.
 *
 * Used inside the Footer newsletter band. Features:
 * - Optional name + required email
 * - Honeypot field (`website`) — hidden from humans, catches bots
 * - Loading / success / duplicate / error states with inline feedback
 * - sonner toast on success for extra visibility
 * - Fully i18n-aware (ID/EN) via useLanguage()
 */

type Status = 'idle' | 'loading' | 'success' | 'already' | 'error'

export default function NewsletterForm() {
  const { t } = useLanguage()
  const [name, setName] = useState('')
  const [email, setEmail] = useState('')
  // Honeypot — visually hidden and tabindex=-1; bots autofill it, humans don't.
  const [honeypot, setHoneypot] = useState('')
  const [status, setStatus] = useState<Status>('idle')
  const [feedback, setFeedback] = useState('')

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (status === 'loading') return

    // Client-side sanity check (server re-validates with zod)
    const emailTrim = email.trim()
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(emailTrim)) {
      setStatus('error')
      setFeedback(t('newsletter.invalidEmail'))
      return
    }

    setStatus('loading')
    setFeedback('')

    try {
      const res = await fetch('/api/newsletter/subscribe', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: emailTrim, name: name.trim(), website: honeypot }),
      })
      const data = await res.json().catch(() => ({}))

      if (res.status === 429) {
        setStatus('error')
        setFeedback(data.error || t('newsletter.rateLimited'))
        return
      }

      if (!res.ok) {
        setStatus('error')
        setFeedback(data.error || t('newsletter.error'))
        return
      }

      if (data.reactivated) {
        setStatus('success')
        setFeedback(data.message || t('newsletter.reactivated'))
        toast.success(data.message || t('newsletter.reactivated'))
      } else if (data.alreadySubscribed) {
        setStatus('already')
        setFeedback(data.message || t('newsletter.alreadySubscribed'))
      } else {
        setStatus('success')
        setFeedback(data.message || t('newsletter.success'))
        toast.success(data.message || t('newsletter.success'))
      }
      setEmail('')
      setName('')
    } catch {
      setStatus('error')
      setFeedback(t('newsletter.error'))
    }
  }

  return (
    <div className="w-full max-w-xl">
      {/* Success / duplicate banner replaces the form after subscribing */}
      {(status === 'success' || status === 'already') && feedback ? (
        <div
          className="flex items-start gap-3 rounded-xl border border-[#cca72f]/40 bg-[#cca72f]/10 px-4 py-3 text-sm text-[#ffe088]"
          role="status"
        >
          <CheckCircle2 className="h-5 w-5 shrink-0 text-[#cca72f]" />
          <div>
            <p className="font-semibold">{t('newsletter.successTitle')}</p>
            <p className="mt-0.5 text-[#ffe088]/90">{feedback}</p>
            {/* Reset — lets the same visitor register another email
                (e.g. sibling / spouse) without reloading the page. */}
            <button
              type="button"
              onClick={() => {
                setStatus('idle')
                setFeedback('')
                setEmail('')
                setName('')
              }}
              className="mt-2 inline-flex items-center gap-1.5 text-xs font-semibold text-[#ffe088] underline-offset-2 hover:underline"
            >
              <RefreshCw className="h-3 w-3" />
              {t('newsletter.subscribeAnother')}
            </button>
          </div>
        </div>
      ) : (
        <form onSubmit={handleSubmit} noValidate className="space-y-3">
          <div className="flex flex-col gap-3 sm:flex-row">
            {/* Name (optional) */}
            <label htmlFor="newsletter-name" className="sr-only">
              {t('newsletter.namePlaceholder')}
            </label>
            <input
              id="newsletter-name"
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder={t('newsletter.namePlaceholder')}
              maxLength={100}
              autoComplete="name"
              className="h-11 w-full rounded-xl border border-white/15 bg-white/10 px-4 text-sm text-white placeholder:text-[#b0f0d6]/60 outline-none transition-all focus:border-[#cca72f]/70 focus:bg-white/15 focus:ring-2 focus:ring-[#cca72f]/25 sm:w-44 shrink-0"
            />
            {/* Email (required) */}
            <label htmlFor="newsletter-email" className="sr-only">
              {t('newsletter.emailPlaceholder')}
            </label>
            <input
              id="newsletter-email"
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder={t('newsletter.emailPlaceholder')}
              maxLength={255}
              required
              autoComplete="email"
              inputMode="email"
              className="h-11 w-full flex-1 rounded-xl border border-white/15 bg-white/10 px-4 text-sm text-white placeholder:text-[#b0f0d6]/60 outline-none transition-all focus:border-[#cca72f]/70 focus:bg-white/15 focus:ring-2 focus:ring-[#cca72f]/25"
            />
            {/* Submit */}
            <button
              type="submit"
              disabled={status === 'loading'}
              className="inline-flex h-11 shrink-0 items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-[#cca72f] to-[#a8862a] px-5 text-sm font-semibold text-[#003527] shadow-premium transition-all hover:shadow-glow-amber hover:brightness-105 active:scale-95 disabled:cursor-not-allowed disabled:opacity-60"
            >
              {status === 'loading' ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" />
                  <span className="hidden sm:inline">{t('newsletter.subscribing')}</span>
                </>
              ) : (
                <>
                  <Send className="h-4 w-4" />
                  {t('newsletter.subscribe')}
                </>
              )}
            </button>
          </div>

          {/* Honeypot — real users never see or fill this */}
          <input
            type="text"
            value={honeypot}
            onChange={(e) => setHoneypot(e.target.value)}
            tabIndex={-1}
            autoComplete="off"
            aria-hidden="true"
            className="absolute -left-[9999px] h-0 w-0 opacity-0"
          />

          {/* Inline error / rate-limit feedback */}
          {status === 'error' && feedback && (
            <p className="text-xs text-red-300" role="alert">
              {feedback}
            </p>
          )}

          {/* Privacy note */}
          <p className="flex items-center gap-1.5 text-[11px] text-[#b0f0d6]/70">
            <ShieldCheck className="h-3.5 w-3.5 shrink-0 text-[#cca72f]/70" />
            {t('newsletter.privacy')}
          </p>
        </form>
      )}
    </div>
  )
}
