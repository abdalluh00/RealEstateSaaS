'use client'

import { useEffect, useRef, useState } from 'react'
import { useQuery } from '@tanstack/react-query'
import { Search, X } from 'lucide-react'
import { Input } from '@/components/ui/input'
import { useDebounce } from '@/hooks/useDebounce'

interface EntityPickerProps<T> {
    value?:        string
    initialLabel?: string
    placeholder:   string
    queryKey:      string
    fetcher:       (search: string) => Promise<T[]>
    getId:         (item: T) => string
    getLabel:      (item: T) => string
    renderItem:    (item: T) => React.ReactNode
    onChange:      (id: string | undefined) => void
    onSelect?: (item: T | undefined) => void
}

export function EntityPicker<T>({
    value, initialLabel, placeholder, queryKey,
    fetcher, getId, getLabel, renderItem, onChange,  onSelect
}: EntityPickerProps<T>) {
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
        queryKey: ['picker', queryKey, search],
        queryFn:  () => fetcher(search),
        enabled:  open
    })
    const items = data ?? []

    // a value is selected: show it as a chip with a clear button
    if (value) {
        return (
            <div className="flex items-center justify-between h-9 px-3 rounded-md border border-gray-200 bg-gray-50 text-sm">
                <span className="truncate">{label ?? 'تم الاختيار'}</span>
                <button
                    type="button"
                   onClick={() => {
    onChange(undefined)
    onSelect?.(undefined)
    setLabel(undefined)
}}
                    className="text-gray-400 hover:text-red-500"
                    aria-label="إزالة الاختيار"
                >
                    <X className="w-4 h-4" />
                </button>
            </div>
        )
    }

    return (
        <div ref={boxRef} className="relative">
            <Search className="absolute top-2.5 inset-s-3 w-4 h-4 text-gray-400" />
            <Input
                value={term}
                onChange={(e) => { setTerm(e.target.value); setOpen(true) }}
                onFocus={() => setOpen(true)}
                // Enter inside a search box must not submit the whole form
                onKeyDown={(e) => { if (e.key === 'Enter') e.preventDefault() }}
                placeholder={placeholder}
                className="h-9 text-sm ps-9"
            />

            {open && (
                <ul className="absolute z-20 mt-1 w-full max-h-60 overflow-auto bg-white border border-gray-200 rounded-lg shadow-lg">
                    {isFetching && (
                        <li className="px-3 py-2 text-xs text-gray-400">جاري البحث...</li>
                    )}
                    {!isFetching && items.length === 0 && (
                        <li className="px-3 py-2 text-xs text-gray-400">لا توجد نتائج</li>
                    )}
                    {items.map((item) => (
                        <li key={getId(item)}>
                            <button
                                type="button"
                               onClick={() => {
    onChange(getId(item))
    onSelect?.(item)
    setLabel(getLabel(item))
    setTerm('')
    setOpen(false)
}}
                                className="w-full text-start px-3 py-2 hover:bg-gray-50"
                            >
                                {renderItem(item)}
                            </button>
                        </li>
                    ))}
                </ul>
            )}
        </div>
    )
}