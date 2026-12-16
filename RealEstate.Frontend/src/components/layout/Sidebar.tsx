'use client'

import { useState } from 'react'
import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { cn } from '@/lib/utils'
import { ChevronDown, ChevronLeft, LogOut, X } from 'lucide-react'
import { useAuthStore } from '@/stores/auth.store'
import { getNavItems, NavItem } from '@/constants/navigation'
import { authService } from '@/services/auth.service'
import { useRouter } from 'next/navigation'
import { toast } from 'sonner'
import { ROUTES } from '@/constants/routes'
import { UserRoleLabels } from '@/constants/enums'
import { Button } from '@/components/ui/button'

interface SidebarProps {
    isOpen:   boolean
    onClose:  () => void
}

export function Sidebar({ isOpen, onClose }: SidebarProps) {
    const pathname  = usePathname()
    const router    = useRouter()
    const { user, clearUser } = useAuthStore()
    const navItems  = user ? getNavItems(user.role) : []

   const [expandedItems, setExpandedItems] = useState<string[]>(
    pathname.includes('/properties') ? [ROUTES.PROPERTIES] : []
)

    const toggleExpand = (href: string) => {
        setExpandedItems(prev =>
            prev.includes(href)
                ? prev.filter(h => h !== href)
                : [...prev, href])
    }

    const handleLogout = async () => {
        try {
            await authService.logout()
            clearUser()
            router.push(ROUTES.LOGIN)
        }
        catch {
            clearUser()
            router.push(ROUTES.LOGIN)
        }
        toast.success('تم تسجيل الخروج بنجاح')
    }

   const isActive = (href: string) =>
    href === ROUTES.DASHBOARD
        ? pathname === ROUTES.DASHBOARD
        : pathname.startsWith(href)
    return (
        <>
            {/* ── Mobile Overlay ─────────────────── */}
            {isOpen && (
                <div
                    className="fixed inset-0 bg-black/50 z-40 lg:hidden"
                    onClick={onClose}
                />
            )}

            {/* ── Sidebar ────────────────────────── */}
            <aside className={cn(
                'fixed top-0 right-0 h-full z-50 flex flex-col',
                'bg-white border-l border-gray-100 shadow-xl',
                'w-[260px] transition-transform duration-300',
                'lg:translate-x-0 lg:shadow-none',
                isOpen
                    ? 'translate-x-0'
                    : 'translate-x-full lg:translate-x-0'
            )}>
                {/* ── Logo ───────────────────────── */}
                <div className="flex items-center justify-between p-5 border-b border-gray-100">
                    <Link href={ROUTES.DASHBOARD}
                        className="flex items-center gap-3">
                        <div className="w-9 h-9 bg-primary rounded-xl flex items-center justify-center">
                            <span className="text-xl">🏢</span>
                        </div>
                        <div>
                            <p className="font-bold text-gray-900 text-sm">
                                عقاري
                            </p>
                            <p className="text-xs text-gray-400">
                                إدارة العقارات
                            </p>
                        </div>
                    </Link>
                    <button
                        onClick={onClose}
                        className="lg:hidden p-1 rounded-lg hover:bg-gray-100"
                    >
                        <X className="w-5 h-5 text-gray-500" />
                    </button>
                </div>

                {/* ── Navigation ─────────────────── */}
                <nav className="flex-1 overflow-y-auto p-3 space-y-0.5">
                    {navItems.map((item) => (
                        <NavItemComponent
                            key={item.href}
                            item={item}
                            isActive={isActive}
                            expandedItems={expandedItems}
                            toggleExpand={toggleExpand}
                            onClose={onClose}
                        />
                    ))}
                </nav>

                {/* ── User Profile ───────────────── */}
                <div className="p-3 border-t border-gray-100">
                    <div className="flex items-center gap-3 p-3 rounded-xl bg-gray-50">
                        {/* Avatar */}
                        <div className="w-9 h-9 rounded-full bg-primary/10 flex items-center justify-center flex-shrink-0">
                            <span className="text-sm font-semibold text-primary">
                                {user?.fullName.charAt(0)}
                            </span>
                        </div>

                        {/* Info */}
                        <div className="flex-1 min-w-0">
                            <p className="text-sm font-medium text-gray-900 truncate">
                                {user?.fullName}
                            </p>
                            <p className="text-xs text-gray-400">
                                {UserRoleLabels[user?.role ?? ''] ?? user?.role}
                            </p>
                        </div>

                        {/* Logout */}
                        <button
                            onClick={handleLogout}
                            className="p-1.5 rounded-lg hover:bg-red-50 text-gray-400 hover:text-red-500 transition-colors"
                            title="تسجيل الخروج"
                        >
                            <LogOut className="w-4 h-4" />
                        </button>
                    </div>
                </div>
            </aside>
        </>
    )
}

// ── Single Nav Item ─────────────────────────────────
function NavItemComponent({
    item,
    isActive,
    expandedItems,
    toggleExpand,
    onClose
}: {
    item:           NavItem
    isActive:       (href: string) => boolean
    expandedItems:  string[]
    toggleExpand:   (href: string) => void
    onClose:        () => void
}) {
    const hasChildren = item.children && item.children.length > 0
    const active      = isActive(item.href)
    const expanded    = expandedItems.includes(item.href)

    if (hasChildren) {
        return (
            <div>
                <button
                    onClick={() => toggleExpand(item.href)}
                    className={cn(
                        'w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm transition-colors',
                        active
                            ? 'bg-primary/10 text-primary font-medium'
                            : 'text-gray-600 hover:bg-gray-100 hover:text-gray-900'
                    )}
                >
                    <item.icon className="w-4 h-4 flex-shrink-0" />
                    <span className="flex-1 text-right">{item.label}</span>
                    <ChevronDown className={cn(
                        'w-4 h-4 transition-transform',
                        expanded && 'rotate-180'
                    )} />
                </button>

                {/* Children */}
                {expanded && (
                    <div className="me-4 mt-0.5 border-e-2 border-gray-100 pe-2 space-y-0.5">
                        {item.children!.map(child => (
                            <Link
                                key={child.href}
                                href={child.href}
                                onClick={onClose}
                                className={cn(
                                    'flex items-center gap-3 px-3 py-2 rounded-lg text-sm transition-colors',
                                    isActive(child.href)
                                        ? 'text-primary font-medium bg-primary/5'
                                        : 'text-gray-500 hover:text-gray-900 hover:bg-gray-50'
                                )}
                            >
                                <child.icon className="w-3.5 h-3.5 flex-shrink-0" />
                                {child.label}
                            </Link>
                        ))}
                    </div>
                )}
            </div>
        )
    }

    return (
        <Link
            href={item.href}
            onClick={onClose}
            className={cn(
                'flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm transition-colors',
                active
                    ? 'bg-primary/10 text-primary font-medium'
                    : 'text-gray-600 hover:bg-gray-100 hover:text-gray-900'
            )}
        >
            <item.icon className="w-4 h-4 flex-shrink-0" />
            <span className="flex-1 text-right">{item.label}</span>
            {item.badge && (
                <span className="bg-primary text-white text-xs px-1.5 py-0.5 rounded-full">
                    {item.badge}
                </span>
            )}
        </Link>
    )
}