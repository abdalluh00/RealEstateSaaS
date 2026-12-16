import api from '@/lib/axios'
import { ApiResponse, PagedResult } from '@/types/api.types'
import{PropertyListItem} from  '@/types/property.types'
import{DocumentTypeKey} from '@/constants/property-files'
import {
    ApartmentListItem,
    ApartmentDetail,
    CreateApartmentRequest,
    UpdateApartmentRequest
} from '@/types/property.types'

interface ApartmentFilters {
    page?:            number
    pageSize?:        number
    status?:          string
    purpose?:         string
    minBedrooms?:     number
    maxBedrooms?:     number
    furnishedStatus?: string
}

export const propertyService = {
    // ── Apartments ────────────────────────────────
    getApartments: async (filters: ApartmentFilters = {}) => {
        const params = new URLSearchParams()
        Object.entries(filters).forEach(([key, value]) => {
            if (value !== undefined && value !== '')
                params.append(key, String(value))
        })
        const res = await api.get<ApiResponse<PagedResult<ApartmentListItem>>>(
            `/api/apartments?${params}`)
        return res.data
    },

    getApartmentById: async (id: string) => {
        const res = await api.get<ApiResponse<ApartmentDetail>>(
            `/api/apartments/${id}`)
        return res.data
    },

    createApartment: async (data: CreateApartmentRequest) => {
        const res = await api.post<ApiResponse<string>>(
            '/api/apartments', data)
        return res.data
    },

   updateApartment: async (id: string, data: UpdateApartmentRequest) => {
    // the backend reads Id from the body, not from the URL
    const res = await api.put<ApiResponse<boolean>>(
        `/api/apartments/${id}`, { ...data, id })
    return res.data
},

    deleteApartment: async (id: string) => {
        const res = await api.delete<ApiResponse<boolean>>(
            `/api/apartments/${id}`)
        return res.data
    },

    // ── All properties mixed list ─────────────────
    getAllProperties: async (filters: {
        page?:    number
        pageSize?: number
        status?:  string
        purpose?: string
        city?:    string
    } = {}) => {
        const params = new URLSearchParams()
        Object.entries(filters).forEach(([key, value]) => {
            if (value !== undefined && value !== '')
                params.append(key, String(value))
        })
        const res = await api.get<ApiResponse<PagedResult<ApartmentListItem>>>(
            `/api/properties?${params}`)
        return res.data
    },

   searchProperties: async (
    search: string,
    opts: { purpose?: string; pageSize?: number; anyStatus?: boolean } = {}
) => {
    const params = new URLSearchParams({ page: '1', pageSize: String(opts.pageSize ?? 8) })
    // bookings and contracts need available properties; maintenance concerns rented ones too
    if (!opts.anyStatus) params.append('status', 'Available')
    if (search)          params.append('search', search)
    if (opts.purpose)    params.append('purpose', opts.purpose)
    const res = await api.get<ApiResponse<PagedResult<PropertyListItem>>>(
        `/api/properties?${params}`)
    return res.data
},

// the instance defaults to a JSON Content-Type; naming multipart lets the browser add the boundary
uploadMedia: async (propertyId: string, file: File, sortOrder: number) => {
    const form = new FormData()
    form.append('propertyId', propertyId)
    form.append('sortOrder', String(sortOrder))
    form.append('file', file)
    const res = await api.post<ApiResponse<string>>(
        `/api/properties/${propertyId}/media`, form,
        { headers: { 'Content-Type': 'multipart/form-data' } })
    return res.data
},

setCover: async (propertyId: string, mediaId: string) => {
    const res = await api.patch<ApiResponse<boolean>>(
        `/api/properties/${propertyId}/media/${mediaId}/cover`)
    return res.data
},

deleteMedia: async (propertyId: string, mediaId: string) => {
    const res = await api.delete<ApiResponse<boolean>>(
        `/api/properties/${propertyId}/media/${mediaId}`)
    return res.data
},

uploadDocument: async (propertyId: string, file: File, meta: {
    documentType:    DocumentTypeKey
    documentName:    string
    documentNumber?: string
    issueDate?:      string   // YYYY-MM-DD
    expiryDate?:     string
    notes?:          string
}) => {
    const form = new FormData()
    form.append('propertyId', propertyId)
    form.append('documentType', String(meta.documentType))
    form.append('documentName', meta.documentName)
    if (meta.documentNumber) form.append('documentNumber', meta.documentNumber)
    if (meta.issueDate)      form.append('issueDate', meta.issueDate)
    if (meta.expiryDate)     form.append('expiryDate', meta.expiryDate)
    if (meta.notes)          form.append('notes', meta.notes)
    form.append('file', file)
    const res = await api.post<ApiResponse<string>>(
        `/api/properties/${propertyId}/documents`, form,
        { headers: { 'Content-Type': 'multipart/form-data' } })
    return res.data
},

deleteDocument: async (propertyId: string, documentId: string) => {
    const res = await api.delete<ApiResponse<boolean>>(
        `/api/properties/${propertyId}/documents/${documentId}`)
    return res.data
},
}