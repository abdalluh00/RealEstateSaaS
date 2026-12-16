'use client'

import { useState } from 'react'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { ColumnDef } from '@tanstack/react-table'
import {
    MoreVertical, Eye, CheckCircle2, ClipboardCheck, UserX, XCircle,
    Calendar, Clock, MapPin,
    Plus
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
import { AppointmentDetailModal } from '@/components/appointments/AppointmentDetailModal'
import { CancelAppointmentDialog } from '@/components/appointments/CancelAppointmentDialog'
import { CompleteAppointmentDialog } from '@/components/appointments/CompleteAppointmentDialog'
import { appointmentService } from '@/services/appointment.service'
import { useAgents } from '@/hooks/useAgents'
import { usePermissions } from '@/hooks/usePermissions'
import { APPOINTMENT_STATUSES } from '@/constants/appointments'
import {
    dayEndParam, dayStartParam, formatDay, formatTime, parseApiDate, todayStr
} from '@/lib/dates'
import { AppointmentListItem } from '@/types/appointment.types'
import { cn } from '@/lib/utils'
import { ROUTES } from '@/constants/routes'
import { useRouter } from 'next/navigation'

const TABS = [
    { key: 'today',    label: 'اليوم' },
    { key: 'upcoming', label: 'القادمة' },
    { key: 'all',      label: 'الكل' }
] as const

type PresetTab = (typeof TABS)[number]['key']
type Tab       = PresetTab | 'custom'
type Action =
    | { type: 'detail' | 'complete' | 'cancel' | 'noshow'; item: AppointmentListItem }
    | null

export default function AppointmentsClient() {
     const router = useRouter()
    const queryClient = useQueryClient()
    const { user, canWrite, canAdmin, isAgent } = usePermissions()
    const agents = useAgents(canAdmin)

    const [tab, setTab]                 = useState<Tab>('today')
    const [from, setFrom]               = useState(todayStr())
    const [to, setTo]                   = useState(todayStr())
    const [status, setStatus]           = useState('')
    const [agentFilter, setAgentFilter] = useState('')
    const [onlyMine, setOnlyMine]       = useState(true)
    const [page, setPage]               = useState(1)
    const [action, setAction]           = useState<Action>(null)

    // day strings (not timestamps) live in state so the query key stays stable
    const selectTab = (t: PresetTab) => {
        setTab(t)
        setPage(1)
        if (t === 'today')         { setFrom(todayStr()); setTo(todayStr()) }
        else if (t === 'upcoming') { setFrom(todayStr()); setTo('') }
        else                       { setFrom(''); setTo('') }
    }

    // next appointment first for day-planning views, newest first for history
    const ascending = tab === 'today' || tab === 'upcoming'

    const agentId = isAgent
        ? (onlyMine ? user?.userId : undefined)
        : (agentFilter || undefined)

    const { data, isLoading } = useQuery({
        queryKey: ['appointments', page, from, to, status, agentId, ascending],
        queryFn:  () => appointmentService.getAppointments({
            page,
            pageSize: 10,
            from:     from ? dayStartParam(from) : undefined,
            to:       to ? dayEndParam(to) : undefined,
            status:   status || undefined,
            agentId,
            ascending
        }),
        enabled: !!user
    })

    const refresh = (id?: string) => {
        queryClient.invalidateQueries({ queryKey: ['appointments'] })
        queryClient.invalidateQueries({ queryKey: ['today-appointments'] })   // dashboard widget
        if (id) queryClient.invalidateQueries({ queryKey: ['appointment', id] })
    }

    // errors for both mutations show through the global handler
    const confirmMutation = useMutation({
        mutationFn: (item: AppointmentListItem) => appointmentService.confirm(item.id),
        onSuccess:  (_r, item) => { toast.success('تم تأكيد الموعد'); refresh(item.id) }
    })

    const noShowMutation = useMutation({
        mutationFn: (item: AppointmentListItem) => appointmentService.markNoShow(item.id),
        onSuccess:  (_r, item) => {
            toast.success('تم تسجيل عدم الحضور')
            refresh(item.id)
            setAction(null)
        },
        onError: () => setAction(null)
    })

    const columns: ColumnDef<AppointmentListItem>[] = [
        {
            id:     'when',
            header: 'الموعد',
            cell: ({ row }) => {
                const d = parseApiDate(row.original.scheduledAt)
                return (
                    <div>
                        <p className="text-sm font-medium text-gray-900">{formatDay(d)}</p>
                        <p className="flex items-center gap-1 text-xs text-gray-400 mt-0.5">
                            <Clock className="w-3 h-3" />
                            {formatTime(d)}
                            {row.original.durationMinutes ? ` · ${row.original.durationMinutes} د` : ''}
                        </p>
                    </div>
                )
            }
        },
        {
            id:     'client',
            header: 'العميل',
            cell: ({ row }) => (
                <div>
                    <p className="text-sm font-medium text-gray-900">{row.original.clientName}</p>
                    <p dir="ltr" className="text-xs text-gray-400 mt-0.5 text-end">
                        {row.original.clientPhone}
                    </p>
                </div>
            )
        },
        {
            id:     'property',
            header: 'العقار',
            cell: ({ row }) => (
                <div>
                    <p className="text-sm text-gray-900">{row.original.propertyTitle}</p>
                    <p className="flex items-center gap-1 text-xs text-gray-400 mt-0.5">
                        <MapPin className="w-3 h-3" />{row.original.propertyCity}
                    </p>
                </div>
            )
        },
        {
            accessorKey: 'agentName',
            header:      'الوكيل',
            cell: ({ row }) => (
                <span className="text-sm text-gray-600">{row.original.agentName}</span>
            )
        },
        {
            id:     'status',
            header: 'الحالة',
            cell: ({ row }) => (
                <div className="space-y-1">
                    <StatusBadge status={row.original.status} type="appointment" />
                    {row.original.result && (
                        <p className="text-xs text-gray-400">{row.original.result}</p>
                    )}
                </div>
            )
        },
        {
            id:     'actions',
            header: '',
            cell: ({ row }) => {
                const item      = row.original
                const pending   = item.statusKey === 'Pending'
                const confirmed = item.statusKey === 'Confirmed'

                return (
                    <DropdownMenu>
                        <DropdownMenuTrigger
                            className="w-8 h-8 inline-flex items-center justify-center rounded-md hover:bg-gray-100"
                            onClick={(e) => e.stopPropagation()}
                        >
                            <MoreVertical className="w-4 h-4" />
                        </DropdownMenuTrigger>
                        <DropdownMenuContent align="start">
                            <DropdownMenuItem
                                onClick={(e) => { e.stopPropagation(); setAction({ type: 'detail', item }) }}
                            >
                                <Eye className="w-4 h-4 ms-2" />عرض التفاصيل
                            </DropdownMenuItem>

                            {canWrite && pending && (
                                <DropdownMenuItem
                                    onClick={(e) => { e.stopPropagation(); confirmMutation.mutate(item) }}
                                >
                                    <CheckCircle2 className="w-4 h-4 ms-2" />تأكيد الموعد
                                </DropdownMenuItem>
                            )}
                            {canWrite && confirmed && (
                                <>
                                    <DropdownMenuItem
                                        onClick={(e) => { e.stopPropagation(); setAction({ type: 'complete', item }) }}
                                    >
                                        <ClipboardCheck className="w-4 h-4 ms-2" />إتمام الزيارة
                                    </DropdownMenuItem>
                                    <DropdownMenuItem
                                        onClick={(e) => { e.stopPropagation(); setAction({ type: 'noshow', item }) }}
                                    >
                                        <UserX className="w-4 h-4 ms-2" />لم يحضر
                                    </DropdownMenuItem>
                                </>
                            )}
                            {canWrite && (pending || confirmed) && (
                                <DropdownMenuItem
                                    className="text-red-600 focus:text-red-600"
                                    onClick={(e) => { e.stopPropagation(); setAction({ type: 'cancel', item }) }}
                                >
                                    <XCircle className="w-4 h-4 ms-2" />إلغاء الموعد
                                </DropdownMenuItem>
                            )}
                        </DropdownMenuContent>
                    </DropdownMenu>
                )
            }
        }
    ]

    const items      = data?.data?.items ?? []
    const totalPages = data?.data?.totalPages ?? 1
    const totalCount = data?.data?.totalCount ?? 0

    const emptyText =
        tab === 'today'    ? 'لا توجد مواعيد لهذا اليوم'
        : tab === 'upcoming' ? 'لا توجد مواعيد قادمة'
        : 'لم يتم العثور على مواعيد مطابقة'

    return (
        <div className="space-y-4">
           <PageHeader
    title="المواعيد"
    description={`${totalCount.toLocaleString('ar-SA')} موعد`}
    actions={canWrite && (
        <Button size="sm"
                onClick={() => router.push(`${ROUTES.APPOINTMENTS}/new`)}
                className="bg-primary-700 hover:bg-primary-800">
            <Plus className="w-4 h-4 ms-2" />حجز موعد
        </Button>
    )}
/>

            {/* Date presets */}
            <div className="flex flex-wrap gap-2">
                {TABS.map((t) => (
                    <button
                        key={t.key}
                        onClick={() => selectTab(t.key)}
                        className={cn(
                            'px-3 py-1.5 rounded-full text-sm border transition-colors',
                            tab === t.key
                                ? 'bg-primary-700 text-white border-primary-700'
                                : 'bg-white text-gray-600 border-gray-200 hover:bg-gray-50'
                        )}
                    >
                        {t.label}
                    </button>
                ))}
            </div>

            {/* Filters */}
            <div className="bg-white rounded-xl border border-gray-100 p-4 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
                <div className="space-y-1">
                    <span className="text-xs text-gray-400">من تاريخ</span>
                    <Input
                        type="date" dir="ltr" className="h-9 text-sm"
                        value={from}
                        onChange={(e) => { setFrom(e.target.value); setTab('custom'); setPage(1) }}
                    />
                </div>
                <div className="space-y-1">
                    <span className="text-xs text-gray-400">إلى تاريخ</span>
                    <Input
                        type="date" dir="ltr" className="h-9 text-sm"
                        value={to}
                        onChange={(e) => { setTo(e.target.value); setTab('custom'); setPage(1) }}
                    />
                </div>

                <div className="space-y-1">
                    <span className="text-xs text-gray-400">الحالة</span>
                    <Select
                        value={status || 'all'}
                        onValueChange={(v) => { setStatus(!v || v === 'all' ? '' : v); setPage(1) }}
                    >
                        <SelectTrigger className="h-9 text-sm"><SelectValue placeholder="الحالة" /></SelectTrigger>
                        <SelectContent>
                            <SelectItem value="all">كل الحالات</SelectItem>
                            {APPOINTMENT_STATUSES.map((s) => (
                                <SelectItem key={s.key} value={s.key}>{s.label}</SelectItem>
                            ))}
                        </SelectContent>
                    </Select>
                </div>

                {canAdmin ? (
                    <div className="space-y-1">
                        <span className="text-xs text-gray-400">الوكيل</span>
                        <Select
                            value={agentFilter || 'all'}
                            onValueChange={(v) => { setAgentFilter(!v || v === 'all' ? '' : v); setPage(1) }}
                        >
                            <SelectTrigger className="h-9 text-sm"><SelectValue placeholder="الوكيل" /></SelectTrigger>
                            <SelectContent>
                                <SelectItem value="all">كل الوكلاء</SelectItem>
                                {agents.map((a) => (
                                    <SelectItem key={a.id} value={a.id}>{a.fullName}</SelectItem>
                                ))}
                            </SelectContent>
                        </Select>
                    </div>
                ) : isAgent ? (
                    <div className="space-y-1">
                        <span className="text-xs text-gray-400">&nbsp;</span>
                        <Button
                            type="button"
                            variant="outline"
                            className={cn('h-9 text-sm w-full',
                                onlyMine && 'border-primary-700 text-primary-700')}
                            onClick={() => { setOnlyMine(!onlyMine); setPage(1) }}
                        >
                            مواعيدي فقط
                        </Button>
                    </div>
                ) : null}
            </div>

            {!isLoading && items.length === 0 ? (
                <EmptyState icon={Calendar} title="لا توجد مواعيد" description={emptyText} />
            ) : (
                <>
                    <DataTable
                        columns={columns}
                        data={items}
                        isLoading={isLoading}
                        onRowClick={(item) => setAction({ type: 'detail', item })}
                    />
                    <Pagination page={page} totalPages={totalPages}
                                onPageChange={setPage} isLoading={isLoading} />
                </>
            )}

            {/* Detail */}
            <AppointmentDetailModal
                appointmentId={action?.type === 'detail' ? action.item.id : null}
                onClose={() => setAction(null)}
            />

            {/* Cancel */}
            {action?.type === 'cancel' && (
                <CancelAppointmentDialog
                    item={action.item}
                    onClose={() => setAction(null)}
                    onDone={() => refresh(action.item.id)}
                />
            )}

            {/* Complete */}
            {action?.type === 'complete' && (
                <CompleteAppointmentDialog
                    item={action.item}
                    onClose={() => setAction(null)}
                    onDone={() => refresh(action.item.id)}
                />
            )}

            {/* No-show: irreversible, so it asks first */}
            <ConfirmDialog
                open={action?.type === 'noshow'}
                onClose={() => setAction(null)}
                onConfirm={() => action?.type === 'noshow' && noShowMutation.mutate(action.item)}
                loading={noShowMutation.isPending}
                variant="default"
                title="تسجيل عدم الحضور"
                description="لا يمكن التراجع عن هذا الإجراء. هل تريد تسجيل أن العميل لم يحضر؟"
            />
        </div>
    )
}