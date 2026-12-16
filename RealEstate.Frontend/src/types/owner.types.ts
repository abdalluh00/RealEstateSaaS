export interface OwnerListItem {
    id:            string
    fullName:      string
    phone:         string
    email:         string | null
    ownerType:     string                       // Arabic label, for display
    ownerTypeKey:  'Individual' | 'Company'     // raw key, for logic
    companyName:   string | null
    isActive:      boolean
    propertyCount: number
    createdAt:     string
}

export interface OwnerDetail {
    id:             string
    fullName:       string
    phone:          string
    email:          string | null
    ownerType:      string
    ownerTypeKey:   'Individual' | 'Company'
    companyName:    string | null
    nationality:    string | null
    isActive:       boolean
    notes:          string | null
    commissionRate: number | null
    propertyCount:  number
    createdAt:      string
    updatedAt:      string | null
    nationalId:     string | null   // null for roles that can't see it
    iban:           string | null   // JSON key is "iban" (camelCase of IBAN)
}

export interface OwnerPayload {
    fullName:        string
    phone:           string
    email?:          string
    nationalId?:     string
    nationality?:    string
    ownerType:       string
    companyName?:    string
    iban?:           string
    commissionRate?: number
    notes?:          string
    isActive?:       boolean
}