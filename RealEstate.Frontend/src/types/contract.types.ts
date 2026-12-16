export type ContractStatusKey   = 'Active' | 'Expired' | 'Cancelled' | 'Renewed'
export type ContractTypeKey     = 'Rent' | 'Sale'
export type CommissionTypeKey   = 'Fixed' | 'Percentage'
export type CommissionStatusKey = 'Pending' | 'Paid'
export type PaymentStatusKey    = 'Pending' | 'Paid' | 'Overdue' | 'Cancelled'
export type PaymentMethodKey    = 'Cash' | 'BankTransfer' | 'Moyasar' | 'Cheque'
export type PaymentCycleKey = 'Monthly' | 'Quarterly' | 'SemiAnnual' | 'Annual'

export interface ContractPayload {
    propertyId:       string
    clientId:         string
    agentId:          string
    contractType:     ContractTypeKey
    amount:           number
    securityDeposit?: number
    paymentCycle?:    string
    paymentMethod?:   string
    commissionType:   CommissionTypeKey
    commission:       number
    startDate:        string
    endDate?:         string
    notes?:           string
}

export interface SchedulePreviewItem {
    paymentNumber: number
    dueDate:       string
    amount:        number
}

export interface ContractListItem {
    id:                string
    contractNumber:    string
    contractType:      string
    contractTypeKey:   ContractTypeKey
    contractStatus:    string
    contractStatusKey: ContractStatusKey
    amount:            number
    paymentCycle:      string | null
    startDate:         string
    endDate:           string | null
    propertyId:        string
    propertyCode:      string
    propertyTitle:     string
    propertyCity:      string
    clientId:          string
    clientName:        string
    clientPhone:       string
    agentId:           string
    agentName:         string
    commissionStatus:  string
    createdAt:         string
}

export interface ContractDetail {
    id:                        string
    contractNumber:            string
    contractType:              string
    contractTypeKey:           ContractTypeKey
    contractStatus:            string
    contractStatusKey:         ContractStatusKey
    amount:                    number
    securityDeposit:           number | null
    paymentCycle:              string | null
    paymentMethod:             string | null
    commissionType:            string
    commissionTypeKey:         CommissionTypeKey
    commission:                number
    commissionStatus:          string
    commissionStatusKey:       CommissionStatusKey
    startDate:                 string
    endDate:                   string | null
    cancelledAt:               string | null
    cancellationReason:        string | null
    notes:                     string | null
    renewedFromContractId:     string | null
    renewedFromContractNumber: string | null
    propertyId:                string
    propertyCode:              string
    propertyTitle:             string
    propertyCity:              string
    propertyType:              string
    clientId:                  string
    clientName:                string
    clientPhone:               string
    clientEmail:               string | null
    agentId:                   string
    agentName:                 string
    agentPhone:                string
    createdAt:                 string
    updatedAt:                 string | null
}

export interface PaymentItem {
    id:               string
    paymentNumber:    number
    amount:           number
    dueDate:          string
    paidDate:         string | null
    paymentStatus:    string
    paymentStatusKey: PaymentStatusKey
    paymentMethod:    string | null
    reference:        string | null
    notes:            string | null
    contractId:       string
    createdAt:        string
}

export interface PaymentSummary {
    contractId:      string
    totalPayments:   number
    paidCount:       number
    pendingCount:    number
    overdueCount:    number
    cancelledCount:  number
    totalAmount:     number
    collectedAmount: number
    remainingAmount: number
}