'use client'

import { useQuery } from '@tanstack/react-query'
import Link from 'next/link'
import { Calendar, Clock, MapPin } from 'lucide-react'
import { StatusBadge } from '@/components/common/StatusBadge'
import { EmptyState } from '@/components/common/EmptyState'
import { SkeletonCard } from '@/components/common/LoadingSpinner'
import { appointmentService } from '@/services/appointment.service'
import { usePermissions } from '@/hooks/usePermissions'
import {
    dayEndParam, dayStartParam, formatTime, parseApiDate, todayStr
} from '@/lib/dates'
import { ROUTES } from '@/constants/routes'

export function TodayAppointments() {
    const { user, isAgent, canWrite } = usePermissions()
    const day = todayStr()

    const { data, isLoading } = useQuery({
        queryKey: ['today-appointments', day, isAgent ? user?.userId : 'all'],
        queryFn: async () => {
            const res = await appointmentService.getAppointments({
                from: dayStartParam(day),
                to: dayEndParam(day),
                agentId: isAgent ? user?.userId : undefined,
                ascending: true,
                pageSize: 20
            })

            return (res.data?.items ?? []).filter(
                (a) => a.statusKey !== 'Cancelled'
            )
        },
        enabled: !!user && canWrite,
        refetchInterval: 5 * 60 * 1000
    })

    // Hide widget for users without write permission.
    // Keep this AFTER all hooks.
    if (!canWrite) return null

    const items = data ?? []

    return (
        <div className="bg-white rounded-2xl shadow-sm border border-gray-100 overflow-hidden">
            <div className="flex items-center justify-between p-4 border-b border-gray-100">
                <div className="flex items-center gap-2">
                    <Calendar className="w-5 h-5 text-primary-700" />
                    <h2 className="font-semibold text-gray-900">مواعيد اليوم</h2>

                    {items.length > 0 && (
                        <span className="bg-primary-700 text-white text-xs px-2 py-0.5 rounded-full">
                            {items.length.toLocaleString('ar-SA')}
                        </span>
                    )}
                </div>

                <Link
                    href={ROUTES.APPOINTMENTS}
                    className="text-xs text-primary-700 hover:underline"
                >
                    عرض الكل
                </Link>
            </div>

            <div className="divide-y divide-gray-50">
                {isLoading ? (
                    <div className="p-4 space-y-3">
                        {Array.from({ length: 3 }).map((_, i) => (
                            <SkeletonCard key={i} />
                        ))}
                    </div>
                ) : items.length > 0 ? (
                    items.slice(0, 5).map((apt) => (
                        <div
                            key={apt.id}
                            className="p-4 hover:bg-gray-50 transition-colors"
                        >
                            <div className="flex items-start justify-between gap-2 mb-2">
                                <div>
                                    <p className="text-sm font-medium text-gray-900">
                                        {apt.clientName}
                                    </p>
                                    <p className="text-xs text-gray-500 mt-0.5">
                                        {apt.propertyTitle}
                                    </p>
                                </div>

                                <StatusBadge
                                    status={apt.status}
                                    type="appointment"
                                />
                            </div>

                            <div className="flex items-center gap-3 text-xs text-gray-400">
                                <span className="flex items-center gap-1">
                                    <Clock className="w-3 h-3" />
                                    {formatTime(parseApiDate(apt.scheduledAt))}
                                </span>

                                <span className="flex items-center gap-1">
                                    <MapPin className="w-3 h-3" />
                                    {apt.propertyCity}
                                </span>
                            </div>
                        </div>
                    ))
                ) : (
                    <EmptyState
                        icon={Calendar}
                        title="لا توجد مواعيد اليوم"
                        description="لم يتم جدولة أي مواعيد لهذا اليوم"
                    />
                )}
            </div>
        </div>
    )
}