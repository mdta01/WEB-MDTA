'use client'

import { useMemo, useState } from 'react'
import { useQuery } from '@tanstack/react-query'
import { motion } from 'framer-motion'
import { AreaChart, Area, XAxis, YAxis, Tooltip, ResponsiveContainer } from 'recharts'
import {
  GraduationCap, Wallet, Users, TrendingUp, TrendingDown,
  Minus, LineChart, AlertCircle, Inbox,
} from 'lucide-react'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Skeleton } from '@/components/ui/skeleton'
import { ToggleGroup, ToggleGroupItem } from '@/components/ui/toggle-group'
import { Badge } from '@/components/ui/badge'

// ===== Types (bentuk data sesuai endpoint admin yang ada) =====

/** GET /api/admin/ppdb — array PPDBRegistration (createdAt ISO, status string) */
interface TrendPPDBRegistration {
  id: string
  createdAt?: string
}

/** GET /api/admin/payments — array PaymentInfo (TIDAK punya field status Lunas/Belum Lunas,
 * hanya isActive: Boolean — distribusi dihitung dari isActive) */
interface TrendPaymentInfo {
  id: string
  isActive?: boolean
}

/** GET /api/admin/traffic?range=monthly — series harian 30 titik { label dd/MM, visitors } */
interface TrafficPoint {
  label?: string
  visitors?: number
}

interface TrafficResponse {
  series?: TrafficPoint[]
}

type ChartMetric = 'pendaftar' | 'pengunjung'

interface ChartPoint {
  label: string
  count: number
}

// ===== Helpers =====

function pad2(n: number) {
  return n.toString().padStart(2, '0')
}

function startOfDay(d: Date) {
  const x = new Date(d)
  x.setHours(0, 0, 0, 0)
  return x
}

/** Hitung jumlah item per hari selama `days` hari terakhir (termasuk hari ini, waktu lokal). */
function buildDailyCounts(items: TrendPPDBRegistration[], days: number): ChartPoint[] {
  const counts = new Map<string, number>()
  for (const item of items) {
    if (!item?.createdAt) continue
    const d = new Date(item.createdAt)
    if (Number.isNaN(d.getTime())) continue
    const key = `${d.getFullYear()}-${pad2(d.getMonth() + 1)}-${pad2(d.getDate())}`
    counts.set(key, (counts.get(key) || 0) + 1)
  }

  const today = startOfDay(new Date())
  const points: ChartPoint[] = []
  for (let i = days - 1; i >= 0; i--) {
    const day = new Date(today)
    day.setDate(day.getDate() - i)
    const key = `${day.getFullYear()}-${pad2(day.getMonth() + 1)}-${pad2(day.getDate())}`
    points.push({ label: `${pad2(day.getDate())}/${pad2(day.getMonth() + 1)}`, count: counts.get(key) || 0 })
  }
  return points
}

/** Jumlah item dalam `days` hari terakhir (termasuk hari ini). */
function countWithinDays(items: TrendPPDBRegistration[], days: number): number {
  const start = startOfDay(new Date())
  start.setDate(start.getDate() - (days - 1))
  const startTime = start.getTime()
  let total = 0
  for (const item of items) {
    if (!item?.createdAt) continue
    const t = new Date(item.createdAt).getTime()
    if (!Number.isNaN(t) && t >= startTime) total++
  }
  return total
}

// ===== Query helpers — setiap endpoint dibungkus independen, gagal = null (tidak pernah melempar) =====

async function fetchList<T>(url: string): Promise<T[] | null> {
  try {
    const res = await fetch(url)
    if (!res.ok) return null
    const json = await res.json()
    return Array.isArray(json) ? (json as T[]) : null
  } catch {
    return null
  }
}

async function fetchTraffic(): Promise<TrafficResponse | null> {
  try {
    const res = await fetch('/api/admin/traffic?range=monthly')
    if (!res.ok) return null
    return (await res.json()) as TrafficResponse
  } catch {
    return null
  }
}

// ===== Sub-komponen kecil =====

function UnavailableBox() {
  return (
    <div className="flex flex-col items-center justify-center py-8 px-4 text-center">
      <div className="w-10 h-10 rounded-full bg-[#003527]/8 flex items-center justify-center mb-2">
        <AlertCircle className="h-5 w-5 text-[#404944]/60" />
      </div>
      <p className="text-sm font-medium text-[#404944]">Data tidak tersedia</p>
      <p className="text-xs text-[#404944]/70 mt-1">Coba muat ulang halaman ini nanti.</p>
    </div>
  )
}

