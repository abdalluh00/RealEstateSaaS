import { format } from 'date-fns'
import { ar } from 'date-fns/locale'

const pad = (n: number) => String(n).padStart(2, '0')

// The API sends UTC values that may lack a zone suffix, and JS would read those
// as local time. Anything without an explicit zone is treated as UTC.
export function parseApiDate(value: string): Date {
    const time    = value.split('T')[1] ?? ''
    const hasZone = /Z$|[+-]\d{2}:?\d{2}$/i.test(time)
    return new Date(hasZone ? value : `${value}Z`)
}

export const toLocalDateStr = (d: Date) =>
    `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`

export const todayStr = () => toLocalDateStr(new Date())

// Local calendar day -> UTC clock time WITHOUT a zone suffix, for query-string
// parameters (ASP.NET can convert a "Z" suffix to the server's timezone)
export const dayStartParam = (day: string) =>
    new Date(`${day}T00:00:00`).toISOString().slice(0, 19)
export const dayEndParam = (day: string) =>
    new Date(`${day}T23:59:59`).toISOString().slice(0, 19)

// <input type="datetime-local"> value <-> ISO instant (for request bodies)
export const toInputValue = (d: Date) =>
    `${toLocalDateStr(d)}T${pad(d.getHours())}:${pad(d.getMinutes())}`
export const inputValueToIso = (v: string) => new Date(v).toISOString()

export const formatDay      = (d: Date) => format(d, 'EEEE d MMMM', { locale: ar })
export const formatTime     = (d: Date) => format(d, 'hh:mm a', { locale: ar })
export const formatDateTime = (d: Date) => `${formatDay(d)} · ${formatTime(d)}`

export const formatDate = (d: Date) => format(d, 'd MMMM yyyy', { locale: ar })

// <input type="date"> value -> ISO instant at local midnight
export const dateInputToIso = (v: string) => new Date(`${v}T00:00:00`).toISOString()

// a date-only value ("2027-03-01" or "2027-03-01T00:00:00"): read the calendar day
// as written, with no timezone conversion
export function parseDateOnly(value: string): Date {
    const [y, m, d] = value.slice(0, 10).split('-').map(Number)
    return new Date(y, m - 1, d)
}

export const daysUntil = (value: string) =>
    Math.round((parseDateOnly(value).getTime() - parseDateOnly(todayStr()).getTime()) / 86_400_000)