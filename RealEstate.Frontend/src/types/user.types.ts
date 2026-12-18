import { UserRole } from '@/types/auth.types'

export interface UserListItem {
    id:                   string
    fullName:             string
    email:                string
    phone:                string
    role:                 string      // Arabic label
    roleKey:              UserRole
    isActive:             boolean
    isInvitationAccepted: boolean
    invitationExpired:    boolean
    isLocked:             boolean
    lastLoginAt:          string | null
    createdAt:            string
}

export interface InviteResult {
    userId:              string
    deliveredByWhatsApp: boolean
    invitationLink:      string | null
    expiresAt:           string
}

export interface CompanyInfo {
    name:                string
    phone:               string | null
    subscriptionPlan:    string
    subscriptionPlanKey: 'Basic' | 'Pro' | 'Business'
    subscriptionExpiry:  string | null
    isActive:            boolean
    activeUserCount:     number
}