function EmptyBox({ message }: { message: string }) {
  return (
    <div className="flex flex-col items-center justify-center py-8 px-4 text-center">
      <div className="w-10 h-10 rounded-full bg-[#064e3b]/8 flex items-center justify-center mb-2">
        <Inbox className="h-5 w-5 text-[#064e3b]/50" />
      </div>
      <p className="text-sm font-medium text-[#404944]">{message}</p>
    </div>
  )
}

interface MiniStatProps {
  title: string
  value: string
  subtitle?: string
  subtitleTitle?: string
  icon: React.ReactNode
  color: string
  badge?: React.ReactNode
  loading?: boolean
  unavailable?: boolean
}

function MiniStat({ title, value, subtitle, subtitleTitle, icon, color, badge, loading, unavailable }: MiniStatProps) {
  return (
    <Card>
      <CardContent className="p-4">
        {loading ? (
          <div className="flex items-center justify-between">
            <div className="space-y-2">
              <Skeleton className="h-4 w-24" />
              <Skeleton className="h-7 w-16" />
            </div>
            <Skeleton className="w-10 h-10 rounded-xl" />
          </div>
        ) : (
          <div className="flex items-center justify-between">
            <div className="min-w-0">
              <p className="text-sm text-[#404944]">{title}</p>
              {unavailable ? (
                <p className="text-sm font-semibold text-[#404944]/80 mt-1">Data tidak tersedia</p>
              ) : (
                <p className="text-2xl font-bold text-[#1b1c1a] mt-1 tabular-nums">{value}</p>
              )}
              {badge && !unavailable && <div className="mt-1.5">{badge}</div>}
              {subtitle && !unavailable && (
                <p className="text-xs text-[#404944]/80 mt-1 truncate" title={subtitleTitle}>
                  {subtitle}
                </p>
              )}
            </div>
            <div className={`w-10 h-10 rounded-xl flex items-center justify-center flex-shrink-0 ${color}`}>
              {icon}
            </div>
          </div>
        )}
      </CardContent>
    </Card>
  )
}

// Tooltip grafik — gaya konsisten dengan TrafficStats, teks Indonesia
function TrendTooltip({ active, payload, label, unit }: {
  active?: boolean
  payload?: Array<{ value?: number | string }>
  label?: string
  unit: string
}) {
  if (!active || !payload || payload.length === 0) return null
  const value = typeof payload[0]?.value === 'number' ? payload[0].value : 0
  return (
    <div className="bg-[#ffffff] rounded-lg shadow-premium-lg border border-[#e4e2de] p-2.5 text-xs">
      <p className="font-semibold text-[#003527] mb-1">{label}</p>
      <p className="text-[#404944]">
        {unit}: <span className="font-bold text-[#1b1c1a] tabular-nums">{value.toLocaleString('id-ID')}</span>
      </p>
    </div>
  )
}

// ===== Komponen utama =====

