export const instant = false

import { PageHeader } from '@/components/layout/PageHeader'
import { StatsCards } from '@/components/dashboard/StatsCards'
import { FeaturedProperties } from '@/components/dashboard/FeaturedProperties'
import { TodayAppointments } from '@/components/dashboard/TodayAppointments'
import type { Metadata } from 'next'

export const metadata: Metadata = {
    title: 'لوحة التحكم — عقاري'
}

export default function DashboardPage() {
    return (
        <div className="space-y-6">
            <PageHeader
                title="لوحة التحكم"
                description="مرحباً بك في نظام إدارة العقارات"
            />

            {/* ── Stats Cards ───────────────────── */}
            <StatsCards />

            {/* ── Two column grid ───────────────── */}
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                <TodayAppointments />
                <FeaturedProperties />
            </div>
        </div>
    )
}