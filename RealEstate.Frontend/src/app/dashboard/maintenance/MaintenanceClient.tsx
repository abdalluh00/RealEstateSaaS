'use client'

import { useState } from 'react'
import { useQuery } from '@tanstack/react-query'
import { useRouter } from 'next/navigation'
import { ColumnDef } from '@tanstack/react-table'
import { Plus, Wrench } from 'lucide-react'
import { Button } from '@/components/ui/button'
import {
    Select, SelectContent, SelectItem, SelectTrigger, SelectValue
} from '@/components/ui/select'
import { PageHeader } from '@/components/layout/PageHeader'
import { DataTable } from '@/components/common/DataTable'
import { Pagination } from '@/components/common/Pagination'
import { EmptyState } from '@/components/common/EmptyState'
import { maintenanceService } from '@/services/maintenance.service'
import { useStaff } from '@/hooks/useStaff'
import { usePermissions } from '@/hooks/usePermissions'
import {
    MAINTENANCE_CATEGORIES, MAINTENANCE_PRIORITIES, MAINTENANCE_STATUS_STYLES,
    MAINTENANCE_STATUS_TABS, PRIORITY_STYLES
} from '@/constants/maintenance'
import { formatDate, parseApiDate } from '@/lib/dates'
import { MaintenanceListItem } from '@/types/maintenance.types'
import { ROUTES } from '@/constants/routes'
import { cn } from '@/lib/utils'

