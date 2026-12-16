'use client'

import { useQuery } from '@tanstack/react-query'
import {PagedResult} from '@/types/api.types'
import { Building2, MapPin, Star } from 'lucide-react'
import { EmptyState } from '@/components/common/EmptyState'
import { SkeletonCard } from '@/components/common/LoadingSpinner'
import { StatusBadge } from '@/components/common/StatusBadge'
import {
    PropertyTypeIcons,
    PropertyPurposeLabels
} from '@/constants/enums'
import api from '@/lib/axios'
import { ApiResponse } from '@/types/api.types'
import Link from 'next/link'
import { ROUTES } from '@/constants/routes'

interface FeaturedProperty {
    id:             string
    propertyCode:   string
    title:          string
    type:           string
    purpose:        string
    status:         string
    price:          number
    area:           number
    city:           string
    district:       string
    isFeatured:     boolean
}

export function FeaturedProperties() {
    const { data, isLoading } = useQuery({
        queryKey: ['featured-properties'],
      queryFn: async () => {
    const res = await api.get<ApiResponse<PagedResult<FeaturedProperty>>>(
        '/api/properties/featured?page=1&pageSize=5')
    return res.data.data?.items ?? []
}
    })

    return (
        <div className="bg-white rounded-2xl shadow-sm border border-gray-100 overflow-hidden">
            {/* Header */}
            <div className="flex items-center justify-between p-4 border-b border-gray-100">
                <div className="flex items-center gap-2">
                    <Star className="w-5 h-5 text-accent fill-accent" />
                    <h2 className="font-semibold text-gray-900">
                        العقارات المميزة
                    </h2>
                </div>
                <Link
                    href={ROUTES.PROPERTIES}
                    className="text-xs text-primary hover:underline"
                >
                    عرض الكل
                </Link>
            </div>

            {/* Content */}
            <div className="divide-y divide-gray-50">
                {isLoading ? (
                    <div className="p-4 space-y-3">
                        {Array.from({ length: 3 }).map((_, i) => (
                            <SkeletonCard key={i} />
                        ))}
                    </div>
                ) : data && data.length > 0 ? (
                    data.map((property) => (
                        <Link
                            key={property.id}
                            href={`${ROUTES.APARTMENTS}/${property.id}`}
                            className="flex items-center gap-3 p-4 hover:bg-gray-50 transition-colors"
                        >
                            {/* Type icon */}
                            <div className="w-10 h-10 bg-primary/10 rounded-xl flex items-center justify-center flex-shrink-0 text-lg">
                                {PropertyTypeIcons[property.type] ?? '🏠'}
                            </div>

                            {/* Info */}
                            <div className="flex-1 min-w-0">
                                <p className="text-sm font-medium text-gray-900 truncate">
                                    {property.title}
                                </p>
                                <div className="flex items-center gap-2 mt-0.5">
                                    <span className="flex items-center gap-1 text-xs text-gray-400">
                                        <MapPin className="w-3 h-3" />
                                        {property.city}
                                    </span>
                                    <span className="text-xs text-gray-300">•</span>
                                    <span className="text-xs text-gray-400">
                                        {property.area} م²
                                    </span>
                                </div>
                            </div>

                            {/* Price + Status */}
                            <div className="text-right flex-shrink-0">
                                <p className="text-sm font-bold text-gray-900">
                                    {property.price.toLocaleString('ar-SA')}
                                    <span className="text-xs font-normal text-gray-400 me-1">
                                        ر.س
                                    </span>
                                </p>
                                <StatusBadge
                                    status={property.status}
                                    type="property"
                                    className="mt-1"
                                />
                            </div>
                        </Link>
                    ))
                ) : (
                    <EmptyState
                        icon={Building2}
                        title="لا توجد عقارات مميزة"
                        description="لم يتم تحديد أي عقارات كمميزة بعد"
                    />
                )}
            </div>
        </div>
    )
}