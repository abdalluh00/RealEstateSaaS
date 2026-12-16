
export const DOCUMENT_TYPES = [
    { key: 1, label: 'صك الملكية' },
    { key: 2, label: 'رخصة البناء' },
    { key: 3, label: 'ترخيص فال' },
    { key: 4, label: 'تصريح البلدية' },
    { key: 5, label: 'المخطط' },
    { key: 6, label: 'الرفع المساحي' },
    { key: 7, label: 'تقرير الفحص' },
    { key: 8, label: 'عقد الإيجار' },
    { key: 9, label: 'عقد البيع' },
    { key: 10, label: 'وثيقة التأمين' },
    { key: 99, label: 'أخرى' },
] as const

export type DocumentTypeKey = (typeof DOCUMENT_TYPES)[number]['key']

export const documentTypeLabel = (key: number | string) =>
    DOCUMENT_TYPES.find((t) => t.key === Number(key))?.label ?? String(key)

// mirror the backend validators
export const PROPERTY_MEDIA_RULES = {
    maxBytes: 20 * 1024 * 1024,
    extensions: ['.jpg', '.jpeg', '.png', '.webp', '.mp4'],
    accept: 'image/jpeg,image/png,image/webp,video/mp4'
}

export const DOCUMENT_RULES = {
    maxBytes: 10 * 1024 * 1024,
    extensions: ['.pdf', '.jpg', '.jpeg', '.png'],
    accept: 'application/pdf,image/jpeg,image/png'
}
