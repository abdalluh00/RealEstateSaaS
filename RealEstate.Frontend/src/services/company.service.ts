import api from '@/lib/axios'
import { ApiResponse } from '@/types/api.types'
import { CompanyInfo } from '@/types/user.types'

export const companyService = {
    get: async () => (await api.get<ApiResponse<CompanyInfo>>('/api/company')).data,
    update: async (data: { name: string; phone: string }) =>
        (await api.put<ApiResponse<boolean>>('/api/company', data)).data
}