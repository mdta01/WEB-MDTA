'use client'

/**
 * PengaturanPanel — tab 'Pengaturan Website': pengaturan situs, statistik,
 * data lembaga, verifikasi SEO/webmaster, dan ping sitemap.
 * Dipindahkan apa adanya dari AdminPanel.tsx (mechanical extraction).
 */

import { useMemo, useState } from 'react'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { Loader2, Save, Send } from 'lucide-react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Textarea } from '@/components/ui/textarea'
import { Label } from '@/components/ui/label'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { ImageUpload } from '../ImageUpload'
import { RichTextEditor } from '../RichTextEditor'

export default function PengaturanPanel() {
  const queryClient = useQueryClient()

  const { data: settingsData, isLoading: settingsLoading } = useQuery({
    queryKey: ['admin', 'settings'],
    queryFn: async () => {
      const res = await fetch('/api/admin/settings')
      if (!res.ok) return []
      return res.json()
    },
  })

  const { data: statisticsData, isLoading: statsLoading } = useQuery({
    queryKey: ['admin', 'statistics'],
    queryFn: async () => {
      const res = await fetch('/api/admin/statistics')
      if (!res.ok) return []
      return res.json()
    },
  })

  const { data: institutionData, isLoading: institutionLoading } = useQuery({
    queryKey: ['admin', 'institution'],
    queryFn: async () => {
      const res = await fetch('/api/admin/institution')
      if (!res.ok) return []
      return res.json()
    },
  })

  // Track local edits separate from API data
  const [settingsEdits, setSettingsEdits] = useState<Record<string, string>>({})
  const [statsEdits, setStatsEdits] = useState<Record<string, string>>({})
  const [institutionEdits, setInstitutionEdits] = useState<Record<string, { value: string; label: string }>>({})

  // Derive current values from API data + local edits
  const settingsValues = useMemo(() => {
    const map: Record<string, string> = {}
    if (Array.isArray(settingsData)) {
      settingsData.forEach((s: { key: string; value: string }) => { map[s.key] = s.value })
    }
    return { ...map, ...settingsEdits }
  }, [settingsData, settingsEdits])

  // Map of setting key -> label from API
  const settingsLabels = useMemo(() => {
    const map: Record<string, string> = {}
    if (Array.isArray(settingsData)) {
      settingsData.forEach((s: { key: string; value: string; label?: string }) => { map[s.key] = s.label || '' })
    }
    return map
  }, [settingsData])

  const statsValues = useMemo(() => {
    const map: Record<string, string> = {}
    if (Array.isArray(statisticsData)) {
      statisticsData.forEach((s: { key: string; value: string }) => { map[s.key] = s.value })
    }
    return { ...map, ...statsEdits }
  }, [statisticsData, statsEdits])

  const institutionValues = useMemo(() => {
    const map: Record<string, { value: string; label: string }> = {}
    if (Array.isArray(institutionData)) {
      institutionData.forEach((s: { key: string; value: string; label: string }) => {
        map[s.key] = { value: s.value, label: s.label }
      })
    }
    // Merge edits
    const merged = { ...map }
    Object.entries(institutionEdits).forEach(([key, val]) => {
      merged[key] = { ...merged[key], ...val }
    })
    return merged
  }, [institutionData, institutionEdits])

  const saveSettingsMutation = useMutation({
    mutationFn: async () => {
      const settings = Object.entries(settingsValues).map(([key, value]) => ({ key, value }))
      const res = await fetch('/api/admin/settings', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ settings }),
      })
      if (!res.ok) throw new Error('Gagal menyimpan pengaturan')
      return res.json()
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['admin', 'settings'] })
      toast.success('Pengaturan berhasil disimpan')
    },
    onError: () => {
      toast.error('Gagal menyimpan pengaturan')
    },
  })

  const saveStatsMutation = useMutation({
    mutationFn: async () => {
      const statistics = Object.entries(statsValues).map(([key, value]) => ({ key, value }))
      const res = await fetch('/api/admin/statistics', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ statistics }),
      })
      if (!res.ok) throw new Error('Gagal menyimpan statistik')
      return res.json()
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['admin', 'statistics'] })
      toast.success('Statistik berhasil disimpan')
    },
    onError: () => {
      toast.error('Gagal menyimpan statistik')
    },
  })

  const saveInstitutionMutation = useMutation({
    mutationFn: async () => {
      const data = Object.entries(institutionValues).map(([key, { value, label }]) => ({ key, value, label }))
      const res = await fetch('/api/admin/institution', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ data }),
      })
      if (!res.ok) throw new Error('Gagal menyimpan data lembaga')
      return res.json()
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['admin', 'institution'] })
      toast.success('Data lembaga berhasil disimpan')
    },
    onError: () => {
      toast.error('Gagal menyimpan data lembaga')
    },
  })

  const [activeTab, setActiveTab] = useState<'settings' | 'statistics' | 'institution'>('settings')

  // Ping-sitemap-to-Bing action state (SEO & Webmaster group).
  // 'idle' | 'loading' | 'success' | 'error'
  const [pingState, setPingState] = useState<'idle' | 'loading' | 'success' | 'error'>('idle')
  const [pingMessage, setPingMessage] = useState<string>('')

  const handlePingSitemap = async () => {
    setPingState('loading')
    setPingMessage('Mem-ping sitemap ke Bing...')
    try {
      const res = await fetch('/api/admin/ping-sitemap', { method: 'POST' })
      const data = await res.json().catch(() => ({}) as Record<string, unknown>)
      if (!res.ok || !data.ok) {
        const errMsg = (typeof data.error === 'string' && data.error) || `HTTP ${res.status}`
        throw new Error(errMsg)
      }
      const bingStatus = typeof data.bingStatus === 'number' ? data.bingStatus : 0
      const bingResponse = typeof data.bingResponse === 'string' ? data.bingResponse : ''
      const bingOk = bingStatus >= 200 && bingStatus < 300
      // Bing's /ping endpoint was deprecated in 2023 and now returns 410 Gone.
      // We still surface the actual response so the admin knows Bing's status.
      // The route itself succeeded (we reached Bing and got a response), so we
      // keep pingState='success' and let the message + toast convey nuance.
      setPingState('success')
      const sitemapUrl = typeof data.sitemapUrl === 'string' ? data.sitemapUrl : ''
      setPingMessage(
        (bingOk
          ? `Sitemap berhasil di-ping ke Bing (HTTP ${bingStatus}). ${bingResponse}`.trim()
          : `Ping terkirim ke Bing, tapi Bing merespons HTTP ${bingStatus} (kemungkinan endpoint deprecated — sitemap tetap terdeteksi via robots.txt). ${bingResponse}`.trim()
        ) + (sitemapUrl ? ` — ${sitemapUrl}` : '')
      )
      if (bingOk) {
        toast.success('Sitemap berhasil di-ping ke Bing')
      } else {
        toast.warning(`Ping terkirim, tapi Bing merespons HTTP ${bingStatus}`)
      }
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Gagal mem-ping sitemap'
      setPingState('error')
      setPingMessage(msg)
      toast.error(msg)
    }
  }

  if (settingsLoading || statsLoading || institutionLoading) {
    return (
      <div className="flex items-center justify-center py-12">
        <Loader2 className="h-6 w-6 animate-spin text-[#003527]" />
      </div>
    )
  }

  return (
    <div className="space-y-4">
      <div>
        <h2 className="text-xl font-bold text-[#1b1c1a]">Pengaturan Website</h2>
        <p className="text-sm text-[#404944]">Kelola pengaturan dan data website</p>
      </div>

      {/* Tab selector */}
      <div className="flex gap-2 border-b pb-2">
        {[
          { id: 'settings' as const, label: 'Pengaturan' },
          { id: 'statistics' as const, label: 'Statistik' },
          { id: 'institution' as const, label: 'Data Lembaga' },
        ].map((tab) => (
          <Button
            key={tab.id}
            variant={activeTab === tab.id ? 'default' : 'ghost'}
            size="sm"
            className={activeTab === tab.id ? 'bg-[#003527] hover:bg-[#064e3b]' : ''}
            onClick={() => setActiveTab(tab.id)}
          >
            {tab.label}
          </Button>
        ))}
      </div>

      {/* Settings Tab */}
      {activeTab === 'settings' && (
        <Card>
          <CardHeader className="pb-3">
            <div className="flex items-center justify-between">
              <CardTitle className="text-base">Pengaturan Website</CardTitle>
              <Button
                size="sm"
                className="bg-[#003527] hover:bg-[#064e3b] text-white"
                onClick={() => saveSettingsMutation.mutate()}
                disabled={saveSettingsMutation.isPending}
              >
                {saveSettingsMutation.isPending ? <Loader2 className="h-4 w-4 mr-2 animate-spin" /> : <Save className="h-4 w-4 mr-2" />}
                Simpan
              </Button>
            </div>
          </CardHeader>
          <CardContent>
            {/* Image Settings - Cloudinary Upload */}
            {(['madrasah_principal_photo', 'madrasah_hero_image', 'madrasah_logo'] as const).map((imgKey) =>
              settingsValues[imgKey] !== undefined && (
                <div key={imgKey} className="mb-4 p-4 border border-[#cca72f]/30 bg-[#cca72f]/5 rounded-lg flex flex-col sm:flex-row sm:items-start gap-4">
                  <div className="shrink-0">
                    <ImageUpload
                      value={settingsValues[imgKey] || ''}
                      onChange={(url) => setSettingsEdits((prev) => ({ ...prev, [imgKey]: url }))}
                      folder={`mdta/settings/${imgKey.replace('madrasah_', '').replace('_photo', '').replace('_image', '')}`}
                      label={imgKey === 'madrasah_principal_photo' ? 'Foto Kepala' :
                             imgKey === 'madrasah_hero_image' ? 'Hero' : 'Logo'}
                      placeholder="/images/... atau upload baru"
                      aspectRatio={imgKey === 'madrasah_logo' ? 'square' : imgKey === 'madrasah_hero_image' ? 'wide' : 'portrait'}
                      hint="Upload atau klik 'Mode URL'"
                      maxWidth={
                        imgKey === 'madrasah_principal_photo' ? 'w-32 sm:w-36' :
                        imgKey === 'madrasah_logo' ? 'w-24 sm:w-28' :
                        'w-full sm:w-64'
                      }
                    />
                  </div>
                  <div className="flex-1 min-w-0 space-y-1">
                    <p className="text-sm font-semibold text-[#895033]">
                      {imgKey === 'madrasah_principal_photo' ? 'Foto Kepala Madrasah' :
                       imgKey === 'madrasah_hero_image' ? 'Gambar Hero Beranda' : 'Logo Madrasah'}
                    </p>
                    <p className="text-xs text-[#895033]/80">
                      {imgKey === 'madrasah_principal_photo'
                        ? 'Foto profil kepala madrasah. Rasio 3:4 (portrait) disarankan.'
                        : imgKey === 'madrasah_hero_image'
                        ? 'Gambar latar belakang section hero di halaman beranda. Rasio 16:9 (wide) disarankan.'
                        : 'Logo madrasah. Format persegi (1:1) dengan latar transparan (PNG/SVG) disarankan.'}
                    </p>
                    <p className="text-[11px] text-[#895033]/70 mt-2">
                      Format: JPEG, PNG, WebP, GIF, SVG. Maksimal 10 MB.
                    </p>
                  </div>
                </div>
              )
            )}

            {/* Grouped Settings */}
            {(() => {
              const imageKeys = ['madrasah_principal_photo', 'madrasah_hero_image', 'madrasah_logo']
              const longTextKeys = ['madrasah_history', 'madrasah_welcome', 'madrasah_mission', 'madrasah_goals', 'madrasah_struktur_organisasi', 'ppdb_requirements', 'wali_santri_meeting_schedule']
              const richtextKeys = ['madrasah_welcome', 'madrasah_history', 'madrasah_vision', 'madrasah_mission', 'madrasah_goals']
              const filteredEntries = Object.entries(settingsValues).filter(([key]) => !imageKeys.includes(key))
              
              const groups: Record<string, string[]> = {
                'Identitas Madrasah': ['madrasah_name', 'madrasah_subtitle', 'madrasah_description', 'madrasah_history_year', 'madrasah_footer_description', 'madrasah_copyright'],
                'Kontak & Sosial Media': ['madrasah_address', 'madrasah_phone', 'madrasah_email', 'madrasah_service_hours', 'madrasah_facebook', 'madrasah_instagram', 'madrasah_youtube', 'madrasah_tiktok', 'madrasah_whatsapp_number', 'madrasah_whatsapp_message'],
                'Profil Madrasah': ['madrasah_welcome', 'madrasah_vision', 'madrasah_mission', 'madrasah_goals', 'madrasah_history', 'madrasah_struktur_organisasi', 'madrasah_principals_name'],
                'Kelembagaan': ['madrasah_yayasan', 'madrasah_nsdt', 'madrasah_sk', 'madrasah_izin', 'madrasah_akreditasi', 'madrasah_maps', 'madrasah_maps_embed_url', 'madrasah_gps_lat', 'madrasah_gps_lng'],
                // PPDB settings dikelola di tab 'Pengaturan PPDB' pada menu Pendaftaran (tidak duplikat di sini)
                'Wali Santri': ['wali_santri_meeting_schedule'],
              }

              const groupedKeys = new Set(Object.values(groups).flat())
              const otherEntries = filteredEntries.filter(([key]) => !groupedKeys.has(key))

              return (
                <div className="space-y-6">
                  {Object.entries(groups).map(([groupName, keys]) => {
                    const groupEntries = keys.filter(k => settingsValues[k] !== undefined).map(k => [k, settingsValues[k]] as [string, string])
                    if (groupEntries.length === 0) return null
                    return (
                      <div key={groupName}>
                        <h4 className="text-sm font-semibold text-[#003527] mb-3 flex items-center gap-2">
                          <div className="w-1 h-4 bg-[#cca72f] rounded-full" />
                          {groupName}
                        </h4>
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                          {groupEntries.map(([key, value]) => (
                            <div key={key} className={longTextKeys.includes(key) ? 'md:col-span-2' : ''}>
                              <Label className="text-xs text-[#404944]">
                                {settingsLabels[key] || key.replace(/_/g, ' ').replace(/madrasah/g, '').trim() || key}
                              </Label>
                              {richtextKeys.includes(key) ? (
                                <div className="mt-1">
                                  <RichTextEditor
                                    value={value}
                                    onChange={(val) => setSettingsEdits((prev) => ({ ...prev, [key]: val }))}
                                    label=""
                                  />
                                </div>
                              ) : longTextKeys.includes(key) ? (
                                <Textarea
                                  value={value}
                                  onChange={(e) => setSettingsEdits((prev) => ({ ...prev, [key]: e.target.value }))}
                                  rows={4}
                                  className="mt-1"
                                />
                              ) : (
                                <Input
                                  value={value}
                                  onChange={(e) => setSettingsEdits((prev) => ({ ...prev, [key]: e.target.value }))}
                                  className="mt-1"
                                />
                              )}
                            </div>
                          ))}
                        </div>
                      </div>
                    )
                  })}
                  {otherEntries.length > 0 && (
                    <div>
                      <h4 className="text-sm font-semibold text-[#003527] mb-3 flex items-center gap-2">
                        <div className="w-1 h-4 bg-[#cca72f] rounded-full" />
                        Lainnya
                      </h4>
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                        {otherEntries.map(([key, value]) => (
                          <div key={key}>
                            <Label className="text-xs text-[#404944]">
                              {settingsLabels[key] || key.replace(/_/g, ' ').replace(/madrasah/g, '').trim() || key}
                            </Label>
                            <Input
                              value={value}
                              onChange={(e) => setSettingsEdits((prev) => ({ ...prev, [key]: e.target.value }))}
                              className="mt-1"
                            />
                          </div>
                        ))}
                      </div>
                    </div>
                  )}
                  {Object.keys(settingsValues).length === 0 && (
                    <p className="text-sm text-[#404944] text-center py-4">
                      Belum ada pengaturan. Data akan muncul setelah pertama kali disimpan.
                    </p>
                  )}
                </div>
              )
            })()}

            {/* ============ SEO & Webmaster ============
                Always-visible custom group (not driven by the dynamic
                groups map above) so the fields render even before the
                admin first saves a value. The two verification fields
                are stored as SiteSetting rows:
                  google_site_verification  → content attr of
                                              <meta name="google-site-verification">
                  bing_site_verification    → content attr of
                                              <meta name="msvalidate.01">
                They're rendered as <meta> tags by layout.tsx generateMetadata()
                only when non-empty. The "Ping Sitemap ke Bing" button hits
                POST /api/admin/ping-sitemap (note: Bing deprecated the /ping
                endpoint in 2023 — the route still calls it and surfaces the
                actual HTTP status for diagnostics; sitemap is auto-discovered
                via the robots.txt `Sitemap:` directive regardless). */}
            <div className="mt-6 pt-6 border-t border-[#003527]/10">
              <h4 className="text-sm font-semibold text-[#003527] mb-3 flex items-center gap-2">
                <div className="w-1 h-4 bg-[#cca72f] rounded-full" />
                SEO &amp; Webmaster
              </h4>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {/* Google Search Console verification */}
                <div className="space-y-1">
                  <Label className="text-xs text-[#404944]" htmlFor="google_site_verification">
                    Google Search Console (kode verifikasi)
                  </Label>
                  <Input
                    id="google_site_verification"
                    value={settingsValues['google_site_verification'] || ''}
                    onChange={(e) => setSettingsEdits((prev) => ({ ...prev, google_site_verification: e.target.value }))}
                    placeholder="Contoh: google-site-verification=ABC123…  → tempel 'ABC123…'"
                    className="mt-1 font-mono text-xs"
                  />
                  <p className="text-[11px] text-[#895033]/80 mt-1 leading-snug">
                    Tempel kode verifikasi dari Google Search Console — yaitu
                    nilai atribut <code className="bg-[#cca72f]/10 px-1 rounded">content</code> pada
                    meta tag <code className="bg-[#cca72f]/10 px-1 rounded">&lt;meta name=&quot;google-site-verification&quot; content=&quot;…&quot;&gt;</code>.
                    Contoh: jika Google memberi
                    <code className="bg-[#cca72f]/10 px-1 rounded"> google-site-verification=ABC123xyz</code>,
                    tempel hanya <code className="bg-[#cca72f]/10 px-1 rounded">ABC123xyz</code>.
                  </p>
                </div>

                {/* Bing Webmaster Tools verification */}
                <div className="space-y-1">
                  <Label className="text-xs text-[#404944]" htmlFor="bing_site_verification">
                    Bing Webmaster Tools (kode verifikasi)
                  </Label>
                  <Input
                    id="bing_site_verification"
                    value={settingsValues['bing_site_verification'] || ''}
                    onChange={(e) => setSettingsEdits((prev) => ({ ...prev, bing_site_verification: e.target.value }))}
                    placeholder="Contoh: msvalidate.01=DEF456…  → tempel 'DEF456…'"
                    className="mt-1 font-mono text-xs"
                  />
                  <p className="text-[11px] text-[#895033]/80 mt-1 leading-snug">
                    Tempel kode verifikasi dari Bing Webmaster Tools — yaitu
                    nilai atribut <code className="bg-[#cca72f]/10 px-1 rounded">content</code> pada
                    meta tag <code className="bg-[#cca72f]/10 px-1 rounded">&lt;meta name=&quot;msvalidate.01&quot; content=&quot;…&quot;&gt;</code>.
                    Hanya tempel nilai content-nya saja.
                  </p>
                </div>
              </div>

              {/* Ping Sitemap ke Bing — one-click action */}
              <div className="mt-4 p-3 border border-[#003527]/15 bg-[#003527]/5 rounded-lg flex flex-col sm:flex-row sm:items-center gap-3">
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-medium text-[#003527]">Ping Sitemap ke Bing</p>
                  <p className="text-[11px] text-[#404944] mt-0.5 leading-snug">
                    Mengirim notifikasi ke Bing agar segera meng-crawl
                    <code className="bg-[#003527]/10 px-1 rounded mx-0.5">/sitemap.xml</code>.
                    Google tidak mendukung ping — sitemap Google otomatis terdeteksi
                    lewat <code className="bg-[#003527]/10 px-1 rounded mx-0.5">robots.txt</code>.
                  </p>
                </div>
                <Button
                  type="button"
                  size="sm"
                  variant="outline"
                  className="border-[#003527]/30 text-[#003527] hover:bg-[#003527]/10 shrink-0"
                  onClick={handlePingSitemap}
                  disabled={pingState === 'loading'}
                >
                  {pingState === 'loading' ? (
                    <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                  ) : (
                    <Send className="h-4 w-4 mr-2" />
                  )}
                  {pingState === 'loading' ? 'Mem-ping...' : 'Ping ke Bing'}
                </Button>
              </div>
              {pingMessage && (
                <p
                  className={`text-xs mt-2 px-3 py-2 rounded-lg border ${
                    pingState === 'success'
                      ? 'bg-green-50 border-green-200 text-green-800'
                      : pingState === 'error'
                      ? 'bg-red-50 border-red-200 text-red-800'
                      : 'bg-[#003527]/5 border-[#003527]/15 text-[#003527]'
                  }`}
                >
                  {pingMessage}
                </p>
              )}
            </div>
          </CardContent>
        </Card>
      )}

      {/* Statistics Tab */}
      {activeTab === 'statistics' && (
        <Card>
          <CardHeader className="pb-3">
            <div className="flex items-center justify-between">
              <CardTitle className="text-base">Statistik Website</CardTitle>
              <Button
                size="sm"
                className="bg-[#003527] hover:bg-[#064e3b] text-white"
                onClick={() => saveStatsMutation.mutate()}
                disabled={saveStatsMutation.isPending}
              >
                {saveStatsMutation.isPending ? <Loader2 className="h-4 w-4 mr-2 animate-spin" /> : <Save className="h-4 w-4 mr-2" />}
                Simpan
              </Button>
            </div>
          </CardHeader>
          <CardContent>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {Object.entries(statsValues).map(([key, value]) => (
                <div key={key} className="space-y-1">
                  <Label className="text-xs text-[#404944] capitalize">
                    {key.replace(/_/g, ' ')}
                  </Label>
                  <Input
                    value={value}
                    onChange={(e) => setStatsEdits((prev) => ({ ...prev, [key]: e.target.value }))}
                  />
                </div>
              ))}
              {Object.keys(statsValues).length === 0 && (
                <p className="text-sm text-[#404944] col-span-2 text-center py-4">
                  Belum ada statistik. Data akan muncul setelah pertama kali disimpan.
                </p>
              )}
            </div>
          </CardContent>
        </Card>
      )}

      {/* Institution Tab */}
      {activeTab === 'institution' && (
        <Card>
          <CardHeader className="pb-3">
            <div className="flex items-center justify-between">
              <CardTitle className="text-base">Data Kelembagaan</CardTitle>
              <Button
                size="sm"
                className="bg-[#003527] hover:bg-[#064e3b] text-white"
                onClick={() => saveInstitutionMutation.mutate()}
                disabled={saveInstitutionMutation.isPending}
              >
                {saveInstitutionMutation.isPending ? <Loader2 className="h-4 w-4 mr-2 animate-spin" /> : <Save className="h-4 w-4 mr-2" />}
                Simpan
              </Button>
            </div>
          </CardHeader>
          <CardContent>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {Object.entries(institutionValues).map(([key, { value, label }]) => (
                <div key={key} className="space-y-1">
                  <Label className="text-xs text-[#404944]">{label || key.replace(/_/g, ' ')}</Label>
                  <Input
                    value={value}
                    onChange={(e) => setInstitutionEdits((prev) => ({
                      ...prev,
                      [key]: { ...prev[key], value: e.target.value },
                    }))}
                  />
                </div>
              ))}
              {Object.keys(institutionValues).length === 0 && (
                <p className="text-sm text-[#404944] col-span-2 text-center py-4">
                  Belum ada data lembaga. Data akan muncul setelah pertama kali disimpan.
                </p>
              )}
            </div>
          </CardContent>
        </Card>
      )}
    </div>
  )
}
