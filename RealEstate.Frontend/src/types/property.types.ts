export interface PropertyListItem {
    id:           string
    propertyCode: string
    title:        string
    type:         string
    purpose:      string
    status:       string
    price:        number
    area:         number
    city:         string
    district:     string
    unitNumber:   string | null
    isFeatured:   boolean
    createdAt:    string
}

export interface ApartmentListItem extends PropertyListItem {
    bedrooms:        number
    bathrooms:       number
    floorNumber:     number | null
    hasElevator:     boolean
    furnishedStatus: string | null
}

export interface ApartmentDetail extends ApartmentListItem {
    description:       string | null
    address:           string | null
    latitude:          number | null
    longitude:         number | null
    parkingSpots:      number | null
    ageInYears:        number | null
    facingDirection:   string | null
    regaLicenseNumber: string | null
    deedNumber:        string | null
    municipalityNumber: string | null
    isPublished:       boolean
    livingRooms:       number | null
    hasMaidRoom:       boolean
    hasCentralAC:      boolean
    hasBalcony:        boolean
    hasStorage:        boolean
    ownerId:           string | null
    ownerName:         string | null
    ownerPhone:        string | null
    agentId:           string | null
    agentName:         string | null
    agentPhone:        string | null
    updatedAt:         string | null
    media:             PropertyMedia[]
    documents:         PropertyDocument[]
}

export interface PropertyMedia {
    id:              string
    mediaUrl:        string
    mediaType: 'Image' | 'Video' | 'Document'
    title:           string | null
    description:     string | null
    isCover:         boolean
    sortOrder:       number
    fileName:        string | null
    fileSizeInBytes: number | null
}

export interface PropertyDocument {
    id:              string
    documentType:    string
    documentName:    string
    fileUrl:         string
    documentNumber:  string | null
    issueDate:       string | null
    expiryDate:      string | null
    fileName:        string | null
    fileSizeInBytes: number | null
    notes:           string | null
}

export interface CreateApartmentRequest {
    title:             string
    description?:      string
    purpose:           string
    price:             number
    area:              number
    city:              string
    district:          string
    address?:          string
    latitude?:         number
    longitude?:        number
    parkingSpots?:     number
    ageInYears?:       number
    facingDirection?:  string
    regaLicenseNumber?: string
    deedNumber?:       string
    municipalityNumber?: string
    ownerId?:          string
    agentId?:          string
    parentPropertyId?: string
    unitNumber?:       string
    bedrooms:          number
    bathrooms:         number
    livingRooms?:      number
    floorNumber?:      number
    hasMaidRoom:       boolean
    hasElevator:       boolean
    hasCentralAC:      boolean
    hasBalcony:        boolean
    hasStorage:        boolean
    furnishedStatus?:  string
}

export interface UpdateApartmentRequest extends CreateApartmentRequest {
    isFeatured?:  boolean
    isPublished?: boolean
}