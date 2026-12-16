import { MaintenancePriorityKey, MaintenanceStatusKey } from '@/types/maintenance.types'

export const MAINTENANCE_CATEGORIES = [
    { key: 'Plumbing',  label: 'سباكة' },
    { key: 'Electric',  label: 'كهرباء' },
    { key: 'AC',        label: 'تكييف' },
    { key: 'Elevator',  label: 'مصعد' },
    { key: 'Structure', label: 'إنشائي' },
    { key: 'Painting',  label: 'دهان' },
    { key: 'Other',     label: 'أخرى' }
] as const

export const MAINTENANCE_PRIORITIES = [
    { key: 'Low',    label: 'منخفض' },
    { key: 'Medium', label: 'متوسط' },
    { key: 'High',   label: 'مرتفع' },
    { key: 'Urgent', label: 'عاجل' }
] as const

export const MAINTENANCE_STATUS_TABS = [
    { key: '',           label: 'الكل' },
    { key: 'Open',       label: 'مفتوحة' },
    { key: 'InProgress', label: 'قيد التنفيذ' },
    { key: 'Done',       label: 'مكتملة' },
    { key: 'Cancelled',  label: 'ملغاة' }
] as const

// colors come from the raw key: the labels are spelled differently across the API
export const PRIORITY_STYLES: Record<MaintenancePriorityKey, string> = {
    Low:    'bg-gray-100 text-gray-600',
    Medium: 'bg-blue-100 text-blue-800',
    High:   'bg-amber-100 text-amber-800',
    Urgent: 'bg-red-100 text-red-800'
}

export const MAINTENANCE_STATUS_STYLES: Record<MaintenanceStatusKey, string> = {
    Open:       'bg-yellow-100 text-yellow-800',
    InProgress: 'bg-blue-100 text-blue-800',
    Done:       'bg-green-100 text-green-800',
    Cancelled:  'bg-gray-100 text-gray-600'
}

// mirrors the backend validator
export const MEDIA_RULES = {
    maxBytes:   20 * 1024 * 1024,
    extensions: ['.jpg', '.jpeg', '.png', '.webp', '.mp4'],
    accept:     'image/jpeg,image/png,image/webp,video/mp4'
}