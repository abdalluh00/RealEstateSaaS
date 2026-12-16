import { ChequeStatusKey } from '@/types/cheque.types'

export const CHEQUE_STATUS_STYLES: Record<ChequeStatusKey, string> = {
    Pending:   'bg-yellow-100 text-yellow-800',
    Deposited: 'bg-blue-100 text-blue-800',
    Cleared:   'bg-green-100 text-green-800',
    Bounced:   'bg-red-100 text-red-800',
    Cancelled: 'bg-gray-100 text-gray-600'
}

// suggestions only: the field stays free text
export const SAUDI_BANKS = [
    'مصرف الراجحي', 'البنك الأهلي السعودي', 'بنك الرياض', 'البنك السعودي الأول',
    'البنك العربي الوطني', 'بنك البلاد', 'بنك الجزيرة', 'مصرف الإنماء',
    'البنك السعودي الفرنسي'
]