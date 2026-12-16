'use client'

import { useState } from 'react'
import { useQuery } from '@tanstack/react-query'
import { useRouter } from 'next/navigation'
import { ColumnDef } from '@tanstack/react-table'
import { FileText,Plus } from 'lucide-react'
import {
    Select, SelectContent, SelectItem, SelectTrigger, SelectValue
} from '@/components/ui/select'
import { PageHeader } from '@/components/layout/PageHeader'
import { DataTable } from '@/components/common/DataTable'
import { Pagination } from '@/components/common/Pagination'
import { StatusBadge } from '@/components/common/StatusBadge'
import { EmptyState } from '@/components/common/EmptyState'
import { contractService } from '@/services/contract.service'
import { useAgents } from '@/hooks/useAgents'
import { usePermissions } from '@/hooks/usePermissions'
import { CONTRACT_STATUS_TABS, CONTRACT_TYPES } from '@/constants/contracts'
import { formatDate, parseApiDate } from '@/lib/dates'
import { formatMoney } from '@/lib/format'
import { ContractListItem } from '@/types/contract.types'
import { ROUTES } from '@/constants/routes'
import { cn } from '@/lib/utils'
import {Button} from '@/components/ui/button'

export default function ContractsClient() {
    const router = useRouter()
    const { user, canAdmin } = usePermissions()
    const agents = useAgents(canAdmin)

    const [page, setPage]       = useState(1)
    const [status, setStatus]   = useState('')
    const [type, setType]       = useState('')
    const [agentId, setAgentId] = useState('')

    const { data, isLoading } = useQuery({
        queryKey: ['contracts', page, status, type, agentId],
        queryFn:  () => contractService.getContracts({
            page,
            pageSize:     10,
            status:       status || undefined,
            contractType: type || undefined,
            agentId:      agentId || undefined
        }),
        enabled: !!user
    })

    const columns: ColumnDef<ContractListItem>[] = [
        {
            id:     'contract',
            header: 'العقد',
            cell: ({ row }) => (
                <div>
                    <p className="text-sm font-mono text-gray-900">{row.original.contractNumber}</p>
                    <span className={cn('status-badge mt-1',
                        row.original.contractTypeKey === 'Rent'
                            ? 'bg-blue-100 text-blue-800'
                            : 'bg-purple-100 text-purple-800')}>
                        {row.original.contractType}
                    </span>
                </div>
            )
        },
        {
            id:     'property',
            header: 'العقار',
            cell: ({ row }) => (
                <div>
                    <p className="text-sm text-gray-900">{row.original.propertyTitle}</p>
                    <p className="text-xs text-gray-400 mt-0.5">
                        {row.original.propertyCode} · {row.original.propertyCity}
                    </p>
                </div>
            )
        },
        {
            id:     'client',
            header: 'العميل',
            cell: ({ row }) => (
                <div>
                    <p className="text-sm text-gray-900">{row.original.clientName}</p>
                    <p dir="ltr" className="text-xs text-gray-400 mt-0.5 text-end">
                        {row.original.clientPhone}
                    </p>
                </div>
            )
        },
        {
            id:     'amount',
            header: 'المبلغ',
            cell: ({ row }) => (
                <div>
                    <p className="text-sm font-semibold text-gray-900">{formatMoney(row.original.amount)}</p>
                    {row.original.paymentCycle && (
                        <p className="text-xs text-gray-400 mt-0.5">{row.original.paymentCycle}</p>
                    )}
                </div>
            )
        },
        {
            id:     'period',
            header: 'المدة',
            cell: ({ row }) => (
                <div className="text-xs text-gray-600">
                    <p>{formatDate(parseApiDate(row.original.startDate))}</p>
                    <p className="text-gray-400">
                        {row.original.endDate ? formatDate(parseApiDate(row.original.endDate)) : 'بدون نهاية'}
                    </p>
                </div>
            )
        },
        {
            id:     'status',
            header: 'الحالة',
            cell: ({ row }) => (
                <StatusBadge status={row.original.contractStatus} type="contract" />
            )
        }
    ]

    const contracts  = data?.data?.items ?? []
    const totalPages = data?.data?.totalPages ?? 1
    const totalCount = data?.data?.totalCount ?? 0

    return (
        <div className="space-y-4">
           <PageHeader
    title="العقود"
    description={`${totalCount.toLocaleString('ar-SA')} عقد`}
    actions={canAdmin && (
        <Button size="sm"
                onClick={() => router.push(`${ROUTES.CONTRACTS}/new`)}
                className="bg-primary-700 hover:bg-primary-800">
            <Plus className="w-4 h-4 ms-2" />عقد جديد
        </Button>
    )}
/>

            <div className="flex flex-wrap gap-2">
                {CONTRACT_STATUS_TABS.map((t) => (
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

            <div className="bg-white rounded-xl border border-gray-100 p-4 grid grid-cols-1 sm:grid-cols-2 gap-3">
                <Select value={type || 'all'}
                        onValueChange={(v) => { setType(!v || v === 'all' ? '' : v); setPage(1) }}>
                    <SelectTrigger className="h-9 text-sm"><SelectValue placeholder="نوع العقد" /></SelectTrigger>
                    <SelectContent>
                        <SelectItem value="all">كل الأنواع</SelectItem>
                        {CONTRACT_TYPES.map((t) => (
                            <SelectItem key={t.key} value={t.key}>{t.label}</SelectItem>
                        ))}
                    </SelectContent>
                </Select>

                {canAdmin && (
                    <Select value={agentId || 'all'}
                            onValueChange={(v) => { setAgentId(!v || v === 'all' ? '' : v); setPage(1) }}>
                        <SelectTrigger className="h-9 text-sm"><SelectValue placeholder="الوكيل" /></SelectTrigger>
                        <SelectContent>
                            <SelectItem value="all">كل الوكلاء</SelectItem>
                            {agents.map((a) => (
                                <SelectItem key={a.id} value={a.id}>{a.fullName}</SelectItem>
                            ))}
                        </SelectContent>
                    </Select>
                )}
            </div>

            {!isLoading && contracts.length === 0 ? (
                <EmptyState icon={FileText} title="لا توجد عقود" description="لم يتم العثور على عقود مطابقة" />
            ) : (
                <>
                    <DataTable
                        columns={columns}
                        data={contracts}
                        isLoading={isLoading}
                        onRowClick={(row) => router.push(`${ROUTES.CONTRACTS}/${row.id}`)}
                    />
                    <Pagination page={page} totalPages={totalPages}
                                onPageChange={setPage} isLoading={isLoading} />
                </>
            )}
        </div>
    )
}