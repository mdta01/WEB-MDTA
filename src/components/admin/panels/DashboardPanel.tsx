'use client'

/**
 * DashboardPanel — wrapper tipis di atas AdminDashboard.
 * Dipisahkan agar orchestrator AdminPanel punya pemetaan section -> panel
 * yang seragam (semua tab dirender dari src/components/admin/panels/*).
 */
import AdminDashboard from '../AdminDashboard'

interface DashboardPanelProps {
  onNavigate: (section: string) => void
}

export default function DashboardPanel({ onNavigate }: DashboardPanelProps) {
  return <AdminDashboard onNavigate={onNavigate} />
}
