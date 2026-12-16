export type LeadStatusKey = 'Lead' | 'Prospect' | 'Active' | 'Inactive'
export type LeadSourceKey = 'WhatsApp' | 'Website' | 'Referral' | 'WalkIn' | 'Call'

export interface ClientListItem {
    id:                string
    fullName:          string
    phone:             string
    email:             string | null
    leadStatus:        string          // Arabic label, for display
    leadStatusKey:     LeadStatusKey   // raw key, for logic
    source:            string | null
    sourceKey:         LeadSourceKey | null
    assignedAgentName: string | null
    isActive:          boolean
    createdAt:         string
}

export interface ClientDetail {
    id:                 string
    fullName:           string
    phone:              string
    email:              string | null
    nationalId:         string | null
    nationality:        string | null
    leadStatus:         string
    leadStatusKey:      LeadStatusKey
    source:             string | null
    sourceKey:          LeadSourceKey | null
    isActive:           boolean
    notes:              string | null
    assignedAgentId:    string | null
    assignedAgentName:  string | null
    assignedAgentPhone: string | null
    createdAt:          string
    updatedAt:          string | null
}

export interface ClientPayload {
    fullName:         string
    phone:            string
    email?:           string
    nationalId?:      string
    nationality?:     string
    source?:          string
    notes?:           string
    isActive?:        boolean
    assignedAgentId?: string
}