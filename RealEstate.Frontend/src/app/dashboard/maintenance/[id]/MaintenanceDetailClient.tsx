'use client'

import { useState } from 'react'
import { useQuery, useMutation } from '@tanstack/react-query'
import { useParams, useRouter } from 'next/navigation'
import Link from 'next/link'
import { AlertCircle, ArrowRight, CheckCircle2, UserPlus, Wrench, XCircle } from 'lucide-react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { PageLoader } from '@/components/common/LoadingSpinner'
import { EmptyState } from '@/components/common/EmptyState'
import { ConfirmDialog } from '@/components/common/ConfirmDialog'
import { InfoRow } from '@/components/common/InfoRow'
import { AssignMaintenanceDialog } from '@/components/maintenance/AssignMaintenanceDialog'
import { ResolveMaintenanceDialog } from '@/components/maintenance/ResolveMaintenanceDialog'
import { MaintenanceGallery } from '@/components/maintenance/MaintenanceGallery'
import { maintenanceService } from '@/services/maintenance.service'
import { usePermissions } from '@/hooks/usePermissions'
import { useMaintenanceRefresh } from '@/hooks/useMaintenanceRefresh'
import { MAINTENANCE_STATUS_STYLES, PRIORITY_STYLES } from '@/constants/maintenance'
import { formatDate, formatDateTime, parseApiDate } from '@/lib/dates'
import { formatMoney } from '@/lib/format'
import { ROUTES } from '@/constants/routes'
import { cn } from '@/lib/utils'

