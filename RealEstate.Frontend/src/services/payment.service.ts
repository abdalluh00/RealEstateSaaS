import api from '@/lib/axios'
import { ApiResponse } from '@/types/api.types'
import { PaymentItem, PaymentMethodKey, PaymentSummary } from '@/types/contract.types'

export const paymentService = {
    getByContract: async (contractId: string) => {
        const res = await api.get<ApiResponse<PaymentItem[]>>(
            `/api/payments/contract/${contractId}`)
        return res.data
    },

    getSummary: async (contractId: string) => {
        const res = await api.get<ApiResponse<PaymentSummary>>(
            `/api/payments/contract/${contractId}/summary`)
        return res.data
    },

    markPaid: async (id: string, data: {
        paidDate:      string
        paymentMethod: PaymentMethodKey
        reference?:    string
        notes?:        string
    }) => {
        const res = await api.patch<ApiResponse<boolean>>(
            `/api/payments/${id}/paid`, { id, ...data })
        return res.data
    },

    cancel: async (id: string) => {
        const res = await api.patch<ApiResponse<boolean>>(
            `/api/payments/${id}/cancel`, { id })
        return res.data
    }
}