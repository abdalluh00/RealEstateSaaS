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
import { paymentService } from '@/services/payment.service'
import { useContractRefresh } from '@/hooks/useContractRefresh'
import { MANUAL_PAYMENT_METHODS } from '@/constants/contracts'
import { dateInputToIso, todayStr } from '@/lib/dates'
import { formatMoney } from '@/lib/format'
import { PaymentItem, PaymentMethodKey } from '@/types/contract.types'
import { cn } from '@/lib/utils'

interface Props {
    payment:    PaymentItem
    contractId: string
    onClose:    () => void
}

export function MarkPaymentPaidDialog({ payment, contractId, onClose }: Props) {
    const refresh = useContractRefresh()
    const [paidDate, setPaidDate]   = useState(todayStr())
    const [method, setMethod]       = useState<PaymentMethodKey | ''>('')
    const [reference, setReference] = useState('')
    const [notes, setNotes]         = useState('')
    const [error, setError]         = useState('')

    const mutation = useMutation({
        mutationFn: () => paymentService.markPaid(payment.id, {
            paidDate:      dateInputToIso(paidDate),
            paymentMethod: method as PaymentMethodKey,
            reference:     reference.trim() || undefined,
            notes:         notes.trim() || undefined
        }),
        onSuccess: () => {
            toast.success('تم تسجيل الدفع')
            refresh(contractId)
            onClose()
        }
    })

    const submit = () => {
        if (!method)   { setError('طريقة الدفع مطلوبة'); return }
        if (!paidDate) { setError('تاريخ الدفع مطلوب'); return }
        if (paidDate > todayStr()) { setError('تاريخ الدفع لا يمكن أن يكون في المستقبل'); return }
        setError('')
        mutation.mutate()
    }

    return (
        <Modal open onClose={onClose} title={`تسجيل دفع الدفعة رقم ${payment.paymentNumber}`}>
            <p className="text-sm text-gray-500 mb-4">
                المبلغ المستحق: <span className="font-semibold text-gray-900">{formatMoney(payment.amount)}</span>
            </p>

            <div className="space-y-4">
                <div className="space-y-1.5">
                    <Label>طريقة الدفع *</Label>
                    <div className="grid grid-cols-3 gap-2">
                        {MANUAL_PAYMENT_METHODS.map((m) => (
                            <button
                                key={m.key}
                                type="button"
                                onClick={() => { setMethod(m.key); setError('') }}
                                className={cn(
                                    'px-2 py-2 rounded-xl text-sm border transition-colors',
                                    method === m.key
                                        ? 'bg-primary-700 text-white border-primary-700'
                                        : 'bg-white text-gray-600 border-gray-200 hover:bg-gray-50'
                                )}
                            >
                                {m.label}
                            </button>
                        ))}
                    </div>
                </div>

                <div className="space-y-1.5">
                    <Label>تاريخ الدفع *</Label>
                    <Input type="date" dir="ltr" max={todayStr()} value={paidDate}
                           onChange={(e) => { setPaidDate(e.target.value); setError('') }} />
                </div>

                <div className="space-y-1.5">
                    <Label>المرجع (رقم الحوالة أو الشيك)</Label>
                    <Input dir="ltr" className="text-left" maxLength={200} value={reference}
                           onChange={(e) => setReference(e.target.value)} />
                </div>

                <div className="space-y-1.5">
                    <Label>ملاحظات</Label>
                    <Textarea rows={2} maxLength={1000} value={notes}
                              onChange={(e) => setNotes(e.target.value)} />
                </div>

                {error && <p className="text-xs text-red-500">{error}</p>}
            </div>

            <div className="flex items-center gap-2 mt-5">
                <Button onClick={submit} disabled={mutation.isPending}
                        className="bg-primary-700 hover:bg-primary-800">
                    {mutation.isPending && <Loader2 className="w-4 h-4 ms-2 animate-spin" />}
                    حفظ
                </Button>
                <Button variant="outline" onClick={onClose} disabled={mutation.isPending}>
                    رجوع
                </Button>
            </div>
        </Modal>
    )
}