export default function MaintenanceDetailClient() {
    const { id }  = useParams<{ id: string }>()
    const router  = useRouter()
    const refresh = useMaintenanceRefresh()
    const { canWrite, canAdmin } = usePermissions()

    const [dialog, setDialog] = useState<'assign' | 'resolve' | 'cancel' | null>(null)

    const { data, isLoading, isError } = useQuery({
        queryKey: ['maintenance-item', id],
        queryFn:  () => maintenanceService.getById(id)
    })

    // errors show through the global handler
    const cancelMutation = useMutation({
        mutationFn: () => maintenanceService.cancel(id),
        onSuccess: () => {
            toast.success('تم إلغاء الطلب')
            refresh(id)
            setDialog(null)
        },
        onError: () => setDialog(null)
    })

    if (isLoading) return <PageLoader />

    const m = data?.data
    if (isError || !m) {
        return (
            <EmptyState
                icon={AlertCircle}
                title="تعذر تحميل البيانات"
                description="الطلب غير موجود أو ليس لديك صلاحية لعرضه"
                action={{ label: 'رجوع', onClick: () => router.back() }}
            />
        )
    }

    const active = m.statusKey === 'Open' || m.statusKey === 'InProgress'

    return (
        <div className="space-y-6 max-w-4xl">
            <div className="flex flex-wrap items-center justify-between gap-3">
                <button onClick={() => router.back()}
                        className="flex items-center gap-2 text-gray-500 hover:text-gray-900 text-sm transition-colors">
                    <ArrowRight className="w-4 h-4" />رجوع
                </button>

                {canAdmin && active && (
                    <div className="flex flex-wrap items-center gap-2">
                        <Button variant="outline" size="sm" onClick={() => setDialog('assign')}>
                            <UserPlus className="w-4 h-4 ms-2" />
                            {m.assignedToId ? 'إعادة الإسناد' : 'إسناد'}
                        </Button>
                        <Button variant="outline" size="sm" onClick={() => setDialog('resolve')}>
                            <CheckCircle2 className="w-4 h-4 ms-2" />إغلاق الطلب
                        </Button>
                        <Button variant="outline" size="sm"
                                className="text-red-600 border-red-200 hover:bg-red-50"
                                onClick={() => setDialog('cancel')}>
                            <XCircle className="w-4 h-4 ms-2" />إلغاء
                        </Button>
                    </div>
                )}
            </div>

            <div className="bg-white rounded-2xl shadow-sm border border-gray-100 p-6">
                <div className="flex items-start gap-4">
                    <div className="w-14 h-14 bg-primary-50 rounded-2xl flex items-center justify-center shrink-0">
                        <Wrench className="w-7 h-7 text-primary-700" />
                    </div>
                    <div className="flex-1 min-w-0">
                        <p className="text-xs font-mono text-gray-400">{m.requestNumber}</p>
                        <h1 className="text-xl font-bold text-gray-900 mt-0.5">{m.title}</h1>
                        <div className="flex flex-wrap items-center gap-2 mt-3">
                            <span className={cn('status-badge', MAINTENANCE_STATUS_STYLES[m.statusKey])}>
                                {m.status}
                            </span>
                            <span className={cn('status-badge', PRIORITY_STYLES[m.priorityKey])}>
                                {m.priority}
                            </span>
                            <span className="status-badge bg-gray-100 text-gray-600">{m.category}</span>
                        </div>
                    </div>
                </div>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                <div className="bg-white rounded-2xl shadow-sm border border-gray-100 p-5 space-y-3">
                    <h2 className="font-semibold text-gray-900 mb-1">تفاصيل الطلب</h2>
                    {m.description && (
                        <p className="text-sm text-gray-600 pb-3 border-b border-gray-100 whitespace-pre-line">
                            {m.description}
                        </p>
                    )}
                    <InfoRow label="تاريخ الطلب" value={formatDate(parseApiDate(m.createdAt))} />
                    <InfoRow label="العقار" value={m.propertyTitle} />
                    <InfoRow label="كود العقار" value={m.propertyCode} dir="ltr" />
                    <InfoRow label="العميل المبلّغ" value={m.clientName} />
                    {m.clientPhone && <InfoRow label="جوال العميل" value={m.clientPhone} dir="ltr" />}
                    {m.clientId && (
                        <Link href={`${ROUTES.CLIENTS}/${m.clientId}`}
                              className="inline-block text-sm text-primary-700 hover:underline">
                            عرض العميل
                        </Link>
                    )}
                </div>

                <div className="space-y-6">
                    <div className="bg-white rounded-2xl shadow-sm border border-gray-100 p-5 space-y-3">
                        <h2 className="font-semibold text-gray-900 mb-1">المسؤول عن التنفيذ</h2>
                        <InfoRow label="الاسم" value={m.assignedToName ?? 'غير مُسند'} />
                        <InfoRow label="الجوال" value={m.assignedToPhone} dir="ltr" />
                    </div>

                    {m.statusKey === 'Done' && (
                        <div className="bg-white rounded-2xl shadow-sm border border-gray-100 p-5 space-y-3">
                            <h2 className="font-semibold text-gray-900 mb-1">نتيجة الإصلاح</h2>
                            <InfoRow label="تاريخ الإغلاق"
                                     value={m.resolvedAt ? formatDateTime(parseApiDate(m.resolvedAt)) : null} />
                            <InfoRow label="التكلفة"
                                     value={m.cost != null ? formatMoney(m.cost) : null} />
                            <InfoRow label="المقاول" value={m.contractorName} />
                            <InfoRow label="جوال المقاول" value={m.contractorPhone} dir="ltr" />
                            {m.resolutionNotes && (
                                <p className="text-sm text-gray-600 pt-3 border-t border-gray-100 whitespace-pre-line">
                                    {m.resolutionNotes}
                                </p>
                            )}
                        </div>
                    )}
                </div>
            </div>

            <MaintenanceGallery
                requestId={id}
                media={m.media}
                canUpload={canWrite}
                canDelete={canAdmin}
            />

            {dialog === 'assign' && (
                <AssignMaintenanceDialog
                    requestId={id}
                    currentAssigneeId={m.assignedToId}
                    onClose={() => setDialog(null)}
                />
            )}
            {dialog === 'resolve' && (
                <ResolveMaintenanceDialog
                    requestId={id}
                    requestNumber={m.requestNumber}
                    onClose={() => setDialog(null)}
                />
            )}
            <ConfirmDialog
                open={dialog === 'cancel'}
                onClose={() => setDialog(null)}
                onConfirm={() => cancelMutation.mutate()}
                loading={cancelMutation.isPending}
                title="إلغاء الطلب"
                description={`سيُلغى الطلب ${m.requestNumber} ولا يمكن إعادة فتحه.`}
            />
        </div>
    )
}