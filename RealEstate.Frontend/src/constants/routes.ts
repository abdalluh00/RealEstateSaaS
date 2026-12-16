const D = '/dashboard'

export const ROUTES = {
    // Auth
    LOGIN:             '/login',
    ACCEPT_INVITATION: '/accept-invitation',
    RESET_PASSWORD:    '/reset-password',

    // Dashboard
    DASHBOARD:         D,

    // Properties
    PROPERTIES:        `${D}/properties/apartments`, // no /properties page exists yet
    APARTMENTS:        `${D}/properties/apartments`,
    VILLAS:            `${D}/properties/villas`,
    OFFICES:           `${D}/properties/offices`,
    WAREHOUSES:        `${D}/properties/warehouses`,
    LANDS:             `${D}/properties/lands`,
    BUILDINGS:         `${D}/properties/buildings`,

    // Operations
    CONTRACTS:          `${D}/contracts`,
    PAYMENTS:           `${D}/payments`,
    CHEQUES:            `${D}/cheques`,
    APPOINTMENTS:       `${D}/appointments`,
    TODAY_APPOINTMENTS: `${D}/appointments`,
    MAINTENANCE:        `${D}/maintenance`,

    // People
    OWNERS:            `${D}/owners`,
    CLIENTS:           `${D}/clients`,
    AUDIT:             `${D}/audit`,

    // Admin
    USERS:             `${D}/users`,
    SETTINGS:          `${D}/settings`,
} as const