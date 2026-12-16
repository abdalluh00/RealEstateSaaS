import { useQuery } from '@tanstack/react-query'
import { userService } from '@/services/user.service'

// `enabled` keeps non-admins from calling the admin-only users endpoint
export function useStaff(enabled: boolean) {
    const { data, isLoading } = useQuery({
        queryKey:  ['staff'],
        queryFn:   userService.getStaff,
        enabled,
        staleTime: 5 * 60 * 1000
    })
    return { staff: data ?? [], isLoading }
}