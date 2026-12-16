'use client'
import { useState } from 'react'
import { useQuery, useMutation } from '@tanstack/react-query'
import { useParams, useRouter } from 'next/navigation'
import Link from 'next/link'
import { ArrowRight, AlertCircle, FileText, RefreshCw, XCircle, BadgeDollarSign } from 'lucide-react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { PageLoader } from '@/components/common/LoadingSpinner'
import { EmptyState } from '@/components/common/EmptyState'
import { ConfirmDialog } from '@/components/common/ConfirmDialog'
import { InfoRow } from '@/components/common/InfoRow'
import { StatusBadge } from '@/components/common/StatusBadge'
import { ContractPayments } from '@/components/contracts/ContractPayments'
import { ContractCheques } from '@/components/contracts/ContractCheques'
import { CancelContractDialog } from '@/components/contracts/CancelContractDialog'
import { RenewContractDialog } from '@/components/contracts/RenewContractDialog'
import { contractService } from '@/services/contract.service'
import { usePermissions } from '@/hooks/usePermissions'
import { useContractRefresh } from '@/hooks/useContractRefresh'
import { formatDate, parseApiDate } from '@/lib/dates'
import { formatMoney } from '@/lib/format'
import { ROUTES } from '@/constants/routes'
import { cn } from '@/lib/utils'

const dateOrNull = (v: string | null) => (v ? formatDate(parseApiDate(v)) : null)

