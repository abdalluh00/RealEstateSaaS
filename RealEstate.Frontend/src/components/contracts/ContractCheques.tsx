
'use client'

import { useState } from 'react'
import { useQuery, useMutation } from '@tanstack/react-query'
import { Plus, Landmark, AlertTriangle } from 'lucide-react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { ConfirmDialog } from '@/components/common/ConfirmDialog'
import { LoadingSpinner } from '@/components/common/LoadingSpinner'
import { AddChequeDialog } from '@/components/contracts/AddChequeDialog'
import { BounceChequeDialog } from '@/components/contracts/BounceChequeDialog'
import { ReplaceChequeDialog } from '@/components/contracts/ReplaceChequeDialog'
import { chequeService } from '@/services/cheque.service'
import { paymentService } from '@/services/payment.service'
import { useContractRefresh } from '@/hooks/useContractRefresh'
import { CHEQUE_STATUS_STYLES } from '@/constants/cheques'
import { formatDate, parseApiDate } from '@/lib/dates'
import { formatMoney } from '@/lib/format'
import { ChequeItem, ChequeStatusKey } from '@/types/cheque.types'
import { cn } from '@/lib/utils'

type SimpleType = 'deposit' | 'clear' | 'cancel'
type ChequeAction = { type: SimpleType | 'bounce' | 'replace'; cheque: ChequeItem } | null

const isSimple = (t: string): t is SimpleType =>
    t === 'deposit' || t === 'clear' || t === 'cancel'

const DONE: Record<SimpleType, string> = {
    deposit: 'تم تسجيل إيداع الشيك',
    clear:   'تم تسجيل تحصيل الشيك',
    cancel:  'تم إلغاء الشيك'
}

function confirmCopy(type: SimpleType, c: ChequeItem) {
    const num = c.chequeNumber

    if (type === 'deposit') {
        const early = parseApiDate(c.dueDate) > new Date()

        return {
            title: 'إيداع الشيك',
            variant: 'default' as const,
            description: early
                ? `تاريخ استحقاق الشيك ${num} هو ${formatDate(parseApiDate(c.dueDate))} ولم يحن بعد. هل تريد تسجيل إيداعه الآن؟`
                : `سيُسجَّل إيداع الشيك ${num} في البنك.`
        }
    }

    if (type === 'clear') {
        return {
            title: 'تحصيل الشيك',
            variant: 'default' as const,
            description: `سيُسجَّل أن الشيك ${num} تم تحصيله.` +
                (c.paymentId
                    ? ' وسيُسجَّل دفع الدفعة المرتبطة به تلقائياً.'
                    : ' بعد ذلك سجّل الدفعة المقابلة من جدول الدفعات.')
        }
    }

    return {
        title: 'إلغاء الشيك',
        variant: 'destructive' as const,
        description: `سيُلغى الشيك ${num}. لا يمكن التراجع عن هذا الإجراء.`
    }
}

interface Props {
    contractId:     string
    contractAmount: number
    canAdd:         boolean
    isRent:         boolean
}

