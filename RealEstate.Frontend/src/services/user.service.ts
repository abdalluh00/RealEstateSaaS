import api from '@/lib/axios'
import { ApiResponse, PagedResult } from '@/types/api.types'

export interface AgentOption {
    id:       string
    fullName: string
}
export interface StaffOption {
    id:       string
    fullName: string
    roleKey:  string
}

export const userService = {
    // active agents only: invited users who haven't accepted yet are not listed
    getAgents: async (): Promise<AgentOption[]> => {
        const res = await api.get<ApiResponse<PagedResult<AgentOption>>>(
            '/api/users?role=Agent&isActive=true&page=1&pageSize=100')
        return res.data.data?.items ?? []
    },
    // anyone who can do the work: active users except viewers
getStaff: async (): Promise<StaffOption[]> => {
    const res = await api.get<ApiResponse<PagedResult<StaffOption>>>(
        '/api/users?isActive=true&page=1&pageSize=100')
    return (res.data.data?.items ?? []).filter((u) => u.roleKey !== 'Viewer')
},
}