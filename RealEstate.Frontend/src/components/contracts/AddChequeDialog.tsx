
'use client'

import { useState } from 'react'
import { useMutation } from '@tanstack/react-query'
import { Loader2 } from 'lucide-react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import { Modal } from '@/components/common/Modal'
import { chequeService } from '@/services/cheque.service'
import { useContractRefresh } from '@/hooks/useContractRefresh'
import { SAUDI_BANKS } from '@/constants/cheques'
import {
    dateInputToIso,
    todayStr,
    formatDate,
    parseApiDate,
    toLocalDateStr,
} from '@/lib/dates'
import { formatMoney } from '@/lib/format'
import { PaymentItem } from '@/types/contract.types'

interface Props {
    contractId: string
    contractAmount: number
    nextOrder: number
    takenOrders: number[]
    openPayments: PaymentItem[]
    onClose: () => void
}

export function AddChequeDialog({
    contractId,
    contractAmount,
    nextOrder,
    takenOrders,
    openPayments,
    onClose,
}: Props) {
    const refresh = useContractRefresh()

    const [number, setNumber] = useState('')
    const [bank, setBank] = useState('')
    const [amount, setAmount] = useState('')
    const [dueDate, setDueDate] = useState(todayStr())
    const [order, setOrder] = useState(String(nextOrder))
    const [notes, setNotes] = useState('')
    const [error, setError] = useState('')
    const [paymentId, setPaymentId] = useState('')

    const linked = openPayments.find((p) => p.id === paymentId)

    const choosePayment = (id: string) => {
        setPaymentId(id)
        setError('')

        const p = openPayments.find((x) => x.id === id)

        if (p) {
            setAmount(String(p.amount))
            setDueDate(toLocalDateStr(parseApiDate(p.dueDate)))
        }
    }

    const mutation = useMutation({
        mutationFn: () => chequeService.add({
            contractId,
            chequeNumber: number.trim(),
            bankName: bank.trim(),
            amount: Number(amount),
            dueDate: dateInputToIso(dueDate),
            chequeOrder: Number(order),
            paymentId: paymentId || undefined,
            notes: notes.trim() || undefined,
        }),
        onSuccess: () => {
            toast.success('تمت إضافة الشيك')
            refresh(contractId)
            onClose()
        },
    })

    const submit = () => {
        const ord = Number(order)

        if (!number.trim()) {
            setError('رقم الشيك مطلوب')
            return
        }

        if (!bank.trim()) {
            setError('اسم البنك مطلوب')
            return
        }

        if (!(Number(amount) > 0)) {
            setError('المبلغ يجب أن يكون أكبر من صفر')
            return
        }

        if (!dueDate) {
            setError('تاريخ الاستحقاق مطلوب')
            return
        }

        if (!Number.isInteger(ord) || ord < 1) {
            setError('ترتيب الشيك يجب أن يكون رقماً صحيحاً أكبر من صفر')
            return
        }

        if (takenOrders.includes(ord)) {
            setError('ترتيب الشيك مستخدم بالفعل')
            return
        }

        setError('')
        mutation.mutate()
    }

    const clear = <T,>(set: (v: T) => void) => (v: T) => {
        set(v)
        setError('')
    }

    return (
        <Modal open onClose={onClose} title="إضافة شيك">
            <div className="space-y-4">

                {/* Linked installment */}
                {openPayments.length > 0 && (
                    <div className="space-y-1.5">
                        <Label>الدفعة التي يغطيها الشيك</Label>

                        <select
                            value={paymentId}
                            onChange={(e) => choosePayment(e.target.value)}
                            className="w-full h-9 rounded-md border border-gray-200 bg-white px-3 text-sm"
                        >
                            <option value="">بدون ربط بدفعة</option>

                            {openPayments.map((p) => (
                                <option key={p.id} value={p.id}>
                                    {`الدفعة ${p.paymentNumber} — ${formatDate(parseApiDate(p.dueDate))} — ${formatMoney(p.amount)}`}
                                </option>
                            ))}
                        </select>

                        <p className="text-xs text-gray-400">
                            عند تحصيل الشيك تُسجَّل هذه الدفعة كمدفوعة تلقائياً.
                        </p>
                    </div>
                )}

                <div className="grid grid-cols-2 gap-3">
                    <div className="space-y-1.5">
                        <Label>رقم الشيك *</Label>
                        <Input
                            dir="ltr"
                            className="text-left"
                            maxLength={100}
                            value={number}
                            onChange={(e) => clear(setNumber)(e.target.value)}
                        />
                    </div>

                    <div className="space-y-1.5">
                        <Label>الترتيب *</Label>
                        <Input
                            type="number"
                            min={1}
                            dir="ltr"
                            value={order}
                            onChange={(e) => clear(setOrder)(e.target.value)}
                        />
                    </div>
                </div>

                <div className="space-y-1.5">
                    <Label>البنك *</Label>
                    <Input
                        list="saudi-banks"
                        maxLength={200}
                        value={bank}
                        onChange={(e) => clear(setBank)(e.target.value)}
                    />
                    <datalist id="saudi-banks">
                        {SAUDI_BANKS.map((b) => (
                            <option key={b} value={b} />
                        ))}
                    </datalist>
                </div>

                <div className="grid grid-cols-2 gap-3">
                    <div className="space-y-1.5">
                        <Label>المبلغ (ر.س) *</Label>
                        <Input
                            type="number"
                            min={0}
                            step="0.01"
                            dir="ltr"
                            value={amount}
                            readOnly={!!linked}
                            className={linked ? 'bg-gray-50' : undefined}
                            onChange={(e) => clear(setAmount)(e.target.value)}
                        />
                        <p className="text-xs text-gray-400">
                            قيمة العقد: {formatMoney(contractAmount)}
                        </p>
                    </div>

                    <div className="space-y-1.5">
                        <Label>تاريخ الاستحقاق *</Label>
                        <Input
                            type="date"
                            dir="ltr"
                            value={dueDate}
                            readOnly={!!linked}
                            onChange={(e) => clear(setDueDate)(e.target.value)}
                        />
                    </div>
                </div>

                <div className="space-y-1.5">
                    <Label>ملاحظات</Label>
                    <Textarea
                        rows={2}
                        maxLength={600}
                        value={notes}
                        onChange={(e) => setNotes(e.target.value)}
                    />
                </div>

                {error && (
                    <p className="text-xs text-red-500">{error}</p>
                )}
            </div>

            <div className="flex items-center gap-2 mt-5">
                <Button
                    onClick={submit}
                    disabled={mutation.isPending}
                    className="bg-primary-700 hover:bg-primary-800"
                >
                    {mutation.isPending && (
                        <Loader2 className="w-4 h-4 ms-2 animate-spin" />
                    )}
                    إضافة
                </Button>

                <Button
                    variant="outline"
                    onClick={onClose}
                    disabled={mutation.isPending}
                >
                    رجوع
                </Button>
            </div>
        </Modal>
    )
}
