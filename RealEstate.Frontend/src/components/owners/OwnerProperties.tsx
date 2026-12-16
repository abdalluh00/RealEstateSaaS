'use client'

import { useState } from 'react'
import { useQuery } from '@tanstack/react-query'
import Link from 'next/link'
import { Building2, MapPin } from 'lucide-react'
import { StatusBadge } from '@/components/common/StatusBadge'
import { EmptyState } from '@/components/common/EmptyState'
import { Pagination } from '@/components/common/Pagination'
import { SkeletonCard } from '@/components/common/LoadingSpinner'
import { ownerService } from '@/services/owner.service'
import { PropertyTypeIcons } from '@/constants/enums'
import { ROUTES } from '@/constants/routes'

export function OwnerProperties({ ownerId }: { ownerId: string }) {
    const [page, setPage] = useState(1)

    const { data, isLoading } = useQuery({
        queryKey: ['owner-properties', ownerId, page],
        queryFn:  () => ownerService.getOwnerProperties(ownerId, page)
    })

    const items      = data?.data?.items ?? []
    const totalPages = data?.data?.totalPages ?? 1

    return (
        <div className="bg-white rounded-2xl shadow-sm border border-gray-100 overflow-hidden">
            <div className="p-4 border-b border-gray-100">
                <h2 className="font-semibold text-gray-900">عقارات المالك</h2>
            </div>

            {isLoading ? (
                <div className="p-4 space-y-3">
                    {Array.from({ length: 3 }).map((_, i) => <SkeletonCard key={i} />)}
                </div>
            ) : items.length === 0 ? (
                <EmptyState
                    icon={Building2}
                    title="لا توجد عقارات"
                    description="لا يملك هذا المالك أي عقارات بعد"
                />
            ) : (
                <div className="divide-y divide-gray-50">
                    {items.map((p) => {
                        const body = (
                            <div className="flex items-center gap-3 p-4">
                                <div className="w-10 h-10 bg-primary-50 rounded-xl flex items-center justify-center text-lg flex-shrink-0">
                                    {PropertyTypeIcons[p.type] ?? '🏠'}
                                </div>
                                <div className="flex-1 min-w-0">
                                    <p className="text-sm font-medium text-gray-900 truncate">{p.title}</p>
                                    <p className="flex items-center gap-1 text-xs text-gray-400 mt-0.5">
                                        <MapPin className="w-3 h-3" />{p.city}، {p.district}
                                    </p>
                                </div>
                                <div className="text-end flex-shrink-0">
                                    <p className="text-sm font-bold text-gray-900">
                                        {p.price.toLocaleString('ar-SA')}
                                        <span className="text-xs font-normal text-gray-400 ms-1">ر.س</span>
                                    </p>
                                    <StatusBadge status={p.status} type="property" className="mt-1" />
                                </div>
                            </div>
                        )

                        // only apartments have a detail page so far; other types render unlinked
                        return p.type === 'شقة' ? (
                            <Link key={p.id} href={`${ROUTES.APARTMENTS}/${p.id}`}
                                  className="block hover:bg-gray-50 transition-colors">
                                {body}
                            </Link>
                        ) : (
                            <div key={p.id}>{body}</div>
                        )
                    })}
                </div>
            )}

            <div className="px-4 pb-4">
                <Pagination page={page} totalPages={totalPages}
                            onPageChange={setPage} isLoading={isLoading} />
            </div>
        </div>
    )
}