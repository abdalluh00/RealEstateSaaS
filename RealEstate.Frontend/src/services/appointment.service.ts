import api from '@/lib/axios'
import { ApiResponse, PagedResult } from '@/types/api.types'
import {
    AppointmentDetail, AppointmentListItem, AppointmentResultKey
} from '@/types/appointment.types'

interface AppointmentFilters {
    page?:       number
    pageSize?:   number
    status?:     string
    agentId?:    string
    clientId?:   string
    propertyId?: string
    from?:       string
    to?:         string
    ascending?:  boolean
}

export const appointmentService = {
    getAppointments: async (filters: AppointmentFilters = {}) => {
        const params = new URLSearchParams()
        Object.entries(filters).forEach(([key, value]) => {
            if (value !== undefined && value !== '')
                params.append(key, String(value))
        })
        const res = await api.get<ApiResponse<PagedResult<AppointmentListItem>>>(
            `/api/appointments?${params}`)
        return res.data
    },

    getAppointmentById: async (id: string) => {
        const res = await api.get<ApiResponse<AppointmentDetail>>(
            `/api/appointments/${id}`)
        return res.data
    },

    confirm: async (id: string) => {
        const res = await api.patch<ApiResponse<boolean>>(
            `/api/appointments/${id}/confirm`)
        return res.data
    },

    // PATCH bodies carry the id too: the backend reads it from the body
    cancel: async (id: string, cancellationReason: string) => {
        const res = await api.patch<ApiResponse<boolean>>(
            `/api/appointments/${id}/cancel`, { id, cancellationReason })
        return res.data
    },

    complete: async (id: string, data: {
        actualVisitAt: string
        result:        AppointmentResultKey
        feedback?:     string
    }) => {
        const res = await api.patch<ApiResponse<boolean>>(
            `/api/appointments/${id}/complete`, { id, ...data })
        return res.data
    },

    markNoShow: async (id: string) => {
        const res = await api.patch<ApiResponse<boolean>>(
            `/api/appointments/${id}/no-show`)
        return res.data
    },

    createAppointment: async (data: {
    propertyId:       string
    clientId:         string
    agentId:          string
    scheduledAt:      string
    durationMinutes:  number
    notes?:           string
}) => {
    const res = await api.post<ApiResponse<string>>('/api/appointments', data)
    return res.data
},
}