import { useQuery } from '@tanstack/react-query'
import { userService } from '@/services/user.service'

// `enabled` keeps non-admins from calling the admin-only endpoint
export function useAgents(enabled: boolean) {
    const { data } = useQuery({
        queryKey: ['agents'],
        queryFn:  userService.getAgents,
        enabled,
        staleTime: 5 * 60 * 1000
    })
    return data ?? []
}