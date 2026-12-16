import { useQueryClient } from '@tanstack/react-query'

export function useContractRefresh() {
    const qc = useQueryClient()
    return (contractId?: string) => {
        ;['contracts', 'apartments', 'dashboard-stats', 'featured-properties']
            .forEach((k) => qc.invalidateQueries({ queryKey: [k] }))
        if (contractId) {
            ;['contract', 'payments', 'payment-summary', 'cheques']
                .forEach((k) => qc.invalidateQueries({ queryKey: [k, contractId] }))
        }
    }
}