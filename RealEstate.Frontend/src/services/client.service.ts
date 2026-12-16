import api from '@/lib/axios'
import { ApiResponse, PagedResult } from '@/types/api.types'
import {
    ClientDetail, ClientListItem, ClientPayload, LeadStatusKey
} from '@/types/client.types'

interface ClientFilters {
    page?:            number
    pageSize?:        number
    leadStatus?:      string
    source?:          string
    isActive?:        boolean
    assignedAgentId?: string
    search?:          string
}

export const clientService = {
    getClients: async (filters: ClientFilters = {}) => {
        const params = new URLSearchParams()
        Object.entries(filters).forEach(([key, value]) => {
            if (value !== undefined && value !== '')
                params.append(key, String(value))
        })
        const res = await api.get<ApiResponse<PagedResult<ClientListItem>>>(
            `/api/clients?${params}`)
        return res.data
    },

    getClientById: async (id: string) => {
        const res = await api.get<ApiResponse<ClientDetail>>(`/api/clients/${id}`)
        return res.data
    },

    createClient: async (data: ClientPayload) => {
        const res = await api.post<ApiResponse<string>>('/api/clients', data)
        return res.data
    },

    // PUT/PATCH bodies carry the id: the backend reads it from the body, not the URL
    updateClient: async (id: string, data: ClientPayload) => {
        const res = await api.put<ApiResponse<boolean>>(
            `/api/clients/${id}`, { ...data, id })
        return res.data
    },

    updateLeadStatus: async (id: string, leadStatus: LeadStatusKey) => {
        const res = await api.patch<ApiResponse<boolean>>(
            `/api/clients/${id}/lead-status`, { id, leadStatus })
        return res.data
    },

    // newAgentId: null unassigns the agent
    reassignAgent: async (id: string, newAgentId: string | null) => {
        const res = await api.patch<ApiResponse<boolean>>(
            `/api/clients/${id}/reassign`, { id, newAgentId })
        return res.data
    },

    deleteClient: async (id: string) => {
        const res = await api.delete<ApiResponse<boolean>>(`/api/clients/${id}`)
        return res.data
    }
}