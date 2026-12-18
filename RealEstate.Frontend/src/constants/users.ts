import { UserRole } from '@/types/auth.types'

// mirrors the backend rule (UserHierarchy); the backend stays the authority
export function manageableRoles(actor?: string): UserRole[] {
    if (actor === 'Owner') return ['Admin', 'Agent', 'Viewer']
    if (actor === 'Admin') return ['Agent', 'Viewer']
    return []
}

export const canManageRole = (actor: string | undefined, target: string) =>
    manageableRoles(actor).includes(target as UserRole)