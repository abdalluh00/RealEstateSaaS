export type ChequeStatusKey = 'Pending' | 'Deposited' | 'Cleared' | 'Bounced' | 'Cancelled'

export interface ChequeItem {
    id:                 string
    chequeNumber:       string
    bankName:           string
    amount:             number
    dueDate:            string
    chequeOrder:        number
    status:             string            // Arabic label
    statusKey:          ChequeStatusKey   // raw key
    contractNumber:     string
    replacedByChequeId: string | null
    bounceReason:       string | null
    notes:              string | null
    depositedAt:        string | null
    clearedAt:          string | null
    bouncedAt:          string | null
    cancelledAt:        string | null
    paymentId:          string | null
    createdAt:          string
}

export interface ChequePayload {
    contractId:   string
    chequeNumber: string
    bankName:     string
    amount:       number
    dueDate:      string
    chequeOrder:  number
    notes?:       string
    paymentId?:   string
}