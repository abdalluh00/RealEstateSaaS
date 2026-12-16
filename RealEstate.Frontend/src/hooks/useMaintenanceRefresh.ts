import { useQueryClient } from '@tanstack/react-query'

export function useMaintenanceRefresh() {
    const qc = useQueryClient()
    return (id?: string) => {
        qc.invalidateQueries({ queryKey: ['maintenance'] })
        if (id) qc.invalidateQueries({ queryKey: ['maintenance-item', id] })
    }
}