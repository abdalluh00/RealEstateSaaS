'use client'

import { useState } from 'react'
import { useQuery, useMutation } from '@tanstack/react-query'
import { ColumnDef } from '@tanstack/react-table'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { DataTable } from '@/components/common/DataTable'
import { StatusBadge } from '@/components/common/StatusBadge'
import { ConfirmDialog } from '@/components/common/ConfirmDialog'
import { MarkPaymentPaidDialog } from '@/components/contracts/MarkPaymentPaidDialog'
import { paymentService } from '@/services/payment.service'
import { useContractRefresh } from '@/hooks/useContractRefresh'
import { formatDate, parseApiDate } from '@/lib/dates'
import { formatMoney } from '@/lib/format'
import { PaymentItem } from '@/types/contract.types'

export function ContractPayments({ contractId }: { contractId: string }) {
    const refresh = useContractRefresh()
    const [payTarget, setPayTarget]       = useState<PaymentItem | null>(null)
    const [cancelTarget, setCancelTarget] = useState<PaymentItem | null>(null)

    const { data, isLoading } = useQuery({
        queryKey: ['payments', contractId],
        queryFn:  () => paymentService.getByContract(contractId)
    })

    const { data: summaryRes } = useQuery({
        queryKey: ['payment-summary', contractId],
        queryFn:  () => paymentService.getSummary(contractId)
    })

    const cancelMutation = useMutation({
        mutationFn: (p: PaymentItem) => paymentService.cancel(p.id),
        onSuccess: () => {
            toast.success('تم إلغاء الدفعة')
            refresh(contractId)
            setCancelTarget(null)
        },
        onError: () => setCancelTarget(null)
    })

    const payments = data?.data ?? []
    const summary  = summaryRes?.data

    // progress counts only installments that still apply
    const applicable = summary ? summary.totalPayments - summary.cancelledCount : 0
    const progress   = summary && applicable > 0
        ? Math.round((summary.paidCount / applicable) * 100) : 0

    const columns: ColumnDef<PaymentItem>[] = [
        {
            accessorKey: 'paymentNumber',
            header:      '#',
            cell: ({ row }) => (
                <span className="text-sm text-gray-500">{row.original.paymentNumber}</span>
            )
        },
        {
            accessorKey: 'dueDate',
            header:      'تاريخ الاستحقاق',
            cell: ({ row }) => (
                <span className="text-sm text-gray-900">
                    {formatDate(parseApiDate(row.original.dueDate))}
                </span>
            )
        },
        {
            accessorKey: 'amount',
            header:      'المبلغ',
            cell: ({ row }) => (
                <span className="text-sm font-semibold text-gray-900">
                    {formatMoney(row.original.amount)}
                </span>
            )
        },
        {
            id:     'status',
            header: 'الحالة',
            cell: ({ row }) => (
                <StatusBadge status={row.original.paymentStatus} type="payment" />
            )
        },
        {
            id:     'paid',
            header: 'تفاصيل الدفع',
            cell: ({ row }) => {
                const p = row.original
                if (!p.paidDate) return <span className="text-sm text-gray-300">—</span>
                return (
                    <div className="text-xs text-gray-500">
                        <p>{formatDate(parseApiDate(p.paidDate))}</p>
                        <p>{[p.paymentMethod, p.reference].filter(Boolean).join(' · ')}</p>
                    </div>
                )
            }
        },
        {
            id:     'actions',
            header: '',
            cell: ({ row }) => {
                const p    = row.original
                const open = p.paymentStatusKey === 'Pending' || p.paymentStatusKey === 'Overdue'
                if (!open) return null
                return (
                    <div className="flex items-center gap-1.5">
                        <Button size="sm" className="h-8 bg-primary-700 hover:bg-primary-800"
                                onClick={() => setPayTarget(p)}>
                            تسجيل دفع
                        </Button>
                        <Button size="sm" variant="outline"
                                className="h-8 text-red-600 border-red-200 hover:bg-red-50"
                                onClick={() => setCancelTarget(p)}>
                            إلغاء
                        </Button>
                    </div>
                )
            }
        }
    ]

    return (
        <div className="bg-white rounded-2xl shadow-sm border border-gray-100 p-5 space-y-4">
            <h2 className="font-semibold text-gray-900">جدول الدفعات</h2>

            {summary && summary.totalPayments > 0 && (
                <div className="space-y-3">
                    <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
                        <div className="rounded-xl bg-green-50 p-3">
                            <p className="text-xs text-green-700">المحصّل</p>
                            <p className="font-bold text-green-800">{formatMoney(summary.collectedAmount)}</p>
                        </div>
                        <div className="rounded-xl bg-gray-50 p-3">
                            <p className="text-xs text-gray-500">المتبقي</p>
                            <p className="font-bold text-gray-900">{formatMoney(summary.remainingAmount)}</p>
                        </div>
                        <div className="rounded-xl bg-red-50 p-3">
                            <p className="text-xs text-red-700">دفعات متأخرة</p>
                            <p className="font-bold text-red-800">
                                {summary.overdueCount.toLocaleString('ar-SA')}
                            </p>
                        </div>
                        <div className="rounded-xl bg-blue-50 p-3">
                            <p className="text-xs text-blue-700">المدفوع</p>
                            <p className="font-bold text-blue-800">
                                {summary.paidCount.toLocaleString('ar-SA')} / {applicable.toLocaleString('ar-SA')}
                            </p>
                        </div>
                    </div>
                    <div className="h-2 rounded-full bg-gray-100 overflow-hidden">
                        <div className="h-full bg-green-500 transition-all" style={{ width: `${progress}%` }} />
                    </div>
                </div>
            )}

            <DataTable columns={columns} data={payments} isLoading={isLoading} />

            {payTarget && (
                <MarkPaymentPaidDialog
                    payment={payTarget}
                    contractId={contractId}
                    onClose={() => setPayTarget(null)}
                />
            )}

            <ConfirmDialog
                open={!!cancelTarget}
                onClose={() => setCancelTarget(null)}
                onConfirm={() => cancelTarget && cancelMutation.mutate(cancelTarget)}
                loading={cancelMutation.isPending}
                title="إلغاء الدفعة"
                description="لن تُحتسب هذه الدفعة ضمن المبالغ المستحقة. هل تريد المتابعة؟"
            />
        </div>
    )
}