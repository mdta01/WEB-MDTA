'use client'

import { useQuery } from '@tanstack/react-query'
import { MessageCircle, X, GraduationCap, FileText, CreditCard, AlertCircle, HelpCircle } from 'lucide-react'
import { motion, AnimatePresence } from 'framer-motion'
import { useState } from 'react'
import { useLanguage } from '@/lib/i18n/LanguageContext'

// WhatsApp pre-filled messages stay in Indonesian on purpose — they are read
// by the madrasah admin (recipient side), regardless of the UI language.
const serviceOptions = [
  { icon: GraduationCap, labelKey: 'wa.services.ppdb', message: 'Assalamualaikum, saya ingin bertanya tentang Informasi PPDB (Pendaftaran Santri Baru) di MDTA Miftahul Ulum 01.' },
  { icon: FileText, labelKey: 'wa.services.administration', message: 'Assalamualaikum, saya ingin bertanya tentang Administrasi di MDTA Miftahul Ulum 01.' },
  { icon: CreditCard, labelKey: 'wa.services.payment', message: 'Assalamualaikum, saya ingin bertanya tentang Pembayaran/Syahriyah di MDTA Miftahul Ulum 01.' },
  { icon: AlertCircle, labelKey: 'wa.services.complaint', message: 'Assalamualaikum, saya ingin menyampaikan pengaduan terkait MDTA Miftahul Ulum 01.' },
  { icon: HelpCircle, labelKey: 'wa.services.other', message: 'Assalamualaikum, saya ingin bertanya seputar MDTA Miftahul Ulum 01.' },
]

export default function WhatsAppButton() {
  const [showMenu, setShowMenu] = useState(false)
  const { t } = useLanguage()
  const { data: settingsData } = useQuery({
    queryKey: ['settings'],
    queryFn: () => fetch('/api/settings').then(r => r.json()),
  })
  const settings = Array.isArray(settingsData) ? settingsData : (settingsData?.settings || [])
  const getSetting = (key: string) => settings.find((s: { key: string }) => s.key === key)?.value || ''

  const phoneNumber = getSetting('madrasah_whatsapp_number') || '6281234567890'
  const defaultMessage = getSetting('madrasah_whatsapp_message') || 'Assalamualaikum, saya ingin bertanya tentang MDTA Miftahul Ulum 01'

  const buildWaUrl = (message: string) => {
    return `https://wa.me/${phoneNumber}?text=${encodeURIComponent(message)}`
  }

  const handleServiceClick = (message: string) => {
    window.open(buildWaUrl(message), '_blank', 'noopener noreferrer')
    setShowMenu(false)
  }

  return (
    <>
      {/* Service Menu Popup */}
      <AnimatePresence>
        {showMenu && (
          <>
            {/* Backdrop */}
            <div
              className="fixed inset-0 z-40"
              onClick={() => setShowMenu(false)}
            />
            {/* Menu Card — uses .fab-wa-menu class for coordinated positioning
                (sits 8px above WhatsApp button, never overlaps bell button) */}
            <motion.div
              initial={{ opacity: 0, y: 20, scale: 0.9 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: 20, scale: 0.9 }}
              transition={{ duration: 0.2 }}
              className="fab-wa-menu w-72 bg-[#ffffff] rounded-2xl shadow-2xl border border-[#e4e2de] overflow-hidden"
            >
              {/* Header */}
              <div className="bg-gradient-to-r from-green-500 to-green-600 p-4 text-white relative">
                <button
                  onClick={() => setShowMenu(false)}
                  aria-label={t('common.close')}
                  className="absolute top-3 right-3 text-white/70 hover:text-white"
                >
                  <X className="h-4 w-4" />
                </button>
                <div className="flex items-center gap-2">
                  <MessageCircle className="h-5 w-5" />
                  <div>
                    <p className="font-bold text-sm">{t('wa.contactUs')}</p>
                    <p className="text-xs text-green-100">{t('wa.chooseService')}</p>
                  </div>
                </div>
              </div>
              {/* Options */}
              <div className="py-2">
                {serviceOptions.map((opt) => {
                  const Icon = opt.icon
                  return (
                    <button
                      key={opt.labelKey}
                      onClick={() => handleServiceClick(opt.message)}
                      className="w-full flex items-center gap-3 px-4 py-3 hover:bg-green-50 transition-colors text-left group"
                    >
                      <div className="w-9 h-9 rounded-full bg-green-100 flex items-center justify-center shrink-0 group-hover:bg-green-200 transition-colors">
                        <Icon className="h-4 w-4 text-green-600" />
                      </div>
                      <span className="text-sm font-medium text-[#404944] group-hover:text-green-700">
                        {t(opt.labelKey)}
                      </span>
                    </button>
                  )
                })}
              </div>
              {/* Footer */}
              <div className="border-t border-[#e4e2de] px-4 py-2.5 text-center">
                <p className="text-[10px] text-[#404944]/80">MDTA Miftahul Ulum 01</p>
              </div>
            </motion.div>
          </>
        )}
      </AnimatePresence>

      {/* Floating WhatsApp Button — uses .fab-wa class for coordinated positioning
          with the notification bell (.fab-bell). 12px gap maintained between them. */}
      <motion.button
        onClick={() => setShowMenu(!showMenu)}
        className="fab-wa w-12 h-12 lg:w-14 lg:h-14 bg-[#064e3b] hover:bg-[#003527] text-white rounded-full flex items-center justify-center shadow-lg hover:shadow-xl transition-all"
        whileHover={{ scale: 1.1 }}
        whileTap={{ scale: 0.95 }}
        initial={{ scale: 0, opacity: 0 }}
        animate={{ scale: 1, opacity: 1 }}
        transition={{ delay: 1, type: 'spring', stiffness: 200 }}
        aria-label={t('wa.contactVia')}
      >
        {showMenu ? <X className="h-7 w-7" /> : <MessageCircle className="h-7 w-7" />}
        {!showMenu && (
          <span className="absolute -top-1 -right-1 w-3 h-3 bg-[#ba1a1a] rounded-full animate-pulse" />
        )}
      </motion.button>
    </>
  )
}
