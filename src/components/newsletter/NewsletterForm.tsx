'use client'

import { useState } from 'react'
import { Mail, Send, Loader2, CheckCircle2, ShieldCheck, RefreshCw } from 'lucide-react'
import { toast } from 'sonner'

/**
 * NewsletterForm — public subscribe form for the madrasah newsletter.
 *
 * Used inside the Footer newsletter band. Features:
 * - Optional name + required email
 * - Honeypot field (`website`) — hidden from humans, catches bots
 * - Loading / success / duplicate / error states with inline feedback
 * - sonner toast on success for extra visibility
 */

type Status = 'idle' | 'loading' | 'success' | 'already' | 'error'

export default function NewsletterForm() {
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
      setFeedback('Mohon masukkan alamat email yang valid.')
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
        setFeedback(data.error || 'Terlalu banyak percobaan. Tunggu sebentar lalu coba lagi.')
        return
      }

      if (!res.ok) {
        setStatus('error')
        setFeedback(data.error || 'Gagal berlangganan. Silakan coba lagi.')
        return
      }

      if (data.reactivated) {
        setStatus('success')
        setFeedback(data.message || 'Langganan Anda berhasil diaktifkan kembali. Terima kasih!')
        toast.success(data.message || 'Langganan Anda berhasil diaktifkan kembali. Terima kasih!')
      } else if (data.alreadySubscribed) {
        setStatus('already')
        setFeedback(data.message || 'Email ini sudah terdaftar dalam newsletter kami.')
      } else {
        setStatus('success')
        setFeedback(data.message || 'Terima kasih! Email Anda berhasil didaftarkan.')
        toast.success(data.message || 'Terima kasih! Email Anda berhasil didaftarkan.')
      }
      setEmail('')
      setName('')
    } catch {
      setStatus('error')
      setFeedback('Gagal berlangganan. Silakan coba lagi.')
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
            <p className="font-semibold">Berhasil Berlangganan</p>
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
              Daftarkan email lain
            </button>
          </div>
        </div>
      ) : (
        <form onSubmit={handleSubmit} noValidate className="space-y-3">
          <div className="flex flex-col gap-3 sm:flex-row">
            {/* Name (optional) */}
            <label htmlFor="newsletter-name" className="sr-only">
              Nama (opsional)
            </label>
            <input
              id="newsletter-name"
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Nama (opsional)"
              maxLength={100}
              autoComplete="name"
              className="h-11 w-full rounded-xl border border-white/15 bg-white/10 px-4 text-sm text-white placeholder:text-[#b0f0d6]/60 outline-none transition-all focus:border-[#cca72f]/70 focus:bg-white/15 focus:ring-2 focus:ring-[#cca72f]/25 sm:w-44 shrink-0"
            />
            {/* Email (required) */}
            <label htmlFor="newsletter-email" className="sr-only">
              Alamat email Anda
            </label>
            <input
              id="newsletter-email"
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="Alamat email Anda"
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
                  <span className="hidden sm:inline">Mendaftarkan…</span>
                </>
              ) : (
                <>
                  <Send className="h-4 w-4" />
                  Berlangganan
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
            Kami menghargai privasi Anda — email tidak akan dibagikan ke pihak mana pun.
          </p>
        </form>
      )}
    </div>
  )
}