export default function MaintenanceClient() {
    const router = useRouter()
    const { user, canWrite, canAdmin, isAgent } = usePermissions()
    const { staff } = useStaff(canAdmin)

    const [page, setPage]         = useState(1)
    const [status, setStatus]     = useState('')
    const [priority, setPriority] = useState('')
    const [category, setCategory] = useState('')
    const [assignee, setAssignee] = useState('')
    const [onlyMine, setOnlyMine] = useState(false)

    const assignedToId = canAdmin
        ? (assignee || undefined)
        : (onlyMine ? user?.userId : undefined)

    const { data, isLoading } = useQuery({
        queryKey: ['maintenance', page, status, priority, category, assignedToId],
        queryFn:  () => maintenanceService.getRequests({
            page,
            pageSize: 10,
            status:   status || undefined,
            priority: priority || undefined,
            category: category || undefined,
            assignedToId
        }),
        enabled: !!user
    })

    const pick = (set: (v: string) => void) => (v: string | null) => {
        set(!v || v === 'all' ? '' : v)
        setPage(1)
    }

    const columns: ColumnDef<MaintenanceListItem>[] = [
        {
            id:     'request',
            header: 'الطلب',
            cell: ({ row }) => (
                <div>
                    <p className="text-xs font-mono text-gray-400">{row.original.requestNumber}</p>
                    <p className="text-sm font-medium text-gray-900 mt-0.5">{row.original.title}</p>
                </div>
            )
        },
        {
            id:     'location',
            header: 'العقار / العميل',
            cell: ({ row }) => (
                <div className="text-sm">
                    <p className="text-gray-900">{row.original.propertyTitle ?? '—'}</p>
                    {row.original.clientName && (
                        <p className="text-xs text-gray-400 mt-0.5">{row.original.clientName}</p>
                    )}
                </div>
            )
        },
        {
            accessorKey: 'category',
            header:      'التصنيف',
            cell: ({ row }) => (
                <span className="text-sm text-gray-600">{row.original.category}</span>
            )
        },
        {
            id:     'priority',
            header: 'الأولوية',
            cell: ({ row }) => (
                <span className={cn('status-badge', PRIORITY_STYLES[row.original.priorityKey])}>
                    {row.original.priority}
                </span>
            )
        },
        {
            id:     'status',
            header: 'الحالة',
            cell: ({ row }) => (
                <span className={cn('status-badge', MAINTENANCE_STATUS_STYLES[row.original.statusKey])}>
                    {row.original.status}
                </span>
            )
        },
        {
            id:     'assignee',
            header: 'المسؤول',
            cell: ({ row }) => (
                <span className="text-sm text-gray-600">
                    {row.original.assignedToName ?? 'غير مُسند'}
                </span>
            )
        },
        {
            id:     'created',
            header: 'التاريخ',
            cell: ({ row }) => (
                <span className="text-xs text-gray-500">
                    {formatDate(parseApiDate(row.original.createdAt))}
                </span>
            )
        }
    ]

    const items      = data?.data?.items ?? []
    const totalPages = data?.data?.totalPages ?? 1
    const totalCount = data?.data?.totalCount ?? 0

    return (
        <div className="space-y-4">
            <PageHeader
                title="الصيانة"
                description={`${totalCount.toLocaleString('ar-SA')} طلب`}
                actions={canWrite && (
                    <Button size="sm"
                            onClick={() => router.push(`${ROUTES.MAINTENANCE}/new`)}
                            className="bg-primary-700 hover:bg-primary-800">
                        <Plus className="w-4 h-4 ms-2" />طلب صيانة
                    </Button>
                )}
            />

            <div className="flex flex-wrap gap-2">
                {MAINTENANCE_STATUS_TABS.map((t) => (
                    <button
                        key={t.key}
                        onClick={() => { setStatus(t.key); setPage(1) }}
                        className={cn(
                            'px-3 py-1.5 rounded-full text-sm border transition-colors',
                            status === t.key
                                ? 'bg-primary-700 text-white border-primary-700'
                                : 'bg-white text-gray-600 border-gray-200 hover:bg-gray-50'
                        )}
                    >
                        {t.label}
                    </button>
                ))}
            </div>

            <div className="bg-white rounded-xl border border-gray-100 p-4 grid grid-cols-1 sm:grid-cols-3 gap-3">
                <Select value={priority || 'all'} onValueChange={pick(setPriority)}>
                    <SelectTrigger className="h-9 text-sm"><SelectValue placeholder="الأولوية" /></SelectTrigger>
                    <SelectContent>
                        <SelectItem value="all">كل الأولويات</SelectItem>
                        {MAINTENANCE_PRIORITIES.map((p) => (
                            <SelectItem key={p.key} value={p.key}>{p.label}</SelectItem>
                        ))}
                    </SelectContent>
                </Select>

                <Select value={category || 'all'} onValueChange={pick(setCategory)}>
                    <SelectTrigger className="h-9 text-sm"><SelectValue placeholder="التصنيف" /></SelectTrigger>
                    <SelectContent>
                        <SelectItem value="all">كل التصنيفات</SelectItem>
                        {MAINTENANCE_CATEGORIES.map((c) => (
                            <SelectItem key={c.key} value={c.key}>{c.label}</SelectItem>
                        ))}
                    </SelectContent>
                </Select>

                {canAdmin ? (
                    <Select value={assignee || 'all'} onValueChange={pick(setAssignee)}>
                        <SelectTrigger className="h-9 text-sm"><SelectValue placeholder="المسؤول" /></SelectTrigger>
                        <SelectContent>
                            <SelectItem value="all">كل الموظفين</SelectItem>
                            {staff.map((s) => (
                                <SelectItem key={s.id} value={s.id}>{s.fullName}</SelectItem>
                            ))}
                        </SelectContent>
                    </Select>
                ) : isAgent ? (
                    <Button
                        type="button"
                        variant="outline"
                        className={cn('h-9 text-sm',
                            onlyMine && 'border-primary-700 text-primary-700')}
                        onClick={() => { setOnlyMine(!onlyMine); setPage(1) }}
                    >
                        المسندة لي فقط
                    </Button>
                ) : null}
            </div>

            {!isLoading && items.length === 0 ? (
                <EmptyState
                    icon={Wrench}
                    title="لا توجد طلبات صيانة"
                    description="لم يتم العثور على طلبات مطابقة"
                    action={canWrite ? {
                        label:   'إنشاء طلب صيانة',
                        onClick: () => router.push(`${ROUTES.MAINTENANCE}/new`)
                    } : undefined}
                />
            ) : (
                <>
                    <DataTable
                        columns={columns}
                        data={items}
                        isLoading={isLoading}
                        onRowClick={(row) => router.push(`${ROUTES.MAINTENANCE}/${row.id}`)}
                    />
                    <Pagination page={page} totalPages={totalPages}
                                onPageChange={setPage} isLoading={isLoading} />
                </>
            )}
        </div>
    )
}