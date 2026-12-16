export const formatMoney = (n: number) => `${n.toLocaleString('ar-SA')} ر.س`

export const formatBytes = (n?: number | null) => {
    if (!n) return ''
    if (n < 1024 * 1024)
        return `${Math.max(1, Math.round(n / 1024)).toLocaleString('ar-SA')} ك.ب`
    return `${(n / 1024 / 1024).toLocaleString('ar-SA', { maximumFractionDigits: 1 })} م.ب`
}