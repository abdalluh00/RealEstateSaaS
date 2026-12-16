export type MaintenanceCategoryKey =
    'Plumbing' | 'Electric' | 'AC' | 'Elevator' | 'Structure' | 'Painting' | 'Other'
export type MaintenancePriorityKey = 'Low' | 'Medium' | 'High' | 'Urgent'
export type MaintenanceStatusKey   = 'Open' | 'InProgress' | 'Done' | 'Cancelled'
export type MediaStageKey          = 'Before' | 'After'

export interface MaintenanceListItem {
    id:             string
    requestNumber:  string
    title:          string
    category:       string
    categoryKey:    MaintenanceCategoryKey
    priority:       string
    priorityKey:    MaintenancePriorityKey
    status:         string
    statusKey:      MaintenanceStatusKey
    propertyId:     string | null
    propertyTitle:  string | null
    clientName:     string | null
    assignedToName: string | null
    createdAt:      string
}

export interface MaintenanceMediaItem {
    id:              string
    fileUrl:         string
    mediaType:       'Image' | 'Video'
    stage:           MediaStageKey
    fileName:        string | null
    fileSizeInBytes: number | null
}

export interface MaintenanceDetail {
    id:              string
    requestNumber:   string
    title:           string
    description:     string | null
    category:        string
    categoryKey:     MaintenanceCategoryKey
    priority:        string
    priorityKey:     MaintenancePriorityKey
    status:          string
    statusKey:       MaintenanceStatusKey
    cost:            number | null
    resolutionNotes: string | null
    resolvedAt:      string | null
    contractorName:  string | null
    contractorPhone: string | null
    propertyId:      string | null
    propertyTitle:   string | null
    propertyCode:    string | null
    clientId:        string | null
    clientName:      string | null
    clientPhone:     string | null
    assignedToId:    string | null
    assignedToName:  string | null
    assignedToPhone: string | null
    media:           MaintenanceMediaItem[]
    createdAt:       string
    updatedAt:       string | null
}