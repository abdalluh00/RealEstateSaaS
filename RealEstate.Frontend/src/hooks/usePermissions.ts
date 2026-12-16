import { useAuthStore } from '@/stores/auth.store'

export function usePermissions() {
    const user = useAuthStore((s) => s.user)
    const role = user?.role

    return {
        user,
        canWrite: !!role && role !== 'Viewer',                // create and edit
        canAdmin: role === 'Owner' || role === 'Admin',       // reassign and delete
        isAgent:  role === 'Agent',
        isOwner: role === 'Owner'
    }
}