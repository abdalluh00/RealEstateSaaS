'use client'

import {
    MutationCache,
    QueryCache,
    QueryClient,
    QueryClientProvider
} from '@tanstack/react-query'
import { isAxiosError } from 'axios'
import { useState } from 'react'
import { toast } from 'sonner'
import { getErrorMessage } from '@/lib/errors'

function report(error: unknown) {
    // 401 is handled by the Axios interceptor (refresh, then redirect to login)
    if (isAxiosError(error) && error.response?.status === 401) return

    const message = getErrorMessage(error)
    // same id = the same message never stacks up (e.g. a polling query that keeps failing)
    toast.error(message, { id: message })
}

export function Providers({ children }: { children: React.ReactNode }) {
    const [queryClient] = useState(() => new QueryClient({
        queryCache:    new QueryCache({ onError: report }),
        mutationCache: new MutationCache({ onError: report }),
        defaultOptions: {
            queries: {
                staleTime:            60 * 1000,
                refetchOnWindowFocus: false,
                // a 404 or 403 won't change if you ask again; retry only server/network failures
                retry: (count, error) =>
                    count < 1 &&
                    !(isAxiosError(error) &&
                      error.response !== undefined &&
                      error.response.status < 500)
            }
        }
    }))

    return (
        <QueryClientProvider client={queryClient}>
            {children}
        </QueryClientProvider>
    )
}