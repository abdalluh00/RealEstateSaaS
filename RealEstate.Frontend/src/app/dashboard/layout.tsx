'use client'

import { useEffect, useState } from 'react'
import { useRouter } from 'next/navigation'

import { Sidebar } from '@/components/layout/Sidebar'
import { Header } from '@/components/layout/Header'
import { MobileNav } from '@/components/layout/MobileNav'
import { useAuthStore } from '@/stores/auth.store'
import { ROUTES } from '@/constants/routes'

export default function DashboardLayout({
    children,
}: {
    children: React.ReactNode
}) {
    const [sidebarOpen, setSidebarOpen] = useState(false)
    const router = useRouter()

    const hasHydrated = useAuthStore((s) => s.hasHydrated)
    const isAuthenticated = useAuthStore((s) => s.isAuthenticated)

    useEffect(() => {
        if (hasHydrated && !isAuthenticated) {
            router.replace(ROUTES.LOGIN)
        }
    }, [hasHydrated, isAuthenticated, router])

    // Wait until persisted authentication state is restored.
    if (!hasHydrated || !isAuthenticated) {
        return null
    }

    return (
        <div className="min-h-screen bg-gray-50">
            <div className="hidden lg:block">
                <Sidebar isOpen={true} onClose={() => {}} />
            </div>

            <div className="lg:hidden">
                <Sidebar
                    isOpen={sidebarOpen}
                    onClose={() => setSidebarOpen(false)}
                />
            </div>

           <div className="min-w-0 lg:ps-65">
                <Header
                    onMenuOpen={() => setSidebarOpen(true)}
                />

                <main className="min-w-0 p-4 pb-24 lg:p-6 lg:pb-6">
                    {children}
                </main>
            </div>

            <MobileNav
                onMenuOpen={() => setSidebarOpen(true)}
            />
        </div>
    )
}