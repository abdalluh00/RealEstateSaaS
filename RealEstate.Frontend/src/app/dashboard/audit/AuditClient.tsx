'use client'

import { useState } from 'react'
import { useQuery } from '@tanstack/react-query'
import { ColumnDef } from '@tanstack/react-table'
import { ScrollText, ShieldAlert } from 'lucide-react'
import { Input } from '@/components/ui/input'
import {
    Select, SelectContent, SelectItem, SelectTrigger, SelectValue
} from '@/components/ui/select'
import { PageHeader } from '@/components/layout/PageHeader'
import { DataTable } from '@/components/common/DataTable'
import { Pagination } from '@/components/common/Pagination'
import { EmptyState } from '@/components/common/EmptyState'
import { auditService } from '@/services/audit.service'
import { useStaff } from '@/hooks/useStaff'
import { usePermissions } from '@/hooks/usePermissions'
import { AUDIT_ACTION_LABELS, AUDIT_OUTCOME_STYLES, AUDIT_OUTCOME_TABS } from '@/constants/audit'
import { UserRoleLabels } from '@/constants/enums'
import { dayEndParam, dayStartParam, formatDateTime, parseApiDate } from '@/lib/dates'
import { AuditLogItem } from '@/types/audit.types'
import { cn } from '@/lib/utils'

export default function AuditClient() {
    const { user, isOwner } = usePermissions()
    const { staff } = useStaff(isOwner)

    const [page, setPage]       = useState(1)
    const [outcome, setOutcome] = useState('')
    const [userId, setUserId]   = useState('')
    const [from, setFrom]       = useState('')
    const [to, setTo]           = useState('')

    const { data, isLoading } = useQuery({
        queryKey: ['audit-logs', page, outcome, userId, from, to],
        queryFn:  () => auditService.getLogs({
            page,
            pageSize: 20,
            outcome:  outcome || undefined,
            userId:   userId || undefined,
            from:     from ? dayStartParam(from) : undefined,
            to:       to ? dayEndParam(to) : undefined
        }),
        enabled: isOwner
    })

    const columns: ColumnDef<AuditLogItem>[] = [
        {
            id: 'when', header: 'الوقت',
            cell: ({ row }) => (
                <span className="text-xs text-gray-600">
                    {formatDateTime(parseApiDate(row.original.occurredAt))}
                </span>
            )
        },
        {
            id: 'user', header: 'المستخدم',
            cell: ({ row }) => (
                <div>
                    <p className="text-sm text-gray-900">{row.original.userName ?? '—'}</p>
                    {row.original.userRole && (
                        <p className="text-xs text-gray-400">
                            {UserRoleLabels[row.original.userRole] ?? row.original.userRole}
                        </p>
                    )}
                </div>
            )
        },
        {
            id: 'action', header: 'الإجراء',
            cell: ({ row }) => (
                <div>
                    <p className="text-sm text-gray-900">
                        {AUDIT_ACTION_LABELS[row.original.action] ?? row.original.action}
                    </p>
                    <div className="text-xs text-gray-400 space-y-0.5">
                        {row.original.subject && (
                            <p dir="ltr" className="truncate max-w-[16rem]">{row.original.subject}</p>
                        )}
                        {row.original.error && <p dir="ltr">{row.original.error}</p>}
                        {row.original.entityId && (
                            <p dir="ltr" className="font-mono" title={row.original.entityId}>
                                {row.original.entityId.slice(0, 8)}
                            </p>
                        )}
                    </div>
                </div>
            )
        },
        {
            id: 'outcome', header: 'النتيجة',
            cell: ({ row }) => {
                const o = AUDIT_OUTCOME_STYLES[row.original.outcome]
                return <span className={cn('status-badge', o.style)}>{o.label}</span>
            }
        },
        {
            id: 'ip', header: 'العنوان',
            cell: ({ row }) => (
                <span dir="ltr" className="text-xs text-gray-500" title={row.original.userAgent ?? ''}>
                    {row.original.ipAddress ?? '—'}
                </span>
            )
        }
    ]

    // after every hook, so the hook order never changes
    if (user && !isOwner) {
        return (
            <EmptyState
                icon={ShieldAlert}
                title="ليس لديك صلاحية"
                description="سجل النشاط متاح لمالك الحساب فقط"
            />
        )
    }

    const items      = data?.data?.items ?? []
    const totalPages = data?.data?.totalPages ?? 1
    const totalCount = data?.data?.totalCount ?? 0

    return (
        <div className="space-y-4">
            <PageHeader
                title="سجل النشاط"
                description={`${totalCount.toLocaleString('ar-SA')} سجل`}
            />

            <div className="flex flex-wrap gap-2">
                {AUDIT_OUTCOME_TABS.map((t) => (
                    <button
                        key={t.key}
                        onClick={() => { setOutcome(t.key); setPage(1) }}
                        className={cn(
                            'px-3 py-1.5 rounded-full text-sm border transition-colors',
                            outcome === t.key
                                ? 'bg-primary-700 text-white border-primary-700'
                                : 'bg-white text-gray-600 border-gray-200 hover:bg-gray-50'
                        )}
                    >
                        {t.label}
                    </button>
                ))}
            </div>

            <div className="bg-white rounded-xl border border-gray-100 p-4 grid grid-cols-1 sm:grid-cols-3 gap-3">
                <Select
                    value={userId || 'all'}
                    onValueChange={(v) => { setUserId(!v || v === 'all' ? '' : v); setPage(1) }}
                >
                    <SelectTrigger className="h-9 text-sm"><SelectValue placeholder="المستخدم" /></SelectTrigger>
                    <SelectContent>
                        <SelectItem value="all">كل المستخدمين</SelectItem>
                        {staff.map((s) => (
                            <SelectItem key={s.id} value={s.id}>{s.fullName}</SelectItem>
                        ))}
                    </SelectContent>
                </Select>

                <div className="space-y-1">
                    <span className="text-xs text-gray-400">من تاريخ</span>
                    <Input type="date" dir="ltr" className="h-9 text-sm" value={from}
                           onChange={(e) => { setFrom(e.target.value); setPage(1) }} />
                </div>
                <div className="space-y-1">
                    <span className="text-xs text-gray-400">إلى تاريخ</span>
                    <Input type="date" dir="ltr" className="h-9 text-sm" value={to}
                           onChange={(e) => { setTo(e.target.value); setPage(1) }} />
                </div>
            </div>

            {!isLoading && items.length === 0 ? (
                <EmptyState icon={ScrollText} title="لا توجد سجلات"
                            description="لم يتم العثور على نشاط مطابق" />
            ) : (
                <>
                    <DataTable columns={columns} data={items} isLoading={isLoading} />
                    <Pagination page={page} totalPages={totalPages}
                                onPageChange={setPage} isLoading={isLoading} />
                </>
            )}
        </div>
    )
}