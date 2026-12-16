import api from '@/lib/axios'
import { ApiResponse, PagedResult } from '@/types/api.types'
import { ContractDetail, ContractListItem, ContractPayload, SchedulePreviewItem, PaymentCycleKey } from '@/types/contract.types'

interface ContractFilters {
    page?:         number
    pageSize?:     number
    status?:       string
    contractType?: string
    agentId?:      string
    clientId?:     string
    propertyId?:   string
    dateFrom?:     string
    dateTo?:       string
}

export const contractService = {
    getContracts: async (filters: ContractFilters = {}) => {
        const params = new URLSearchParams()
        Object.entries(filters).forEach(([key, value]) => {
            if (value !== undefined && value !== '')
                params.append(key, String(value))
        })
        const res = await api.get<ApiResponse<PagedResult<ContractListItem>>>(
            `/api/contracts?${params}`)
        return res.data
    },

    getContractById: async (id: string) => {
        const res = await api.get<ApiResponse<ContractDetail>>(`/api/contracts/${id}`)
        return res.data
    },

    // the backend reads the id from the body for these two
    cancel: async (id: string, cancellationReason: string) => {
        const res = await api.patch<ApiResponse<boolean>>(
            `/api/contracts/${id}/cancel`, { id, cancellationReason })
        return res.data
    },

    renew: async (id: string, data: {
        newStartDate: string
        newEndDate:   string
        newAmount:    number
        notes?:       string
    }) => {
        const res = await api.post<ApiResponse<string>>(
            `/api/contracts/${id}/renew`, { id, ...data })
        return res.data
    },

    // this action takes the id from the route
    markCommissionPaid: async (id: string) => {
        const res = await api.patch<ApiResponse<boolean>>(
            `/api/contracts/${id}/commission-paid`)
        return res.data
    },
    createContract: async (data: ContractPayload) => {
    const res = await api.post<ApiResponse<string>>('/api/contracts', data)
    return res.data
},

previewSchedule: async (data: {
    amount:       number
    paymentCycle: PaymentCycleKey
    startDate:    string
    endDate:      string
}) => {
    const res = await api.post<ApiResponse<SchedulePreviewItem[]>>(
        '/api/contracts/preview-schedule', data)
    return res.data
},
}