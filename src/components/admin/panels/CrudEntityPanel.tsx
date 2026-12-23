'use client'

/**
 * CrudEntityPanel — panel generik untuk tab admin berbasis CRUDManager
 * (Berita, Pengumuman, Guru, Santri, Program, Prestasi, Galeri, Agenda,
 * Testimoni, FAQ, Download, Dakwah, Alumni, Jadwal, Pembayaran).
 * Semua konfigurasi ada di entityConfigs; komponen ini hanya meneruskan.
 */
import CRUDManager from '../CRUDManager'
import type { EntityConfig } from './types'

interface CrudEntityPanelProps {
  config: EntityConfig
}

export default function CrudEntityPanel({ config }: CrudEntityPanelProps) {
  return (
    <CRUDManager
      title={config.title}
      apiPath={config.apiPath}
      columns={config.columns}
      formFields={config.formFields}
      itemName={config.itemName}
      canCreate={config.canCreate}
      canDelete={config.canDelete}
      canEdit={config.canEdit}
    />
  )
}
