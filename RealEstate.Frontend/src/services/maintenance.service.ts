import api from '@/lib/axios'
import { ApiResponse, PagedResult } from '@/types/api.types'
import {
    MaintenanceCategoryKey, MaintenanceDetail, MaintenanceListItem,
    MaintenancePriorityKey, MediaStageKey
} from '@/types/maintenance.types'

interface MaintenanceFilters {
    page?:         number
    pageSize?:     number
    status?:       string
    category?:     string
    priority?:     string
    assignedToId?: string
    propertyId?:   string
}

export const maintenanceService = {
    getRequests: async (filters: MaintenanceFilters = {}) => {
        const params = new URLSearchParams()
        Object.entries(filters).forEach(([key, value]) => {
            if (value !== undefined && value !== '')
                params.append(key, String(value))
        })
        const res = await api.get<ApiResponse<PagedResult<MaintenanceListItem>>>(
            `/api/maintenance?${params}`)
        return res.data
    },

    getById: async (id: string) => {
        const res = await api.get<ApiResponse<MaintenanceDetail>>(`/api/maintenance/${id}`)
        return res.data
    },

    create: async (data: {
        title:        string
        description?: string
        category:     MaintenanceCategoryKey
        priority:     MaintenancePriorityKey
        propertyId?:  string
        clientId?:    string
    }) => {
        const res = await api.post<ApiResponse<string>>('/api/maintenance', data)
        return res.data
    },

    // the backend reads the id from the body for these two
    assign: async (id: string, assignedToId: string) => {
        const res = await api.patch<ApiResponse<boolean>>(
            `/api/maintenance/${id}/assign`, { id, assignedToId })
        return res.data
    },

    resolve: async (id: string, data: {
        resolutionNotes: string
        cost?:           number
        contractorName?: string
        contractorPhone?: string
    }) => {
        const res = await api.patch<ApiResponse<boolean>>(
            `/api/maintenance/${id}/resolve`, { id, ...data })
        return res.data
    },

    // this one takes the id from the route
    cancel: async (id: string) => {
        const res = await api.patch<ApiResponse<boolean>>(`/api/maintenance/${id}/cancel`)
        return res.data
    },

    uploadMedia: async (requestId: string, file: File, stage: MediaStageKey) => {
        const form = new FormData()
        form.append('maintenanceRequestId', requestId)
        form.append('stage', stage)
        form.append('file', file)

        // the instance defaults to a JSON Content-Type, which makes Axios serialize FormData
        // as JSON; naming multipart here lets the browser add the boundary
        const res = await api.post<ApiResponse<string>>(
            `/api/maintenance/${requestId}/media`, form,
            { headers: { 'Content-Type': 'multipart/form-data' } })
        return res.data
    },

    deleteMedia: async (mediaId: string) => {
        const res = await api.delete<ApiResponse<boolean>>(`/api/maintenance/media/${mediaId}`)
        return res.data
    }
}