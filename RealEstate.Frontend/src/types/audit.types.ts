export type AuditOutcomeKey = 'Succeeded' | 'Denied' | 'Failed'

export interface AuditLogItem {
    id:         string
    occurredAt: string
    action:     string
    outcome:    AuditOutcomeKey
    userId:     string | null
    userName:   string | null
    userRole:   string | null
    entityId:   string | null
    subject:    string | null
    error:      string | null
    ipAddress:  string | null
    userAgent:  string | null
}