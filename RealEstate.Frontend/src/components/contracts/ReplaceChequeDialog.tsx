'use client'

import { useState } from 'react'
import { useMutation } from '@tanstack/react-query'
import { addDays } from 'date-fns'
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
import { dateInputToIso, toLocalDateStr, todayStr } from '@/lib/dates'
import { formatMoney } from '@/lib/format'
import { ChequeItem } from '@/types/cheque.types'

interface Props {
    cheque:     ChequeItem
    contractId: string
    onClose:    () => void
}

export function ReplaceChequeDialog({ cheque, contractId, onClose }: Props) {
    const refresh = useContractRefresh()
    const [number, setNumber]   = useState('')
    const [bank, setBank]       = useState(cheque.bankName)
    const [dueDate, setDueDate] = useState(toLocalDateStr(addDays(new Date(), 1)))
    const [notes, setNotes]     = useState('')
    const [error, setError]     = useState('')

    const mutation = useMutation({
        mutationFn: () => chequeService.replace(cheque.id, {
            newChequeNumber: number.trim(),
            newBankName:     bank.trim(),
            newDueDate:      dateInputToIso(dueDate),
            notes:           notes.trim() || undefined
        }),
        onSuccess: () => {
            toast.success('تم تسجيل الشيك البديل')
            refresh(contractId)
            onClose()
        }
    })

    const submit = () => {
        if (!number.trim()) { setError('رقم الشيك البديل مطلوب'); return }
        if (!bank.trim())   { setError('اسم البنك مطلوب'); return }
        if (!dueDate || dueDate <= todayStr()) {
            setError('تاريخ استحقاق الشيك البديل يجب أن يكون بعد اليوم'); return
        }
        setError('')
        mutation.mutate()
    }

    return (
        <Modal open onClose={onClose} title="استبدال شيك مرتجع">
            <p className="text-sm text-gray-500 mb-4">
                بديل عن الشيك رقم <span dir="ltr">{cheque.chequeNumber}</span>.
                يحتفظ البديل بنفس المبلغ ({formatMoney(cheque.amount)}) وبنفس الترتيب ({cheque.chequeOrder}).
            </p>

            <div className="space-y-4">
                <div className="space-y-1.5">
                    <Label>رقم الشيك البديل *</Label>
                    <Input dir="ltr" className="text-left" maxLength={100} value={number}
                           onChange={(e) => { setNumber(e.target.value); setError('') }} />
                </div>

                <div className="space-y-1.5">
                    <Label>البنك *</Label>
                    <Input list="saudi-banks-replace" maxLength={200} value={bank}
                           onChange={(e) => { setBank(e.target.value); setError('') }} />
                    <datalist id="saudi-banks-replace">
                        {SAUDI_BANKS.map((b) => <option key={b} value={b} />)}
                    </datalist>
                </div>

                <div className="space-y-1.5">
                    <Label>تاريخ الاستحقاق *</Label>
                    <Input type="date" dir="ltr" min={toLocalDateStr(addDays(new Date(), 1))}
                           value={dueDate}
                           onChange={(e) => { setDueDate(e.target.value); setError('') }} />
                </div>

                <div className="space-y-1.5">
                    <Label>ملاحظات</Label>
                    <Textarea rows={2} maxLength={600} value={notes}
                              onChange={(e) => setNotes(e.target.value)} />
                </div>

                {error && <p className="text-xs text-red-500">{error}</p>}
            </div>

            <div className="flex items-center gap-2 mt-5">
                <Button onClick={submit} disabled={mutation.isPending}
                        className="bg-primary-700 hover:bg-primary-800">
                    {mutation.isPending && <Loader2 className="w-4 h-4 ms-2 animate-spin" />}
                    تسجيل البديل
                </Button>
                <Button variant="outline" onClick={onClose} disabled={mutation.isPending}>
                    رجوع
                </Button>
            </div>
        </Modal>
    )
}