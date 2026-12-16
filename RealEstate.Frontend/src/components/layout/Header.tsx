'use client'

import { Menu, Bell, Search } from 'lucide-react'
import { useAuthStore } from '@/stores/auth.store'
import { UserRoleLabels } from '@/constants/enums'
import { Button } from '@/components/ui/button'
import { cn } from '@/lib/utils'

interface HeaderProps {
    onMenuOpen: () => void
    title?:     string
}

export function Header({ onMenuOpen, title }: HeaderProps) {
    const user = useAuthStore((s) => s.user)
    return (
        <header className="sticky top-0 z-30 bg-white border-b border-gray-100 px-4 lg:px-6 h-16 flex items-center gap-4">

            {/* ── Mobile menu button ─────────────── */}
            <button
                onClick={onMenuOpen}
                className="lg:hidden p-2 rounded-xl hover:bg-gray-100 text-gray-500"
            >
                <Menu className="w-5 h-5" />
            </button>

            {/* ── Page title ─────────────────────── */}
            {title && (
                <h1 className="text-lg font-semibold text-gray-900 hidden sm:block">
                    {title}
                </h1>
            )}

            {/* ── Spacer ─────────────────────────── */}
            <div className="flex-1" />

            {/* ── Search ─────────────────────────── */}
            <button className="p-2 rounded-xl hover:bg-gray-100 text-gray-500 hidden sm:flex">
                <Search className="w-5 h-5" />
            </button>

            {/* ── Notifications ──────────────────── */}
            <button className="relative p-2 rounded-xl hover:bg-gray-100 text-gray-500">
                <Bell className="w-5 h-5" />
                {/* Unread indicator */}
                <span className="absolute top-1.5 end-1.5 w-2 h-2 bg-red-500 rounded-full" />
            </button>

            {/* ── User chip ──────────────────────── */}
            <div className="flex items-center gap-2.5 ps-3 border-s border-gray-100">
                <div className="text-right hidden sm:block">
                    <p className="text-sm font-medium text-gray-900 leading-none">
                        {user?.fullName}
                    </p>
                    <p className="text-xs text-gray-400 mt-0.5">
                        {UserRoleLabels[user?.role ?? ''] ?? user?.role}
                    </p>
                </div>
                <div className="w-9 h-9 rounded-full bg-primary/10 flex items-center justify-center flex-shrink-0">
                    <span className="text-sm font-semibold text-primary">
                        {user?.fullName.charAt(0)}
                    </span>
                </div>
            </div>
        </header>
    )
}