'use client'

import {
    ColumnDef,
    flexRender,
    getCoreRowModel,
    useReactTable,
} from '@tanstack/react-table'
import {
    Table,
    TableBody,
    TableCell,
    TableHead,
    TableHeader,
    TableRow,
} from '@/components/ui/table'
import { cn } from '@/lib/utils'

interface DataTableProps<TData> {
    columns:     ColumnDef<TData>[]
    data:        TData[]
    isLoading?:  boolean
    onRowClick?: (row: TData) => void
}

export function DataTable<TData>({
    columns,
    data,
    isLoading = false,
    onRowClick
}: DataTableProps<TData>) {
    const table = useReactTable({
        data,
        columns,
        getCoreRowModel: getCoreRowModel()
    })

    return (
        <div className="rounded-xl border border-gray-100 overflow-hidden">
            <Table>
                <TableHeader>
                    {table.getHeaderGroups().map((headerGroup: any) => (
                        <TableRow
                            key={headerGroup.id}
                            className="bg-gray-50 hover:bg-gray-50"
                        >
                            {headerGroup.headers.map((header: any) => (
                                <TableHead
                                    key={header.id}
                                    className="text-right text-xs font-semibold text-gray-500 py-3"
                                >
                                    {header.isPlaceholder ? null
                                        : flexRender(
                                            header.column.columnDef.header,
                                            header.getContext()
                                        )}
                                </TableHead>
                            ))}
                        </TableRow>
                    ))}
                </TableHeader>
                <TableBody>
                    {isLoading ? (
                        Array.from({ length: 5 }).map((_, i) => (
                            <TableRow key={i}>
                                {columns.map((_, j) => (
                                    <TableCell key={j}>
                                        <div className="h-4 bg-gray-100 rounded animate-pulse" />
                                    </TableCell>
                                ))}
                            </TableRow>
                        ))
                    ) : table.getRowModel().rows.length ? (
                        table.getRowModel().rows.map((row: any) => (
                            <TableRow
                                key={row.id}
                                className={cn(
                                    'border-gray-50',
                                    onRowClick &&
                                    'cursor-pointer hover:bg-blue-50/30'
                                )}
                                onClick={() => onRowClick?.(row.original)}
                            >
                                {row.getVisibleCells().map((cell: any) => (
                                    <TableCell
                                        key={cell.id}
                                        className="text-right py-3"
                                    >
                                        {flexRender(
                                            cell.column.columnDef.cell,
                                            cell.getContext()
                                        )}
                                    </TableCell>
                                ))}
                            </TableRow>
                        ))
                    ) : (
                        <TableRow>
                            <TableCell
                                colSpan={columns.length}
                                className="text-center py-12 text-gray-400 text-sm"
                            >
                                لا توجد بيانات
                            </TableCell>
                        </TableRow>
                    )}
                </TableBody>
            </Table>
        </div>
    )
}
