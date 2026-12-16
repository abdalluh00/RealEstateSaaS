export const LEAD_STATUSES = [
    { key: 'Lead',     label: 'عميل محتمل' },
    { key: 'Prospect', label: 'عميل متوقع' },
    { key: 'Active',   label: 'عميل نشط' },
    { key: 'Inactive', label: 'عميل غير نشط' }
] as const

export const LEAD_SOURCES = [
    { key: 'WhatsApp', label: 'واتساب' },
    { key: 'Website',  label: 'موقع إلكتروني' },
    { key: 'Referral', label: 'إحالة' },
    { key: 'WalkIn',   label: 'زيارة مباشرة' },
    { key: 'Call',     label: 'مكالمة هاتفية' }
] as const