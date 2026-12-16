import api from '@/lib/axios'
import { ApiResponse, PagedResult } from '@/types/api.types'
import { AuditLogItem } from '@/types/audit.types'

interface AuditFilters {
    page?:     number
    pageSize?: number
    userId?:   string
    action?:   string
    outcome?:  string
    from?:     string
    to?:       string
}

export const auditService = {
    getLogs: async (filters: AuditFilters = {}) => {
        const params = new URLSearchParams()
        Object.entries(filters).forEach(([key, value]) => {
            if (value !== undefined && value !== '') params.append(key, String(value))
        })
        const res = await api.get<ApiResponse<PagedResult<AuditLogItem>>>(`/api/audit-logs?${params}`)
        return res.data
    }
}