import { cn } from '@/lib/utils'

type BadgeType = 'property' | 'appointment' | 'contract' | 'lead' | 'payment'

interface StatusBadgeProps {
    status:     string   // already localized by the API
    type:       BadgeType
    className?: string
}

const GREEN  = 'bg-green-100 text-green-800'
const BLUE   = 'bg-blue-100 text-blue-800'
const YELLOW = 'bg-yellow-100 text-yellow-800'
const RED    = 'bg-red-100 text-red-800'
const GRAY   = 'bg-gray-100 text-gray-600'
const PURPLE = 'bg-purple-100 text-purple-800'

// Keys are the Arabic strings the backend returns via ToArabicString()
const colorMaps: Record<BadgeType, Record<string, string>> = {
    property: {
        'متاح': GREEN, 'مؤجر': BLUE, 'مباع': GRAY, 'محجوز': YELLOW
    },
    appointment: {
        'قيد الانتظار': YELLOW, 'مؤكد': BLUE, 'تم': GREEN,
        'ملغى': RED, 'لم يحضر': GRAY
    },
    contract: {
        'نشط': GREEN, 'منتهي': GRAY, 'ملغى': RED, 'مجدد': BLUE
    },
    lead: {
        'عميل محتمل': PURPLE, 'عميل متوقع': BLUE,
        'عميل نشط': GREEN, 'عميل غير نشط': GRAY
    },

    payment: {
    'قيد الانتظار': YELLOW, 'تم الدفع': GREEN, 'متأخر': RED, 'ملغى': GRAY
}
}

export function StatusBadge({ status, type, className }: StatusBadgeProps) {
    return (
        <span className={cn(
            'status-badge',
            colorMaps[type][status] ?? GRAY,
            className
        )}>
            {status}
        </span>
    )
}