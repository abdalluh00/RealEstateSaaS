export const APPOINTMENT_STATUSES = [
    { key: 'Pending',   label: 'قيد الانتظار' },
    { key: 'Confirmed', label: 'مؤكد' },
    { key: 'Done',      label: 'تم' },
    { key: 'Cancelled', label: 'ملغى' },
    { key: 'NoShow',    label: 'لم يحضر' }
] as const

export const APPOINTMENT_RESULTS = [
    { key: 'Interested',    label: 'مهتم' },
    { key: 'NotInterested', label: 'غير مهتم' },
    { key: 'NeedsFollowUp', label: 'يحتاج متابعة' }
] as const