export default function ContractDetailClient() {
    const { id }  = useParams<{ id: string }>()
    const router  = useRouter()
    const refresh = useContractRefresh()
    const { canAdmin } = usePermissions()

    const [dialog, setDialog] = useState<'cancel' | 'renew' | 'commission' | null>(null)

    const { data, isLoading, isError } = useQuery({
        queryKey: ['contract', id],
        queryFn:  () => contractService.getContractById(id)
    })

    // errors show through the global handler
    const commissionMutation = useMutation({
        mutationFn: () => contractService.markCommissionPaid(id),
        onSuccess: () => {
            toast.success('تم تسجيل دفع العمولة')
            refresh(id)
            setDialog(null)
        },
        onError: () => setDialog(null)
    })

    if (isLoading) return <PageLoader />

    const c = data?.data
    if (isError || !c) {
        return (
            <EmptyState
                icon={AlertCircle}
                title="تعذر تحميل البيانات"
                description="العقد غير موجود أو ليس لديك صلاحية لعرضه"
                action={{ label: 'رجوع', onClick: () => router.back() }}
            />
        )
    }

    const active   = c.contractStatusKey === 'Active'
    const canRenew = c.contractTypeKey === 'Rent' &&
                     (c.contractStatusKey === 'Active' || c.contractStatusKey === 'Expired')
    const commissionPending = c.commissionStatusKey === 'Pending' &&
                              c.contractStatusKey !== 'Cancelled'

    const commissionText = c.commissionTypeKey === 'Percentage'
        ? `${c.commission}% (${formatMoney(c.amount * c.commission / 100)})`
        : formatMoney(c.commission)

    return (
        <div className="space-y-6 max-w-4xl">
            <div className="flex flex-wrap items-center justify-between gap-3">
                <button onClick={() => router.back()}
                        className="flex items-center gap-2 text-gray-500 hover:text-gray-900 text-sm transition-colors">
                    <ArrowRight className="w-4 h-4" />رجوع
                </button>

                {canAdmin && (
                    <div className="flex flex-wrap items-center gap-2">
                        {canRenew && (
                            <Button variant="outline" size="sm" onClick={() => setDialog('renew')}>
                                <RefreshCw className="w-4 h-4 ms-2" />تجديد العقد
                            </Button>
                        )}
                        {commissionPending && (
                            <Button variant="outline" size="sm" onClick={() => setDialog('commission')}>
                                <BadgeDollarSign className="w-4 h-4 ms-2" />تسجيل دفع العمولة
                            </Button>
                        )}
                        {active && (
                            <Button variant="outline" size="sm"
                                    className="text-red-600 border-red-200 hover:bg-red-50"
                                    onClick={() => setDialog('cancel')}>
                                <XCircle className="w-4 h-4 ms-2" />إلغاء العقد
                            </Button>
                        )}
                    </div>
                )}
            </div>

            {/* Hero */}
            <div className="bg-white rounded-2xl shadow-sm border border-gray-100 p-6">
                <div className="flex items-start gap-4">
                    <div className="w-14 h-14 bg-primary-50 rounded-2xl flex items-center justify-center shrink-0">
                        <FileText className="w-7 h-7 text-primary-700" />
                    </div>
                    <div className="flex-1 min-w-0">
                        <div className="flex flex-wrap items-center gap-2">
                            <h1 className="text-xl font-bold text-gray-900 font-mono">{c.contractNumber}</h1>
                            <StatusBadge status={c.contractStatus} type="contract" />
                            <span className={cn('status-badge',
                                c.contractTypeKey === 'Rent'
                                    ? 'bg-blue-100 text-blue-800'
                                    : 'bg-purple-100 text-purple-800')}>
                                {c.contractType}
                            </span>
                        </div>
                        {c.renewedFromContractId && (
                            <p className="text-sm text-gray-500 mt-2">
                                جُدد من العقد{' '}
                                <Link href={`${ROUTES.CONTRACTS}/${c.renewedFromContractId}`}
                                      className="text-primary-700 font-mono hover:underline">
                                    {c.renewedFromContractNumber}
                                </Link>
                            </p>
                        )}
                    </div>
                    <div className="text-end shrink-0">
                        <p className="text-2xl font-bold text-gray-900">{formatMoney(c.amount)}</p>
                        {c.paymentCycle && <p className="text-xs text-gray-400">دفع {c.paymentCycle}</p>}
                    </div>
                </div>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                <div className="bg-white rounded-2xl shadow-sm border border-gray-100 p-5 space-y-3">
                    <h2 className="font-semibold text-gray-900 mb-1">البيانات المالية</h2>
                    <InfoRow label="قيمة العقد" value={formatMoney(c.amount)} />
                    <InfoRow label="مبلغ التأمين"
                             value={c.securityDeposit != null ? formatMoney(c.securityDeposit) : null} />
                    <InfoRow label="دورة الدفع" value={c.paymentCycle} />
                    <InfoRow label="طريقة الدفع" value={c.paymentMethod} />
                    <div className="flex items-center justify-between text-sm gap-4 pt-3 border-t border-gray-100">
                        <span className="text-gray-500">العمولة ({c.commissionType})</span>
                        <span className="flex items-center gap-2">
                            <span className="font-medium text-gray-900">{commissionText}</span>
                            <span className={cn('status-badge',
                                c.commissionStatusKey === 'Paid'
                                    ? 'bg-green-100 text-green-800'
                                    : 'bg-yellow-100 text-yellow-800')}>
                                {c.commissionStatus}
                            </span>
                        </span>
                    </div>
                </div>

                <div className="bg-white rounded-2xl shadow-sm border border-gray-100 p-5 space-y-3">
                    <h2 className="font-semibold text-gray-900 mb-1">المدة</h2>
                    <InfoRow label="بداية العقد" value={dateOrNull(c.startDate)} />
                    <InfoRow label="نهاية العقد" value={dateOrNull(c.endDate) ?? 'بدون نهاية'} />
                    <InfoRow label="تاريخ الإنشاء" value={dateOrNull(c.createdAt)} />
                    {c.cancelledAt && (
                        <div className="pt-3 border-t border-gray-100 space-y-3">
                            <InfoRow label="تاريخ الإلغاء" value={dateOrNull(c.cancelledAt)} />
                            <InfoRow label="سبب الإلغاء" value={c.cancellationReason} />
                        </div>
                    )}
                </div>

                <div className="bg-white rounded-2xl shadow-sm border border-gray-100 p-5 space-y-3">
                    <h2 className="font-semibold text-gray-900 mb-1">العقار</h2>
                    <InfoRow label="العقار" value={c.propertyTitle} />
                    <InfoRow label="الكود" value={c.propertyCode} dir="ltr" />
                    <InfoRow label="النوع" value={c.propertyType} />
                    <InfoRow label="المدينة" value={c.propertyCity} />
                    {/* only apartments have a detail page so far */}
                    {c.propertyType === 'شقة' && (
                        <Link href={`${ROUTES.APARTMENTS}/${c.propertyId}`}
                              className="inline-block text-sm text-primary-700 hover:underline">
                            عرض العقار
                        </Link>
                    )}
                </div>

                <div className="bg-white rounded-2xl shadow-sm border border-gray-100 p-5 space-y-3">
                    <h2 className="font-semibold text-gray-900 mb-1">الأطراف</h2>
                    <InfoRow label="العميل" value={c.clientName} />
                    <InfoRow label="جوال العميل" value={c.clientPhone} dir="ltr" />
                    <InfoRow label="الوكيل" value={c.agentName} />
                    <InfoRow label="جوال الوكيل" value={c.agentPhone} dir="ltr" />
                    <Link href={`${ROUTES.CLIENTS}/${c.clientId}`}
                          className="inline-block text-sm text-primary-700 hover:underline">
                        عرض العميل
                    </Link>
                </div>
            </div>

            {c.notes && (
                <div className="bg-white rounded-2xl shadow-sm border border-gray-100 p-5">
                    <h2 className="font-semibold text-gray-900 mb-2">ملاحظات</h2>
                    <p className="text-sm text-gray-600">{c.notes}</p>
                </div>
            )}

           {/* Payments: rent contracts only */}
{canAdmin && c.contractTypeKey === 'Rent' && (
    <ContractPayments contractId={id} />
)}

{/* Cheques: available for both rent and sale contracts */}
{canAdmin && (
    <ContractCheques
        contractId={id}
        contractAmount={c.amount}
        canAdd={c.contractStatusKey === 'Active'}
        isRent={c.contractTypeKey === 'Rent'}
    />
)}

            {dialog === 'cancel' && (
                <CancelContractDialog
                    contractId={id}
                    contractNumber={c.contractNumber}
                    onClose={() => setDialog(null)}
                />
            )}
            {dialog === 'renew' && (
                <RenewContractDialog contract={c} onClose={() => setDialog(null)} />
            )}
            <ConfirmDialog
                open={dialog === 'commission'}
                onClose={() => setDialog(null)}
                onConfirm={() => commissionMutation.mutate()}
                loading={commissionMutation.isPending}
                variant="default"
                title="تسجيل دفع العمولة"
                description={`سيُسجَّل أن عمولة العقد ${c.contractNumber} (${commissionText}) قد دُفعت. لا يمكن التراجع عن هذا الإجراء.`}
            />
        </div>
    )
}