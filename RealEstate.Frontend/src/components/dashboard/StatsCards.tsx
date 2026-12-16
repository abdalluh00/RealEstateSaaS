'use client'

import { useQuery } from '@tanstack/react-query'
import {
    Building2,
    FileText,
    Users,
    Calendar,
    TrendingUp,
    AlertCircle
} from 'lucide-react'
import { cn } from '@/lib/utils'
import { SkeletonCard } from '@/components/common/LoadingSpinner'
import api from '@/lib/axios'
import { ApiResponse } from '@/types/api.types'

interface DashboardStats {
    totalProperties: number
    available:       number
    rented:          number
    sold:            number
    reserved:        number
    featured:        number
    published:       number
}

export function StatsCards() {
    const { data, isLoading } = useQuery({
        queryKey: ['dashboard-stats'],
        queryFn:  async () => {
            const res = await api.get<ApiResponse<DashboardStats>>(
                '/api/properties/dashboard')
            return res.data.data
        }
    })

    const cards = [
        {
            label:   'إجمالي العقارات',
            value:   data?.totalProperties ?? 0,
            icon:    Building2,
            color:   'bg-blue-50 text-blue-600',
            trend:   null
        },
        {
            label:   'متاح',
            value:   data?.available ?? 0,
            icon:    TrendingUp,
            color:   'bg-green-50 text-green-600',
            trend:   null
        },
        {
            label:   'مؤجر',
            value:   data?.rented ?? 0,
            icon:    FileText,
            color:   'bg-primary/10 text-primary',
            trend:   null
        },
        {
            label:   'محجوز',
            value:   data?.reserved ?? 0,
            icon:    AlertCircle,
            color:   'bg-yellow-50 text-yellow-600',
            trend:   null
        }
    ]

    if (isLoading) {
        return (
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
                {Array.from({ length: 4 }).map((_, i) => (
                    <SkeletonCard key={i} />
                ))}
            </div>
        )
    }

    return (
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
            {cards.map((card, i) => (
                <div
                    key={i}
                    className="bg-white rounded-2xl p-4 shadow-sm border border-gray-100 card-hover"
                >
                    <div className="flex items-start justify-between mb-3">
                        <div className={cn(
                            'w-10 h-10 rounded-xl flex items-center justify-center',
                            card.color
                        )}>
                            <card.icon className="w-5 h-5" />
                        </div>
                    </div>
                    <p className="text-2xl font-bold text-gray-900">
                        {card.value.toLocaleString('ar-SA')}
                    </p>
                    <p className="text-sm text-gray-500 mt-1">
                        {card.label}
                    </p>
                </div>
            ))}
        </div>
    )
}