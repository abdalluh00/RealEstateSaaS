'use client'

import {
    ChevronRight,
    ChevronLeft,
    ChevronsRight,
    ChevronsLeft
} from 'lucide-react'
import { Button } from '@/components/ui/button'
import { cn } from '@/lib/utils'

interface PaginationProps {
    page:       number
    totalPages: number
    onPageChange: (page: number) => void
    isLoading?: boolean
}

export function Pagination({
    page,
    totalPages,
    onPageChange,
    isLoading = false
}: PaginationProps) {
    if (totalPages <= 1) return null

    const pages = generatePages(page, totalPages)

    return (
        <div className="flex items-center justify-center gap-1 mt-4">
            {/* First */}
            <Button
                variant="outline"
                size="icon"
                className="w-8 h-8"
                onClick={() => onPageChange(1)}
                disabled={page === 1 || isLoading}
            >
                <ChevronsRight className="w-4 h-4" />
            </Button>

            {/* Prev */}
            <Button
                variant="outline"
                size="icon"
                className="w-8 h-8"
                onClick={() => onPageChange(page - 1)}
                disabled={page === 1 || isLoading}
            >
                <ChevronRight className="w-4 h-4" />
            </Button>

            {/* Page Numbers */}
            {pages.map((p, i) =>
                p === '...' ? (
                    <span
                        key={`dots-${i}`}
                        className="w-8 h-8 flex items-center justify-center text-gray-400 text-sm"
                    >
                        ...
                    </span>
                ) : (
                    <Button
                        key={p}
                        variant={p === page ? 'default' : 'outline'}
                        size="icon"
                        className={cn(
                            'w-8 h-8 text-sm',
                            p === page &&
                            'bg-primary hover:bg-primary-700'
                        )}
                        onClick={() => onPageChange(Number(p))}
                        disabled={isLoading}
                    >
                        {p}
                    </Button>
                )
            )}

            {/* Next */}
            <Button
                variant="outline"
                size="icon"
                className="w-8 h-8"
                onClick={() => onPageChange(page + 1)}
                disabled={page === totalPages || isLoading}
            >
                <ChevronLeft className="w-4 h-4" />
            </Button>

            {/* Last */}
            <Button
                variant="outline"
                size="icon"
                className="w-8 h-8"
                onClick={() => onPageChange(totalPages)}
                disabled={page === totalPages || isLoading}
            >
                <ChevronsLeft className="w-4 h-4" />
            </Button>
        </div>
    )
}

function generatePages(
    current: number,
    total: number
): (number | string)[] {
    if (total <= 7)
        return Array.from({ length: total }, (_, i) => i + 1)

    if (current <= 4)
        return [1, 2, 3, 4, 5, '...', total]

    if (current >= total - 3)
        return [1, '...', total-4, total-3, total-2, total-1, total]

    return [1, '...', current-1, current, current+1, '...', total]
}