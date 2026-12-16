export interface User {
    userId:    string
    fullName:  string
    email:     string
    role:      UserRole
    companyId: string
}

export type UserRole = 'Owner' | 'Admin' | 'Agent' | 'Viewer'

export interface LoginRequest {
    email:    string
    password: string
}

export interface LoginResponse {
    userId:    string
    fullName:  string
    email:     string
    role:      UserRole
    companyId: string
}