'use client'

import { motion } from 'framer-motion'
import {
  User, Users, CheckCircle2,
  AlertCircle, Home, ScanText,
} from 'lucide-react'
import { useId, isValidElement, cloneElement, type ReactElement } from 'react'

/**
 * PPDBFormParts — Shared sub-components for the PPDB multi-step form.
 *
 * Extracted to keep PPDBRegistrationForm.tsx under 800 lines while
 * maintaining a single conceptual unit (the registration form).
 *
 * Includes:
 *  - STEPS constant + ProgressIndicator (top of form, clickable)
 *  - StepHeader (icon + title + subtitle for each step)
 *  - SubHeading (lighter sub-section heading, e.g. "B. Asal Sekolah")
 *  - Field (label + input wrapper with inline error/hint)
 *  - PreviewSection / PreviewRow (live summary on step 3)
 *  - formatDate / formatGender / formatStatus helpers
 *
 * Berkas (file upload) step has been removed — files are now handled
 * offline by the panitia. The BerkasPreview component was deleted along
 * with that step.
 *
 * All components use the brand palette (emerald + gold on parchment).
 */

// ============ Step definitions ============

export const STEPS = [
  { id: 0, label: 'Data Calon Santri', icon: User, short: 'Santri' },
  { id: 1, label: 'Data Orang Tua', icon: Users, short: 'Orang Tua' },
  { id: 2, label: 'Wali & Domisili', icon: Home, short: 'Wali' },
  { id: 3, label: 'Scan Berkas', icon: ScanText, short: 'Scan' },
  { id: 4, label: 'Konfirmasi & Kirim', icon: CheckCircle2, short: 'Kirim' },
] as const

// ============ Progress Indicator ============

/**
 * ProgressIndicator — 3 clickable step circles connected by animated lines.
 *
 * States per circle:
 *  - completed (idx < current): filled emerald + CheckCircle2 icon, clickable
 *  - current (idx === current): white bg, gold ring, pulsing animation, icon visible
 *  - future (idx > current): gray outline, smaller icon, not clickable
 *
 * The connector line between circles fills with emerald when completed.
 */
export function ProgressIndicator({
  currentStep,
  onStepClick,
}: {
  currentStep: number
  onStepClick: (target: number) => void
}) {
  return (
    <div className="flex items-center justify-between sm:justify-center sm:gap-2 max-w-xl mx-auto">
      {STEPS.map((s, idx) => {
        const Icon = s.icon
        const isCompleted = idx < currentStep
        const isCurrent = idx === currentStep
        const canClick = idx <= currentStep

        return (
          <div key={s.id} className="flex items-center flex-1 sm:flex-none">
            <button
              type="button"
              onClick={() => canClick && onStepClick(idx)}
              disabled={!canClick}
              aria-label={`Langkah ${idx + 1}: ${s.label}${isCompleted ? ' (selesai)' : isCurrent ? ' (saat ini)' : ''}`}
              className="flex flex-col items-center gap-1 group focus-visible:outline-none"
            >
              <motion.div
                initial={false}
                animate={{ scale: isCurrent ? 1.08 : 1 }}
                transition={{ duration: 0.25 }}
                className={`
                  relative flex items-center justify-center h-10 w-10 sm:h-11 sm:w-11 rounded-full
                  border-2 transition-all
                  ${isCompleted
                    ? 'bg-[#003527] border-[#003527] text-white'
                    : isCurrent
                      ? 'bg-white border-[#cca72f] text-[#003527] ring-4 ring-[#cca72f]/25'
                      : 'bg-white border-[#e4e2de] text-[#404944]/60'}
                  ${canClick ? 'cursor-pointer' : 'cursor-default'}
                  ${canClick ? 'group-hover:scale-105' : ''}
                `}
              >
                {isCompleted ? (
                  <CheckCircle2 className="h-5 w-5" />
                ) : isCurrent ? (
                  <Icon className="h-5 w-5" />
                ) : (
                  <Icon className="h-4 w-4" />
                )}
                {isCurrent && (
                  <motion.span
                    className="absolute inset-0 rounded-full border-2 border-[#cca72f]"
                    animate={{ scale: [1, 1.3], opacity: [0.6, 0] }}
                    transition={{ duration: 1.4, repeat: Infinity, ease: 'easeOut' }}
                    aria-hidden
                  />
                )}
              </motion.div>
              <span
                className={`text-[10px] sm:text-xs font-medium leading-tight text-center ${
                  isCurrent ? 'text-[#003527]' : isCompleted ? 'text-[#064e3b]' : 'text-[#404944]/60'
                }`}
              >
                {s.label}
              </span>
            </button>

            {/* Connector line — hidden on mobile, shown on sm+ */}
            {idx < STEPS.length - 1 && (
              <div className="hidden sm:block w-8 lg:w-12 mx-1 h-0.5 rounded-full overflow-hidden bg-[#e4e2de] relative">
                <motion.div
                  className="absolute inset-y-0 left-0 bg-[#003527]"
                  initial={false}
                  animate={{ width: idx < currentStep ? '100%' : '0%' }}
                  transition={{ duration: 0.4 }}
                />
              </div>
            )}
          </div>
        )
      })}
    </div>
  )
}

// ============ Step header (per-step) ============

