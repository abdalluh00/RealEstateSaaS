
'use client'

import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { cn } from '@/lib/utils'
import {
    LayoutDashboard,
    Building2,
    Calendar,
    Users,
    MoreHorizontal
} from 'lucide-react'
import { ROUTES } from '@/constants/routes'

interface MobileNavProps {
    onMenuOpen: () => void
}

const BOTTOM_NAV = [
    {
        label: 'الرئيسية',
        href: ROUTES.DASHBOARD,
        icon: LayoutDashboard
    },
    {
        label: 'العقارات',
        href: ROUTES.PROPERTIES,
        icon: Building2
    },
    {
        label: 'المواعيد',
        href: ROUTES.APPOINTMENTS,
        icon: Calendar
    },
    {
        label: 'العملاء',
        href: ROUTES.CLIENTS,
        icon: Users
    }
]

export function MobileNav({ onMenuOpen }: MobileNavProps) {
    const pathname = usePathname()

   const isActive = (href: string) =>
    href === ROUTES.DASHBOARD
        ? pathname === ROUTES.DASHBOARD
        : pathname.startsWith(href)
    return (
        <nav className="fixed bottom-0 inset-x-0 z-30 lg:hidden bg-white border-t border-gray-100 safe-area-bottom">
            <div className="flex items-center">
                {BOTTOM_NAV.map((item) => (
                    <Link
                        key={item.href}
                        href={item.href}
                        className={cn(
                            'flex-1 flex flex-col items-center gap-1 py-3 text-xs transition-colors',
                            isActive(item.href)
                                ? 'text-primary'
                                : 'text-gray-400'
                        )}
                    >
                        <item.icon
                            className={cn(
                                'w-5 h-5',
                                isActive(item.href) && 'stroke-[2.5]'
                            )}
                        />
                        <span className="font-medium">
                            {item.label}
                        </span>
                    </Link>
                ))}

                <button
                    type="button"
                    onClick={onMenuOpen}
                    className="flex-1 flex flex-col items-center gap-1 py-3 text-xs text-gray-400"
                >
                    <MoreHorizontal className="w-5 h-5" />
                    <span className="font-medium">المزيد</span>
                </button>
            </div>
        </nav>
    )
}
