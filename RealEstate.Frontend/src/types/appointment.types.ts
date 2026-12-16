export type AppointmentStatusKey =
    'Pending' | 'Confirmed' | 'Done' | 'Cancelled' | 'NoShow'
export type AppointmentResultKey =
    'Interested' | 'NotInterested' | 'NeedsFollowUp'

export interface AppointmentListItem {
    id:              string
    scheduledAt:     string
    status:          string                 // Arabic label
    statusKey:       AppointmentStatusKey   // raw key
    durationMinutes: number | null
    propertyId:      string
    propertyCode:    string
    propertyTitle:   string
    propertyCity:    string
    clientId:        string
    clientName:      string
    clientPhone:     string
    agentId:         string
    agentName:       string
    result:          string | null
    resultKey:       AppointmentResultKey | null
    createdAt:       string
}

export interface AppointmentDetail {
    id:                 string
    scheduledAt:        string
    actualVisitAt:      string | null
    durationMinutes:    number | null
    status:             string
    statusKey:          AppointmentStatusKey
    notes:              string | null
    feedback:           string | null
    result:             string | null
    resultKey:          AppointmentResultKey | null
    cancellationReason: string | null
    cancelledAt:        string | null
    propertyId:         string
    propertyCode:       string
    propertyTitle:      string
    propertyCity:       string
    propertyDistrict:   string
    propertyType:       string
    clientId:           string
    clientName:         string
    clientPhone:        string
    clientEmail:        string | null
    agentId:            string
    agentName:          string
    agentPhone:         string
    createdAt:          string
    updatedAt:          string | null
}