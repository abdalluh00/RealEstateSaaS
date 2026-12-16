import {
    LayoutDashboard,
    Building2,
    FileText,
    CreditCard,
    CheckSquare,
    Calendar,
    Wrench,
    Users,
    UserCheck,
    Settings,
    ChevronDown,
    Home,
    Warehouse,
    TreePine,
    Briefcase,
    ShieldCheck
} from 'lucide-react'
import { ROUTES } from './routes'
import { UserRole } from '@/types/auth.types'

export interface NavItem {
    label:    string
    href:     string
    icon:     React.ElementType
    badge?:   string
    children?: NavItem[]
    roles:    UserRole[]
}

export const NAV_ITEMS: NavItem[] = [
    {
        label: 'لوحة التحكم',
        href:  ROUTES.DASHBOARD,
        icon:  LayoutDashboard,
        roles: ['Owner', 'Admin', 'Agent', 'Viewer']
    },
    {
        label: 'العقارات',
        href:  ROUTES.PROPERTIES,
        icon:  Building2,
        roles: ['Owner', 'Admin', 'Agent', 'Viewer'],
        children: [
            {
                label: 'الشقق',
                href:  ROUTES.APARTMENTS,
                icon:  Home,
                roles: ['Owner', 'Admin', 'Agent', 'Viewer']
            },
            {
                label: 'الفلل',
                href:  ROUTES.VILLAS,
                icon:  Home,
                roles: ['Owner', 'Admin', 'Agent', 'Viewer']
            },
            {
                label: 'المكاتب',
                href:  ROUTES.OFFICES,
                icon:  Briefcase,
                roles: ['Owner', 'Admin', 'Agent', 'Viewer']
            },
            {
                label: 'المستودعات',
                href:  ROUTES.WAREHOUSES,
                icon:  Warehouse,
                roles: ['Owner', 'Admin', 'Agent', 'Viewer']
            },
            {
                label: 'الأراضي',
                href:  ROUTES.LANDS,
                icon:  TreePine,
                roles: ['Owner', 'Admin', 'Agent', 'Viewer']
            },
            {
                label: 'العمائر',
                href:  ROUTES.BUILDINGS,
                icon:  Building2,
                roles: ['Owner', 'Admin', 'Agent', 'Viewer']
            },
            {
    label: 'سجل النشاط',
    href: ROUTES.AUDIT,
    icon: ShieldCheck,
    roles: ['Owner']
},
        ]
    },
    {
        label: 'العقود',
        href:  ROUTES.CONTRACTS,
        icon:  FileText,
        roles: ['Owner', 'Admin', 'Agent']
    },
    {
        label: 'الدفعات',
        href:  ROUTES.PAYMENTS,
        icon:  CreditCard,
        roles: ['Owner', 'Admin']
    },
    {
        label: 'الشيكات',
        href:  ROUTES.CHEQUES,
        icon:  CheckSquare,
        roles: ['Owner', 'Admin']
    },
    {
        label: 'المواعيد',
        href:  ROUTES.APPOINTMENTS,
        icon:  Calendar,
        roles: ['Owner', 'Admin', 'Agent']
    },
    {
        label: 'الصيانة',
        href:  ROUTES.MAINTENANCE,
        icon:  Wrench,
        roles: ['Owner', 'Admin', 'Agent']
    },
    {
        label: 'الملاك',
        href:  ROUTES.OWNERS,
        icon:  UserCheck,
        roles: ['Owner', 'Admin', 'Agent']
    },
    {
        label: 'العملاء',
        href:  ROUTES.CLIENTS,
        icon:  Users,
        roles: ['Owner', 'Admin', 'Agent']
    },
    {
        label: 'المستخدمون',
        href:  ROUTES.USERS,
        icon:  Users,
        roles: ['Owner', 'Admin']
    },
    {
        label: 'الإعدادات',
        href:  ROUTES.SETTINGS,
        icon:  Settings,
        roles: ['Owner']
    }
]

// Filter nav items by role
export function getNavItems(role: UserRole): NavItem[] {
    return NAV_ITEMS.filter(item =>
        item.roles.includes(role))
}