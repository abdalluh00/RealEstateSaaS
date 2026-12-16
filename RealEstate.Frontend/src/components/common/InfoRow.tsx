export function InfoRow({ label, value, dir }: {
    label:  string
    value?: string | null
    dir?:   'ltr' | 'rtl'
}) {
    return (
        <div className="flex items-start justify-between gap-4 text-sm">
            <span className="text-gray-500 shrink-0">{label}</span>
            <span dir={dir} className="font-medium text-gray-900 text-end">{value || '—'}</span>
        </div>
    )
}