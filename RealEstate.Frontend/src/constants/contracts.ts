export const CONTRACT_STATUS_TABS = [
    { key: '',          label: 'الكل' },
    { key: 'Active',    label: 'نشطة' },
    { key: 'Expired',   label: 'منتهية' },
    { key: 'Cancelled', label: 'ملغاة' },
    { key: 'Renewed',   label: 'مجددة' }
] as const

export const CONTRACT_TYPES = [
    { key: 'Rent', label: 'إيجار' },
    { key: 'Sale', label: 'بيع' }
] as const

// Moyasar is an online gateway, so it isn't offered for manual entry
export const MANUAL_PAYMENT_METHODS = [
    { key: 'Cash',         label: 'نقداً' },
    { key: 'BankTransfer', label: 'تحويل بنكي' },
    { key: 'Cheque',       label: 'شيك' }
] as const

export const PAYMENT_CYCLES = [
    { key: 'Monthly',    label: 'شهري' },
    { key: 'Quarterly',  label: 'ربع سنوي' },
    { key: 'SemiAnnual', label: 'نصف سنوي' },
    { key: 'Annual',     label: 'سنوي' }
] as const

export const COMMISSION_TYPES = [
    { key: 'Percentage', label: 'نسبة مئوية' },
    { key: 'Fixed',      label: 'مبلغ ثابت' }
] as const