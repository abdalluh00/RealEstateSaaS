'use client'

import { useState } from 'react'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { useRouter } from 'next/navigation'
import { ColumnDef } from '@tanstack/react-table'
import {
    Plus, Search, MoreVertical, Eye, Pencil, Trash2, Users
} from 'lucide-react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import {
    Select, SelectContent, SelectItem, SelectTrigger, SelectValue
} from '@/components/ui/select'
import {
    DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger
} from '@/components/ui/dropdown-menu'
import { PageHeader } from '@/components/layout/PageHeader'
import { DataTable } from '@/components/common/DataTable'
import { Pagination } from '@/components/common/Pagination'
import { StatusBadge } from '@/components/common/StatusBadge'
import { EmptyState } from '@/components/common/EmptyState'
import { ConfirmDialog } from '@/components/common/ConfirmDialog'
import { clientService } from '@/services/client.service'
import { useAgents } from '@/hooks/useAgents'
import { useDebounce } from '@/hooks/useDebounce'
import { usePermissions } from '@/hooks/usePermissions'
import { LEAD_STATUSES, LEAD_SOURCES } from '@/constants/clients'
import { ClientListItem } from '@/types/client.types'
import { ROUTES } from '@/constants/routes'
import { cn } from '@/lib/utils'

export default function ClientsClient() {
    const router      = useRouter()
    const queryClient = useQueryClient()
    const {  canWrite, canAdmin } = usePermissions()
    const agents = useAgents(canAdmin)

    const [page, setPage]          = useState(1)
    const [searchInput, setSearch] = useState('')
    const [leadStatus, setStatus]  = useState('')
    const [source, setSource]      = useState('')
    const [isActive, setIsActive]  = useState('')
    const [agentId, setAgentId]    = useState('')
    const [deleteId, setDeleteId]  = useState<string | null>(null)

    const search = useDebounce(searchInput)

    const { data, isLoading } = useQuery({
        queryKey: ['clients', page, search, leadStatus, source, isActive, agentId],
        queryFn:  () => clientService.getClients({
            page,
            pageSize:        10,
            search:          search || undefined,
            leadStatus:      leadStatus || undefined,
            source:          source || undefined,
            isActive:        isActive === '' ? undefined : isActive === 'true',
            assignedAgentId: agentId || undefined
        })
    })

    // errors (for example "client has an active contract") come from the global handler
    const deleteMutation = useMutation({
        mutationFn: (id: string) => clientService.deleteClient(id),
        onSuccess: () => {
            toast.success('تم حذف العميل بنجاح')
            queryClient.invalidateQueries({ queryKey: ['clients'] })
            setDeleteId(null)
        },
        onError: () => setDeleteId(null)
    })

    const reset = <T,>(setter: (v: T) => void) => (v: T) => { setter(v); setPage(1) }

    const columns: ColumnDef<ClientListItem>[] = [
        {
            accessorKey: 'fullName',
            header:      'العميل',
            cell: ({ row }) => (
                <div>
                    <p className="text-sm font-medium text-gray-900">{row.original.fullName}</p>
                    <p dir="ltr" className="text-xs text-gray-400 mt-0.5 text-end">
                        {row.original.phone}
                    </p>
                </div>
            )
        },
        {
            accessorKey: 'leadStatus',
            header:      'المرحلة',
            cell: ({ row }) => (
                <StatusBadge status={row.original.leadStatus} type="lead" />
            )
        },
        {
            accessorKey: 'source',
            header:      'المصدر',
            cell: ({ row }) => (
                <span className="text-sm text-gray-600">{row.original.source ?? '—'}</span>
            )
        },
        {
            accessorKey: 'assignedAgentName',
            header:      'الوكيل',
            cell: ({ row }) => (
                <span className="text-sm text-gray-600">
                    {row.original.assignedAgentName ?? 'غير معيّن'}
                </span>
            )
        },
        {
            accessorKey: 'isActive',
            header:      'الحالة',
            cell: ({ row }) => (
                <span className={cn('status-badge',
                    row.original.isActive
                        ? 'bg-green-100 text-green-800'
                        : 'bg-gray-100 text-gray-600')}>
                    {row.original.isActive ? 'نشط' : 'غير نشط'}
                </span>
            )
        },
        {
            id:     'actions',
            header: '',
            cell: ({ row }) => (
                <DropdownMenu>
                    <DropdownMenuTrigger
                        className="w-8 h-8 inline-flex items-center justify-center rounded-md hover:bg-gray-100"
                        onClick={(e) => e.stopPropagation()}
                    >
                        <MoreVertical className="w-4 h-4" />
                    </DropdownMenuTrigger>
                    <DropdownMenuContent align="start">
                        <DropdownMenuItem
                            onClick={(e) => {
                                e.stopPropagation()
                                router.push(`${ROUTES.CLIENTS}/${row.original.id}`)
                            }}
                        >
                            <Eye className="w-4 h-4 ms-2" />عرض التفاصيل
                        </DropdownMenuItem>
                        {canWrite && (
                            <DropdownMenuItem
                                onClick={(e) => {
                                    e.stopPropagation()
                                    router.push(`${ROUTES.CLIENTS}/${row.original.id}/edit`)
                                }}
                            >
                                <Pencil className="w-4 h-4 ms-2" />تعديل
                            </DropdownMenuItem>
                        )}
                        {canAdmin && (
                            <DropdownMenuItem
                                className="text-red-600 focus:text-red-600"
                                onClick={(e) => {
                                    e.stopPropagation()
                                    setDeleteId(row.original.id)
                                }}
                            >
                                <Trash2 className="w-4 h-4 ms-2" />حذف
                            </DropdownMenuItem>
                        )}
                    </DropdownMenuContent>
                </DropdownMenu>
            )
        }
    ]

    const clients    = data?.data?.items ?? []
    const totalPages = data?.data?.totalPages ?? 1
    const totalCount = data?.data?.totalCount ?? 0

    return (
        <div className="space-y-4">
            <PageHeader
                title="العملاء"
                description={`${totalCount.toLocaleString('ar-SA')} عميل`}
                actions={canWrite && (
                    <Button
                        size="sm"
                        onClick={() => router.push(`${ROUTES.CLIENTS}/new`)}
                        className="bg-primary-700 hover:bg-primary-800"
                    >
                        <Plus className="w-4 h-4 ms-2" />إضافة عميل
                    </Button>
                )}
            />

            {/* Lead-status tabs */}
            <div className="flex flex-wrap gap-2">
                {[{ key: '', label: 'الكل' }, ...LEAD_STATUSES].map((s) => (
                    <button
                        key={s.key}
                        onClick={() => reset(setStatus)(s.key)}
                        className={cn(
                            'px-3 py-1.5 rounded-full text-sm border transition-colors',
                            leadStatus === s.key
                                ? 'bg-primary-700 text-white border-primary-700'
                                : 'bg-white text-gray-600 border-gray-200 hover:bg-gray-50'
                        )}
                    >
                        {s.label}
                    </button>
                ))}
            </div>

            {/* Filters */}
            <div className="bg-white rounded-xl border border-gray-100 p-4 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
                <div className="relative">
                    <Search className="absolute top-2.5 inset-s-3 w-4 h-4 text-gray-400" />
                    <Input
                        value={searchInput}
                        onChange={(e) => { setSearch(e.target.value); setPage(1) }}
                        placeholder="بحث بالاسم أو الجوال"
                        className="h-9 text-sm ps-9"
                    />
                </div>

                <Select value={source || 'all'}
                        onValueChange={(v) => reset(setSource)(!v || v === 'all' ? '' : v)}>
                    <SelectTrigger className="h-9 text-sm"><SelectValue placeholder="المصدر" /></SelectTrigger>
                    <SelectContent>
                        <SelectItem value="all">كل المصادر</SelectItem>
                        {LEAD_SOURCES.map((s) => (
                            <SelectItem key={s.key} value={s.key}>{s.label}</SelectItem>
                        ))}
                    </SelectContent>
                </Select>

                <Select value={isActive || 'all'}
                        onValueChange={(v) => reset(setIsActive)(!v || v === 'all' ? '' : v)}>
                    <SelectTrigger className="h-9 text-sm"><SelectValue placeholder="الحالة" /></SelectTrigger>
                    <SelectContent>
                        <SelectItem value="all">كل الحالات</SelectItem>
                        <SelectItem value="true">نشط</SelectItem>
                        <SelectItem value="false">غير نشط</SelectItem>
                    </SelectContent>
                </Select>

                {canAdmin ? (
                    <Select value={agentId || 'all'}
                            onValueChange={(v) => reset(setAgentId)(!v || v === 'all' ? '' : v)}>
                        <SelectTrigger className="h-9 text-sm"><SelectValue placeholder="الوكيل" /></SelectTrigger>
                        <SelectContent>
                            <SelectItem value="all">كل الوكلاء</SelectItem>
                            {agents.map((a) => (
                                <SelectItem key={a.id} value={a.id}>{a.fullName}</SelectItem>
                            ))}
                        </SelectContent>
                    </Select>
                ) : null}
            </div>

            {!isLoading && clients.length === 0 ? (
                <EmptyState
                    icon={Users}
                    title="لا يوجد عملاء"
                    description="لم يتم العثور على عملاء مطابقين"
                    action={canWrite ? {
                        label:   'إضافة عميل جديد',
                        onClick: () => router.push(`${ROUTES.CLIENTS}/new`)
                    } : undefined}
                />
            ) : (
                <>
                    <DataTable
                        columns={columns}
                        data={clients}
                        isLoading={isLoading}
                        onRowClick={(row) => router.push(`${ROUTES.CLIENTS}/${row.id}`)}
                    />
                    <Pagination page={page} totalPages={totalPages}
                                onPageChange={setPage} isLoading={isLoading} />
                </>
            )}

            <ConfirmDialog
                open={!!deleteId}
                onClose={() => setDeleteId(null)}
                onConfirm={() => deleteId && deleteMutation.mutate(deleteId)}
                loading={deleteMutation.isPending}
                title="حذف العميل"
                description="هل أنت متأكد من حذف هذا العميل؟ لا يمكن حذف عميل لديه عقد نشط."
            />
        </div>
    )
}