export default function TrendCards() {
  const [metric, setMetric] = useState<ChartMetric>('pendaftar')

  // PPDB — daftar pendaftar (dipakai untuk chart harian 14 hari + kartu 7 hari)
  const { data: ppdbData, isLoading: ppdbLoading } = useQuery<TrendPPDBRegistration[] | null>({
    queryKey: ['admin', 'trend', 'ppdb'],
    queryFn: () => fetchList<TrendPPDBRegistration>('/api/admin/ppdb'),
  })

  // Pembayaran — daftar tagihan PaymentInfo (isActive: true/false)
  const { data: paymentsData, isLoading: paymentsLoading } = useQuery<TrendPaymentInfo[] | null>({
    queryKey: ['admin', 'trend', 'payments'],
    queryFn: () => fetchList<TrendPaymentInfo>('/api/admin/payments'),
  })

  // Traffic — seri harian 30 titik; dipakai untuk chart 14 hari + delta 7 hari vs 7 hari sebelumnya
  const { data: trafficData, isLoading: trafficLoading } = useQuery<TrafficResponse | null>({
    queryKey: ['admin', 'trend', 'traffic'],
    queryFn: fetchTraffic,
  })

  const derived = useMemo(() => {
    // PPDB
    const ppdb = Array.isArray(ppdbData) ? ppdbData : []
    const ppdbAvailable = ppdbData !== null
    const ppdbDaily14 = buildDailyCounts(ppdb, 14)
    const ppdbLast7 = countWithinDays(ppdb, 7)
    const ppdbTotal = ppdb.length

    // Pembayaran (PaymentInfo hanya punya isActive — tanpa status Lunas/Belum Lunas)
    const payments = Array.isArray(paymentsData) ? paymentsData : []
    const paymentsAvailable = paymentsData !== null
    const paymentsActive = payments.filter((p) => p.isActive).length
    const paymentsInactive = payments.length - paymentsActive

    // Traffic
    const series = Array.isArray(trafficData?.series) ? trafficData!.series! : []
    const trafficAvailable = trafficData !== null && series.length > 0
    const trafficDaily14: ChartPoint[] = series.slice(-14).map((p) => ({
      label: p.label || '-',
      count: typeof p.visitors === 'number' ? p.visitors : 0,
    }))
    const visitors = series.map((p) => (typeof p.visitors === 'number' ? p.visitors : 0))
    const visitorsLast7 = visitors.slice(-7).reduce((s, v) => s + v, 0)
    const visitorsPrev7 = visitors.slice(-14, -7).reduce((s, v) => s + v, 0)
    const visitorsDelta =
      visitorsPrev7 > 0
        ? Math.round(((visitorsLast7 - visitorsPrev7) / visitorsPrev7) * 100)
        : visitorsLast7 > 0
          ? 100
          : 0

    return {
      ppdbAvailable, ppdbDaily14, ppdbLast7, ppdbTotal,
      paymentsAvailable, paymentsActive, paymentsInactive,
      trafficAvailable, trafficDaily14, visitorsLast7, visitorsDelta,
    }
  }, [ppdbData, paymentsData, trafficData])

  const isPendaftar = metric === 'pendaftar'
  const chartData = isPendaftar ? derived.ppdbDaily14 : derived.trafficDaily14
  const metricLoading = isPendaftar ? ppdbLoading : trafficLoading
  const metricUnavailable = isPendaftar ? !derived.ppdbAvailable : !derived.trafficAvailable
  const metricEmpty = chartData.every((p) => p.count === 0)
  const chartTotal = chartData.reduce((s, p) => s + p.count, 0)
  const metricUnit = isPendaftar ? 'Pendaftar' : 'Pengunjung'

  const deltaBadge =
    derived.visitorsDelta > 0 ? (
      <Badge className="bg-[#064e3b]/12 text-[#003527] gap-1">
        <TrendingUp className="h-3 w-3" />
        Naik {derived.visitorsDelta}%
      </Badge>
    ) : derived.visitorsDelta < 0 ? (
      <Badge className="bg-[#ba1a1a]/10 text-[#ba1a1a] gap-1">
        <TrendingDown className="h-3 w-3" />
        Turun {Math.abs(derived.visitorsDelta)}%
      </Badge>
    ) : (
      <Badge className="bg-[#f5f3ef] text-[#404944] gap-1 border border-[#e4e2de]">
        <Minus className="h-3 w-3" />
        Stabil
      </Badge>
    )

  return (
    <motion.section
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay: 0.65, duration: 0.3 }}
      className="space-y-4"
      aria-label="Kartu tren 14 hari"
    >
      {/* Kartu grafik Tren 14 Hari */}
      <Card>
        <CardHeader className="pb-2">
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2 sm:gap-3">
            <CardTitle className="text-base font-semibold flex items-center gap-2 text-[#1b1c1a]">
              <LineChart className="h-5 w-5 text-[#064e3b]" />
              Tren 14 Hari
            </CardTitle>
            <ToggleGroup
              type="single"
              value={metric}
              onValueChange={(v) => v && setMetric(v as ChartMetric)}
              className="rounded-lg border border-[#e4e2de] bg-[#f5f3ef] p-0.5"
            >
              <ToggleGroupItem
                value="pendaftar"
                className="text-xs h-7 px-3 data-[state=on]:bg-[#003527] data-[state=on]:text-white rounded-md transition-colors"
              >
                <GraduationCap className="h-3 w-3 mr-1" />
                Pendaftar
              </ToggleGroupItem>
              <ToggleGroupItem
                value="pengunjung"
                disabled={trafficLoading}
                className="text-xs h-7 px-3 data-[state=on]:bg-[#003527] data-[state=on]:text-white rounded-md transition-colors"
              >
                <Users className="h-3 w-3 mr-1" />
                Pengunjung
              </ToggleGroupItem>
            </ToggleGroup>
          </div>
        </CardHeader>
        <CardContent className="pt-2">
          {metricLoading ? (
            <Skeleton className="h-[220px] w-full rounded-lg" />
          ) : metricUnavailable ? (
            <UnavailableBox />
          ) : metricEmpty ? (
            <EmptyBox
              message={
                isPendaftar
                  ? 'Belum ada pendaftar PPDB dalam 14 hari terakhir'
                  : 'Belum ada data pengunjung dalam 14 hari terakhir'
              }
            />
          ) : (
            <>
              <div className="flex items-center justify-between mb-2">
                <p className="text-xs text-[#404944]">14 hari terakhir</p>
                <p className="text-xs text-[#404944]">
                  Total: <span className="font-bold text-[#003527] tabular-nums">{chartTotal.toLocaleString('id-ID')}</span> {metricUnit.toLowerCase()}
                </p>
              </div>
              <div
                className="h-[220px] w-full"
                role="img"
                aria-label={`Grafik tren ${metricUnit.toLowerCase()} per hari selama 14 hari terakhir, total ${chartTotal.toLocaleString('id-ID')} ${metricUnit.toLowerCase()}`}
              >
                <ResponsiveContainer width="100%" height="100%">
                  <AreaChart data={chartData} margin={{ top: 5, right: 5, left: -25, bottom: 0 }}>
                    <defs>
                      <linearGradient id="trendCardsGradient" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="5%" stopColor="var(--chart-1)" stopOpacity={0.35} />
                        <stop offset="95%" stopColor="var(--chart-1)" stopOpacity={0.02} />
                      </linearGradient>
                    </defs>
                    <XAxis
                      dataKey="label"
                      tick={{ fontSize: 10, fill: 'var(--muted-foreground)' }}
                      interval="preserveStartEnd"
                      minTickGap={16}
                      tickLine={false}
                      axisLine={false}
                    />
                    <YAxis
                      tick={{ fontSize: 10, fill: 'var(--muted-foreground)' }}
                      tickLine={false}
                      axisLine={false}
                      allowDecimals={false}
                    />
                    <Tooltip content={<TrendTooltip unit={metricUnit} />} />
                    <Area
                      type="monotone"
                      dataKey="count"
                      name={metricUnit}
                      stroke="var(--chart-1)"
                      strokeWidth={2}
                      fill="url(#trendCardsGradient)"
                      animationDuration={500}
                    />
                  </AreaChart>
                </ResponsiveContainer>
              </div>
            </>
          )}
        </CardContent>
      </Card>

      {/* Tiga kartu statistik kecil */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 sm:gap-3">
        <MiniStat
          title="Pendaftar PPDB 7 Hari"
          value={derived.ppdbLast7.toLocaleString('id-ID')}
          subtitle={`Total ${derived.ppdbTotal.toLocaleString('id-ID')} pendaftar`}
          icon={<GraduationCap className="h-5 w-5 text-white" />}
          color="bg-[#064e3b]"
          loading={ppdbLoading}
          unavailable={!derived.ppdbAvailable}
        />
        <MiniStat
          title="Pembayaran"
          value={derived.paymentsActive.toLocaleString('id-ID')}
          subtitle={`Aktif • ${derived.paymentsInactive.toLocaleString('id-ID')} tidak aktif`}
          subtitleTitle="Status Lunas/Belum Lunas tidak tersedia pada data pembayaran; distribusi ditampilkan berdasarkan status aktif tagihan."
          icon={<Wallet className="h-5 w-5 text-white" />}
          color="bg-[#895033]"
          loading={paymentsLoading}
          unavailable={!derived.paymentsAvailable}
        />
        <MiniStat
          title="Pengunjung 7 Hari"
          value={derived.visitorsLast7.toLocaleString('id-ID')}
          subtitle="Dibanding 7 hari sebelumnya"
          icon={<Users className="h-5 w-5 text-white" />}
          color="bg-[#003527]"
          badge={deltaBadge}
          loading={trafficLoading}
          unavailable={!derived.trafficAvailable}
        />
      </div>
    </motion.section>
  )
}
