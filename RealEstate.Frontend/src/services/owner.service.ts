import api from '@/lib/axios'
import { ApiResponse, PagedResult } from '@/types/api.types'
import { OwnerDetail, OwnerListItem, OwnerPayload } from '@/types/owner.types'
import { PropertyListItem } from '@/types/property.types'

interface OwnerFilters {
    page?:      number
    pageSize?:  number
    isActive?:  boolean
    ownerType?: string
    search?:    string
}

export const ownerService = {
    getOwners: async (filters: OwnerFilters = {}) => {
        const params = new URLSearchParams()
        Object.entries(filters).forEach(([key, value]) => {
            if (value !== undefined && value !== '')
                params.append(key, String(value))
        })
        const res = await api.get<ApiResponse<PagedResult<OwnerListItem>>>(
            `/api/owners?${params}`)
        return res.data
    },

    deleteOwner: async (id: string) => {
        const res = await api.delete<ApiResponse<boolean>>(`/api/owners/${id}`)
        return res.data
    },

    getOwnerById: async (id: string) => {
    const res = await api.get<ApiResponse<OwnerDetail>>(`/api/owners/${id}`)
    return res.data
},

createOwner: async (data: OwnerPayload) => {
    const res = await api.post<ApiResponse<string>>('/api/owners', data)
    return res.data
},

updateOwner: async (id: string, data: OwnerPayload) => {
    // like apartments: the backend reads Id from the body, not the URL
    const res = await api.put<ApiResponse<boolean>>(
        `/api/owners/${id}`, { ...data, id })
    return res.data
},

getOwnerProperties: async (ownerId: string, page = 1, pageSize = 10) => {
    const res = await api.get<ApiResponse<PagedResult<PropertyListItem>>>(
        `/api/properties/owner/${ownerId}?page=${page}&pageSize=${pageSize}`)
    return res.data
}
}

