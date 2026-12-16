'use client'

import { useEffect, useRef, useState } from 'react'
import { useQuery } from '@tanstack/react-query'
import { Search, X } from 'lucide-react'
import { Input } from '@/components/ui/input'
import { ownerService } from '@/services/owner.service'
import { useDebounce } from '@/hooks/useDebounce'

interface OwnerPickerProps {
    value?:        string
    initialLabel?: string      // shown when editing, before the user picks anything
    onChange:      (id: string | undefined) => void
}

export function OwnerPicker({ value, initialLabel, onChange }: OwnerPickerProps) {
    const [open, setOpen]   = useState(false)
    const [term, setTerm]   = useState('')
    const [label, setLabel] = useState(initialLabel)
    const boxRef = useRef<HTMLDivElement>(null)
    const search = useDebounce(term)

    // close the list when clicking outside
    useEffect(() => {
        const close = (e: MouseEvent) => {
            if (!boxRef.current?.contains(e.target as Node)) setOpen(false)
        }
        document.addEventListener('mousedown', close)
        return () => document.removeEventListener('mousedown', close)
    }, [])

    const { data, isFetching } = useQuery({
        queryKey: ['owner-picker', search],
        queryFn:  () => ownerService.getOwners({
            search: search || undefined, isActive: true, pageSize: 8
        }),
        enabled: open
    })
    const owners = data?.data?.items ?? []

    // a value is selected: show it as a chip with a clear button
    if (value) {
        return (
            <div className="flex items-center justify-between h-9 px-3 rounded-md border border-gray-200 bg-gray-50 text-sm">
                <span className="truncate">{label ?? 'المالك الحالي'}</span>
                <button
                    type="button"
                    onClick={() => { onChange(undefined); setLabel(undefined) }}
                    className="text-gray-400 hover:text-red-500"
                    aria-label="إزالة المالك"
                >
                    <X className="w-4 h-4" />
                </button>
            </div>
        )
    }

    return (
        <div ref={boxRef} className="relative">
            <Search className="absolute top-2.5 start-3 w-4 h-4 text-gray-400" />
            <Input
                value={term}
                onChange={(e) => { setTerm(e.target.value); setOpen(true) }}
                onFocus={() => setOpen(true)}
                // Enter inside a search box must not submit the whole form
                onKeyDown={(e) => { if (e.key === 'Enter') e.preventDefault() }}
                placeholder="ابحث بالاسم أو الجوال"
                className="h-9 text-sm ps-9"
            />

            {open && (
                <ul className="absolute z-20 mt-1 w-full max-h-60 overflow-auto bg-white border border-gray-200 rounded-lg shadow-lg">
                    {isFetching && (
                        <li className="px-3 py-2 text-xs text-gray-400">جاري البحث...</li>
                    )}
                    {!isFetching && owners.length === 0 && (
                        <li className="px-3 py-2 text-xs text-gray-400">لا توجد نتائج</li>
                    )}
                    {owners.map((o) => (
                        <li key={o.id}>
                            <button
                                type="button"
                                onClick={() => {
                                    onChange(o.id)
                                    setLabel(o.fullName)
                                    setTerm('')
                                    setOpen(false)
                                }}
                                className="w-full text-start px-3 py-2 hover:bg-gray-50"
                            >
                                <p className="text-sm text-gray-900">{o.fullName}</p>
                                <p className="text-xs text-gray-400">
                                    <span dir="ltr">{o.phone}</span>
                                    {o.companyName && ` · ${o.companyName}`}
                                </p>
                            </button>
                        </li>
                    ))}
                </ul>
            )}
        </div>
    )
}