import api from '@/lib/axios'
import { ApiResponse } from '@/types/api.types'
import { LoginRequest, LoginResponse } from '@/types/auth.types'

export const authService = {
    login: async (data: LoginRequest) => {
        const response = await api.post<ApiResponse<LoginResponse>>(
            '/api/auth/login', data)
        return response.data
    },

    logout: async () => {
        const response = await api.post<ApiResponse<boolean>>(
            '/api/auth/logout')
        return response.data
    },

    refresh: async () => {
        const response = await api.post<ApiResponse<LoginResponse>>(
            '/api/auth/refresh')
        return response.data
    },

    acceptInvitation: async (data: { token: string; password: string; confirmPassword: string }) =>
    (await api.post<ApiResponse<unknown>>('/api/auth/accept-invitation', data)).data,

    requestPasswordReset: async (email: string) =>
    (await api.post<ApiResponse<unknown>>('/api/auth/reset-password', { email })).data,

    resetPassword: async (data: { token: string; newPassword: string; confirmPassword: string }) =>
    (await api.post<ApiResponse<unknown>>('/api/auth/change-password', data)).data,

    changePassword: async (data: {
        token: string
        newPassword: string
        confirmPassword: string
    }) => {
        const response = await api.post<ApiResponse<boolean>>(
            '/api/auth/change-password', data)
        return response.data
    },
}