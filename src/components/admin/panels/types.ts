/**
 * Tipe bersama untuk modul panel admin (src/components/admin/panels/*).
 * AdminPanel.tsx (orchestrator) memakai AdminSection untuk routing tab,
 * entityConfigs untuk tab berbasis CRUDManager.
 */

import type { ColumnConfig, FormFieldConfig } from '../CRUDManager'

export type AdminSection =
  | 'dashboard'
  | 'news'
  | 'announcements'
  | 'teachers'
  | 'students'
  | 'programs'
  | 'achievements'
  | 'gallery'
  | 'events'
  | 'testimonials'
  | 'faqs'
  | 'downloads'
  | 'dakwah'
  | 'alumni'
  | 'schedules'
  | 'payments'
  | 'ppdb'
  | 'wali-santri'
  | 'contact-messages'
  | 'suggestions'
  | 'newsletter'
  | 'push-notif'
  | 'audit'
  | 'settings'

export interface EntityConfig {
  title: string
  apiPath: string
  itemName: string
  columns: ColumnConfig[]
  formFields: FormFieldConfig[]
  canCreate?: boolean
  canDelete?: boolean
  canEdit?: boolean
}

// Re-export tipe kolom/form CRUDManager agar panel lain tidak import langsung.
export type { ColumnConfig, FormFieldConfig } from '../CRUDManager'
