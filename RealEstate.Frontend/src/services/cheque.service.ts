import api from '@/lib/axios'
import { ApiResponse } from '@/types/api.types'
import { ChequeItem, ChequePayload } from '@/types/cheque.types'

export const chequeService = {
    getByContract: async (contractId: string) => {
        const res = await api.get<ApiResponse<ChequeItem[]>>(
            `/api/cheques/contract/${contractId}`)
        return res.data
    },

    add: async (data: ChequePayload) => {
        const res = await api.post<ApiResponse<string>>('/api/cheques', data)
        return res.data
    },

    // these two take the id from the route
    deposit: async (id: string) => {
        const res = await api.patch<ApiResponse<boolean>>(`/api/cheques/${id}/deposit`)
        return res.data
    },
    clear: async (id: string) => {
        const res = await api.patch<ApiResponse<boolean>>(`/api/cheques/${id}/clear`)
        return res.data
    },

    // these three read the id from the body
    bounce: async (id: string, bounceReason: string) => {
        const res = await api.patch<ApiResponse<boolean>>(
            `/api/cheques/${id}/bounce`, { id, bounceReason })
        return res.data
    },
    replace: async (id: string, data: {
        newChequeNumber: string
        newBankName:     string
        newDueDate:      string
        notes?:          string
    }) => {
        const res = await api.post<ApiResponse<string>>(
            `/api/cheques/${id}/replace`, { id, ...data })
        return res.data
    },
    cancel: async (id: string, notes?: string) => {
        const res = await api.patch<ApiResponse<boolean>>(
            `/api/cheques/${id}/cancel`, { id, notes })
        return res.data
    }
}