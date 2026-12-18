
import api from '@/lib/axios'
import { ApiResponse, PagedResult } from '@/types/api.types'
import { UserListItem, InviteResult } from '@/types/user.types'

export interface AgentOption {
    id: string
    fullName: string
}

export interface StaffOption {
    id: string
    fullName: string
    roleKey: string
}

export const userService = {
    // ── User management ──────────────────────────────

    getUsers: async (filters: {
        page?: number
        pageSize?: number
        search?: string
        role?: string
        isActive?: boolean
    } = {}) => {
        const params = new URLSearchParams()

        Object.entries(filters).forEach(([key, value]) => {
            if (value !== undefined && value !== '') {
                params.append(key, String(value))
            }
        })

        const res = await api.get<ApiResponse<PagedResult<UserListItem>>>(
            `/api/users?${params}`
        )

        return res.data
    },

    invite: async (data: {
        fullName: string
        email: string
        phone: string
        role: string
    }) =>
        (await api.post<ApiResponse<InviteResult>>(
            '/api/users/invite',
            data
        )).data,

    resendInvitation: async (id: string) =>
        (await api.post<ApiResponse<InviteResult>>(
            `/api/users/${id}/resend-invitation`
        )).data,

    updateUser: async (
        id: string,
        data: {
            fullName: string
            phone: string
            role: string
        }
    ) =>
        (await api.put<ApiResponse<boolean>>(
            `/api/users/${id}`,
            { ...data, id }
        )).data,

    setActive: async (id: string, isActive: boolean) =>
        (await api.patch<ApiResponse<boolean>>(
            `/api/users/${id}/active`,
            { id, isActive }
        )).data,

    unlock: async (id: string) =>
        (await api.patch<ApiResponse<boolean>>(
            `/api/users/${id}/unlock`
        )).data,

    // ── Existing picker methods ──────────────────────

    // Active agents only
    getAgents: async (): Promise<AgentOption[]> => {
        const res = await api.get<ApiResponse<PagedResult<AgentOption>>>(
            '/api/users?role=Agent&isActive=true&page=1&pageSize=100'
        )

        return res.data.data?.items ?? []
    },

    // Active staff except viewers
    getStaff: async (): Promise<StaffOption[]> => {
        const res = await api.get<ApiResponse<PagedResult<StaffOption>>>(
            '/api/users?isActive=true&page=1&pageSize=100'
        )

        return (res.data.data?.items ?? []).filter(
            (u) => u.roleKey !== 'Viewer'
        )
    },
}