export function ContractCheques({
    contractId,
    contractAmount,
    canAdd,
    isRent
}: Props) {
    const refresh = useContractRefresh()
    const [showAdd, setShowAdd] = useState(false)
    const [action, setAction] = useState<ChequeAction>(null)

    const { data, isLoading } = useQuery({
        queryKey: ['cheques', contractId],
        queryFn: () => chequeService.getByContract(contractId)
    })

    const cheques = data?.data ?? []

    // Shares the cache with the payments section on the same page.
    const { data: paymentsRes } = useQuery({
        queryKey: ['payments', contractId],
        queryFn: () => paymentService.getByContract(contractId),
        enabled: isRent
    })

    const payments = paymentsRes?.data ?? []

    const paymentNumber = new Map(
        payments.map((p) => [p.id, p.paymentNumber])
    )

    const covered = new Set(
        cheques
            .filter((c) =>
                c.paymentId &&
                c.statusKey !== 'Bounced' &&
                c.statusKey !== 'Cancelled'
            )
            .map((c) => c.paymentId as string)
    )

    const openPayments = payments.filter(
        (p) =>
            (p.paymentStatusKey === 'Pending' ||
                p.paymentStatusKey === 'Overdue') &&
            !covered.has(p.id)
    )

    // Errors show through the global handler.
    const simple = useMutation({
        mutationFn: ({ type, cheque }: { type: SimpleType; cheque: ChequeItem }) =>
            type === 'deposit' ? chequeService.deposit(cheque.id)
          : type === 'clear'   ? chequeService.clear(cheque.id)
          :                      chequeService.cancel(cheque.id),

        onSuccess: (_r, { type }) => {
            toast.success(DONE[type])
            refresh(contractId)
            setAction(null)
        },

        onError: () => setAction(null)
    })

    // Chain lookups: a replacement points back to the cheque it replaced.
    const byId = new Map(cheques.map((c) => [c.id, c]))
    const replaces = new Map<string, ChequeItem>()

    cheques.forEach((c) => {
        if (c.replacedByChequeId) {
            replaces.set(c.replacedByChequeId, c)
        }
    })

    const total = (...keys: ChequeStatusKey[]) =>
        cheques
            .filter((c) => keys.includes(c.statusKey))
            .reduce((s, c) => s + c.amount, 0)

    const unreplaced = cheques.filter(
        (c) => c.statusKey === 'Bounced' && !c.replacedByChequeId
    ).length

    const nextOrder = Math.max(0, ...cheques.map((c) => c.chequeOrder)) + 1

    const takenOrders = cheques
        .filter((c) => c.statusKey !== 'Bounced' && c.statusKey !== 'Cancelled')
        .map((c) => c.chequeOrder)

    const simpleAction = action && isSimple(action.type)
        ? { type: action.type, cheque: action.cheque }
        : null

    const copy = simpleAction
        ? confirmCopy(simpleAction.type, simpleAction.cheque)
        : null

    const detailLines = (c: ChequeItem) => {
        const lines: string[] = []

        if (c.depositedAt) {
            lines.push(`أُودع في ${formatDate(parseApiDate(c.depositedAt))}`)
        }

        if (c.clearedAt) {
            lines.push(`حُصّل في ${formatDate(parseApiDate(c.clearedAt))}`)
        }

        if (c.bouncedAt) {
            lines.push(
                `ارتد في ${formatDate(parseApiDate(c.bouncedAt))}${c.bounceReason ? ` — ${c.bounceReason}` : ''}`
            )
        }

        if (c.cancelledAt) {
            lines.push(`أُلغي في ${formatDate(parseApiDate(c.cancelledAt))}`)
        }

        return lines
    }

    return (
        <div className="bg-white rounded-2xl shadow-sm border border-gray-100 p-5 space-y-4">
            <div className="flex items-center justify-between">
                <h2 className="font-semibold text-gray-900">الشيكات</h2>

                {canAdd && (
                    <Button
                        size="sm"
                        className="bg-primary-700 hover:bg-primary-800"
                        onClick={() => setShowAdd(true)}
                    >
                        <Plus className="w-4 h-4 ms-2" />
                        إضافة شيك
                    </Button>
                )}
            </div>

            {cheques.length > 0 && (
                <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
                    <div className="rounded-xl bg-green-50 p-3">
                        <p className="text-xs text-green-700">محصّل</p>
                        <p className="font-bold text-green-800">
                            {formatMoney(total('Cleared'))}
                        </p>
                    </div>

                    <div className="rounded-xl bg-blue-50 p-3">
                        <p className="text-xs text-blue-700">مودع قيد التحصيل</p>
                        <p className="font-bold text-blue-800">
                            {formatMoney(total('Deposited'))}
                        </p>
                    </div>

                    <div className="rounded-xl bg-yellow-50 p-3">
                        <p className="text-xs text-yellow-700">معلق</p>
                        <p className="font-bold text-yellow-800">
                            {formatMoney(total('Pending'))}
                        </p>
                    </div>

                    <div className="rounded-xl bg-gray-50 p-3">
                        <p className="text-xs text-gray-500">قيمة العقد</p>
                        <p className="font-bold text-gray-900">
                            {formatMoney(contractAmount)}
                        </p>
                    </div>
                </div>
            )}

            {unreplaced > 0 && (
                <div className="flex items-start gap-2 text-sm text-amber-800 bg-amber-50 border border-amber-100 rounded-xl p-3">
                    <AlertTriangle className="w-4 h-4 mt-0.5 shrink-0" />
                    يوجد {unreplaced.toLocaleString('ar-SA')} شيك مرتد لم يُسجَّل له بديل.
                </div>
            )}

            {isLoading ? (
                <LoadingSpinner className="py-6" />
            ) : cheques.length === 0 ? (
                <div className="flex flex-col items-center gap-2 py-8 text-center">
                    <Landmark className="w-8 h-8 text-gray-300" />
                    <p className="text-sm text-gray-400">
                        لا توجد شيكات مسجلة لهذا العقد
                    </p>
                </div>
            ) : (
                <div className="rounded-xl border border-gray-100 divide-y divide-gray-50">
                    {cheques.map((c) => {
                        const replacedBy = c.replacedByChequeId
                            ? byId.get(c.replacedByChequeId)
                            : undefined

                        const original = replaces.get(c.id)
                        const lines = detailLines(c)

                        return (
                            <div key={c.id} className="p-4 space-y-2">
                                <div className="flex flex-wrap items-start justify-between gap-3">
                                    <div className="flex items-start gap-3">
                                        <span className="w-8 h-8 rounded-lg bg-gray-100 text-gray-600 text-sm font-semibold flex items-center justify-center shrink-0">
                                            {c.chequeOrder}
                                        </span>

                                        <div>
                                            <p className="text-sm font-medium text-gray-900">
                                                <span dir="ltr">{c.chequeNumber}</span>
                                                {' · '}
                                                {c.bankName}
                                            </p>

                                            <p className="text-xs text-gray-400 mt-0.5">
                                                استحقاق {formatDate(parseApiDate(c.dueDate))}
                                            </p>
                                        </div>
                                    </div>

                                    <div className="text-end">
                                        <p className="text-sm font-bold text-gray-900">
                                            {formatMoney(c.amount)}
                                        </p>

                                        <span className={cn(
                                            'status-badge mt-1',
                                            CHEQUE_STATUS_STYLES[c.statusKey]
                                        )}>
                                            {c.status}
                                        </span>
                                    </div>
                                </div>

                                {(lines.length > 0 || replacedBy || original || c.notes || c.paymentId) && (
                                    <div className="ps-11 space-y-0.5 text-xs text-gray-500">
                                        {lines.map((l) => (
                                            <p key={l}>{l}</p>
                                        ))}

                                        {replacedBy && (
                                            <p className="text-primary-700">
                                                استُبدل بالشيك رقم{' '}
                                                <span dir="ltr">{replacedBy.chequeNumber}</span>
                                            </p>
                                        )}

                                        {original && (
                                            <p className="text-primary-700">
                                                بديل عن الشيك المرتد رقم{' '}
                                                <span dir="ltr">{original.chequeNumber}</span>
                                            </p>
                                        )}

                                        {c.notes && (
                                            <p className="whitespace-pre-line">{c.notes}</p>
                                        )}

                                        {c.paymentId && paymentNumber.has(c.paymentId) && (
                                            <p className="text-primary-700">
                                                يغطي الدفعة رقم {paymentNumber.get(c.paymentId)}
                                            </p>
                                        )}
                                    </div>
                                )}

                                <div className="ps-11 flex flex-wrap gap-2">
                                    {c.statusKey === 'Pending' && (
                                        <>
                                            <Button
                                                size="sm"
                                                className="h-8 bg-primary-700 hover:bg-primary-800"
                                                onClick={() => setAction({ type: 'deposit', cheque: c })}
                                            >
                                                إيداع
                                            </Button>

                                            <Button
                                                size="sm"
                                                variant="outline"
                                                className="h-8 text-red-600 border-red-200 hover:bg-red-50"
                                                onClick={() => setAction({ type: 'cancel', cheque: c })}
                                            >
                                                إلغاء
                                            </Button>
                                        </>
                                    )}

                                    {c.statusKey === 'Deposited' && (
                                        <>
                                            <Button
                                                size="sm"
                                                className="h-8 bg-green-700 hover:bg-green-800 text-white"
                                                onClick={() => setAction({ type: 'clear', cheque: c })}
                                            >
                                                تحصيل
                                            </Button>

                                            <Button
                                                size="sm"
                                                variant="outline"
                                                className="h-8 text-red-600 border-red-200 hover:bg-red-50"
                                                onClick={() => setAction({ type: 'bounce', cheque: c })}
                                            >
                                                ارتداد
                                            </Button>
                                        </>
                                    )}

                                    {c.statusKey === 'Bounced' && !c.replacedByChequeId && (
                                        <Button
                                            size="sm"
                                            className="h-8 bg-primary-700 hover:bg-primary-800"
                                            onClick={() => setAction({ type: 'replace', cheque: c })}
                                        >
                                            تسجيل بديل
                                        </Button>
                                    )}
                                </div>
                            </div>
                        )
                    })}
                </div>
            )}

            {showAdd && (
                <AddChequeDialog
                    contractId={contractId}
                    contractAmount={contractAmount}
                    nextOrder={nextOrder}
                    takenOrders={takenOrders}
                    openPayments={openPayments}
                    onClose={() => setShowAdd(false)}
                />
            )}

            {action?.type === 'bounce' && (
                <BounceChequeDialog
                    cheque={action.cheque}
                    contractId={contractId}
                    onClose={() => setAction(null)}
                />
            )}

            {action?.type === 'replace' && (
                <ReplaceChequeDialog
                    cheque={action.cheque}
                    contractId={contractId}
                    onClose={() => setAction(null)}
                />
            )}

            <ConfirmDialog
                open={!!simpleAction}
                onClose={() => setAction(null)}
                onConfirm={() => simpleAction && simple.mutate(simpleAction)}
                loading={simple.isPending}
                variant={copy?.variant ?? 'default'}
                title={copy?.title ?? ''}
                description={copy?.description ?? ''}
            />
        </div>
    )
}
