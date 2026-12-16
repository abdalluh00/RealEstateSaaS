'use client'

import { Button } from '@/components/ui/button'
import {
    Select,
    SelectContent,
    SelectItem,
    SelectTrigger,
    SelectValue
} from '@/components/ui/select'
import { Input } from '@/components/ui/input'
import { X } from 'lucide-react'

interface Filters {
    status:          string
    purpose:         string
    minBedrooms:     string
    maxBedrooms:     string
    furnishedStatus: string
}

interface ApartmentFiltersProps {
    filters:  Filters
    onChange: (filters: Filters) => void
    onClear:  () => void
}

export function ApartmentFilters({
    filters,
    onChange,
    onClear
}: ApartmentFiltersProps) {
    const update = (key: keyof Filters, value: string) =>
        onChange({ ...filters, [key]: value })

    const hasFilters = Object.values(filters).some(v => v !== '')

    return (
        <div className="bg-white rounded-xl border border-gray-100 p-4">
            <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-5 gap-3">

                {/* Status */}
                <Select
                    value={filters.status || 'all'}
                    onValueChange={(v) =>
                        update('status',v ?? 'all')}
                >
                    <SelectTrigger className="h-9 text-sm">
                        <SelectValue placeholder="الحالة" />
                    </SelectTrigger>
                    <SelectContent>
                        <SelectItem value="all">كل الحالات</SelectItem>
                        <SelectItem value="Available">متاح</SelectItem>
                        <SelectItem value="Rented">مؤجر</SelectItem>
                        <SelectItem value="Sold">مباع</SelectItem>
                        <SelectItem value="Reserved">محجوز</SelectItem>
                    </SelectContent>
                </Select>

                {/* Purpose */}
                <Select
                    value={filters.purpose || 'all'}
                    onValueChange={(v) =>
                        update('purpose',v ?? 'all')}
                >
                    <SelectTrigger className="h-9 text-sm">
                        <SelectValue placeholder="الغرض" />
                    </SelectTrigger>
                    <SelectContent>
                        <SelectItem value="all">كل الأغراض</SelectItem>
                        <SelectItem value="ForRent">للإيجار</SelectItem>
                        <SelectItem value="ForSale">للبيع</SelectItem>
                    </SelectContent>
                </Select>

                {/* Min Bedrooms */}
                <Input
                    type="number"
                    placeholder="غرف (من)"
                    value={filters.minBedrooms}
                    onChange={(e) =>
                        update('minBedrooms', e.target.value)}
                    className="h-9 text-sm"
                    min={1}
                    max={10}
                />

                {/* Max Bedrooms */}
                <Input
                    type="number"
                    placeholder="غرف (إلى)"
                    value={filters.maxBedrooms}
                    onChange={(e) =>
                        update('maxBedrooms', e.target.value)}
                    className="h-9 text-sm"
                    min={1}
                    max={10}
                />

                {/* Furnished */}
                <Select
                    value={filters.furnishedStatus || 'all'}
                    onValueChange={(v) =>
                        update('furnishedStatus', v ?? 'all')}
                >
                    <SelectTrigger className="h-9 text-sm">
                        <SelectValue placeholder="التأثيث" />
                    </SelectTrigger>
                    <SelectContent>
                        <SelectItem value="all">الكل</SelectItem>
                        <SelectItem value="FullyFurnished">مفروش</SelectItem>
                        <SelectItem value="Unfurnished">غير مفروش</SelectItem>
                        <SelectItem value="SemiFurnished">نصف مفروش</SelectItem>
                    </SelectContent>
                </Select>
            </div>

            {/* Clear filters */}
            {hasFilters && (
                <div className="flex justify-end mt-3">
                    <Button
                        variant="ghost"
                        size="sm"
                        onClick={onClear}
                        className="text-gray-400 hover:text-gray-600 h-8"
                    >
                        <X className="w-3.5 h-3.5 ms-1" />
                        مسح الفلاتر
                    </Button>
                </div>
            )}
        </div>
    )
}