export function StepHeader({
  icon: Icon,
  title,
  subtitle,
}: {
  icon: React.ElementType
  title: string
  subtitle: string
}) {
  return (
    <div className="flex items-start gap-3 pb-2 border-b border-[#e4e2de]">
      <div className="p-2 rounded-lg bg-[#064e3b]/10 shrink-0">
        <Icon className="h-5 w-5 text-[#003527]" />
      </div>
      <div>
        <h4 className="text-base sm:text-lg font-bold text-[#003527] font-display leading-tight">
          {title}
        </h4>
        <p className="text-xs text-[#404944] font-body">{subtitle}</p>
      </div>
    </div>
  )
}

// ============ Sub-section heading (e.g. "B. Asal Sekolah") ============

/**
 * SubHeading — lighter section divider used inside a step (between the
 * StepHeader and its fields). Mirrors the PreviewSection header styling
 * (gold icon + uppercase tracking title) with an optional right-aligned hint.
 */
export function SubHeading({
  icon: Icon,
  title,
  hint,
}: {
  icon: React.ElementType
  title: string
  hint?: string
}) {
  return (
    <div className="flex items-center gap-2 pb-2 border-b border-[#e4e2de]">
      <span className="p-1.5 rounded-lg bg-[#064e3b]/10 shrink-0">
        <Icon className="h-4 w-4 text-[#cca72f]" />
      </span>
      <h5 className="text-sm font-semibold text-[#003527] font-body uppercase tracking-wider">
        {title}
      </h5>
      {hint && (
        <span className="ml-auto text-[11px] text-[#404944]/70 font-body">{hint}</span>
      )}
    </div>
  )
}

// ============ Field wrapper (label + input + error/hint) ============

export function Field({
  label,
  required,
  error,
  hint,
  children,
}: {
  label: string
  required?: boolean
  error?: string
  hint?: string
  children: React.ReactNode
}) {
  // Generate a stable, unique id for label/input association.
  // useId() is SSR-safe (React 18+) — same id on server and client.
  const fieldId = useId()
  const errorId = `${fieldId}-error`

  // Clone the child input element (Input / Textarea / <select>) to inject
  // id + aria-* attributes. This avoids requiring callers to thread props
  // manually and keeps the public Field API minimal.
  const fieldElement = isValidElement(children)
    ? cloneElement(
        children as ReactElement<{
          id?: string
          'aria-required'?: boolean
          'aria-invalid'?: boolean
          'aria-describedby'?: string
        }>,
        {
          id: fieldId,
          'aria-required': required,
          'aria-invalid': !!error,
          'aria-describedby': error ? errorId : undefined,
        }
      )
    : children

  return (
    <div className="space-y-1.5">
      <label htmlFor={fieldId} className="text-sm font-medium text-[#003527] font-body flex items-center gap-1">
        {label}
        {required && <span className="text-[#895033]" aria-hidden>*</span>}
      </label>
      {fieldElement}
      {hint && !error && <p className="text-xs text-[#404944]/80">{hint}</p>}
      {error && (
        <p id={errorId} role="alert" className="text-xs text-[#ba1a1a] flex items-center gap-1">
          <AlertCircle className="h-3 w-3 shrink-0" /> {error}
        </p>
      )}
    </div>
  )
}

// ============ Live preview components (step 3) ============

export function PreviewSection({
  icon: Icon,
  title,
  children,
  className = '',
}: {
  icon: React.ElementType
  title: string
  children: React.ReactNode
  className?: string
}) {
  return (
    <div className={`rounded-xl border border-[#e4e2de] bg-[#fbf9f5] p-4 ${className}`}>
      <div className="flex items-center gap-2 mb-3 pb-2 border-b border-[#e4e2de]">
        <Icon className="h-4 w-4 text-[#cca72f]" />
        <h5 className="text-sm font-semibold text-[#003527] font-body uppercase tracking-wider">
          {title}
        </h5>
      </div>
      <div className="space-y-2">{children}</div>
    </div>
  )
}

export function PreviewRow({
  icon: Icon,
  label,
  value,
  multiline = false,
}: {
  icon?: React.ElementType
  label: string
  value: string
  multiline?: boolean
}) {
  if (!value) return null
  return (
    <div className="flex items-start gap-2 text-xs">
      {Icon && <Icon className="h-3.5 w-3.5 text-[#064e3b] mt-0.5 shrink-0" />}
      <span className="font-medium text-[#404944] min-w-[80px] shrink-0">{label}:</span>
      <span
        className={`text-[#003527] font-body ${
          multiline ? 'whitespace-pre-wrap break-words' : 'truncate'
        }`}
      >
        {value}
      </span>
    </div>
  )
}

// ============ Helpers ============

export function formatDate(d: string): string {
  if (!d) return ''
  try {
    return new Date(d).toLocaleDateString('id-ID', {
      day: 'numeric',
      month: 'long',
      year: 'numeric',
    })
  } catch {
    return d
  }
}

export function formatGender(g: string): string {
  if (!g) return ''
  return g === 'laki-laki' ? 'Laki-laki' : g === 'perempuan' ? 'Perempuan' : g
}

/**
 * formatStatus — renders the parent status value ('hidup' / 'meninggal')
 * as its display form ('Hidup' / 'Meninggal') for the step-3 preview.
 */
export function formatStatus(s: string): string {
  if (!s) return ''
  return s === 'meninggal' ? 'Meninggal' : 'Hidup'
}
