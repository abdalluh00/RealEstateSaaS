'use client'

import { useState } from 'react'
import { useMutation } from '@tanstack/react-query'
import { useRouter } from 'next/navigation'
import { addYears } from 'date-fns'
import { Loader2 } from 'lucide-react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import { Modal } from '@/components/common/Modal'
import { contractService } from '@/services/contract.service'
import { useContractRefresh } from '@/hooks/useContractRefresh'
import { dateInputToIso, parseApiDate, toLocalDateStr, todayStr } from '@/lib/dates'
import { ContractDetail } from '@/types/contract.types'
import { ROUTES } from '@/constants/routes'

interface Props {
    contract: ContractDetail
    onClose:  () => void
}

export function RenewContractDialog({ contract, onClose }: Props) {
    const router  = useRouter()
    const refresh = useContractRefresh()

    // the new period normally starts where the old one ends, and runs one year
    const initialStart = contract.endDate
        ? toLocalDateStr(parseApiDate(contract.endDate)) : todayStr()

    const [start, setStart]   = useState(initialStart)
    const [end, setEnd]       = useState(
        toLocalDateStr(addYears(new Date(`${initialStart}T00:00:00`), 1)))
    const [amount, setAmount] = useState(String(contract.amount))
    const [notes, setNotes]   = useState('')
    const [error, setError]   = useState('')

    const mutation = useMutation({
        mutationFn: () => contractService.renew(contract.id, {
            newStartDate: dateInputToIso(start),
            newEndDate:   dateInputToIso(end),
            newAmount:    Number(amount),
            notes:        notes.trim() || undefined
        }),
        onSuccess: (response) => {
            if (!response.success) {
                toast.error(response.errors[0] ?? 'حدث خطأ')
                return
            }
            toast.success('تم تجديد العقد')
            refresh(contract.id)
            onClose()
            router.push(`${ROUTES.CONTRACTS}/${response.data}`)
        }
    })

    const submit = () => {
        if (!start || !end)   { setError('تاريخ البداية والنهاية مطلوبان'); return }
        if (end <= start)     { setError('تاريخ النهاية يجب أن يكون بعد تاريخ البداية'); return }
        if (!(Number(amount) > 0)) { setError('المبلغ يجب أن يكون أكبر من صفر'); return }
        setError('')
        mutation.mutate()
    }

    return (
        <Modal open onClose={onClose} title={`تجديد العقد ${contract.contractNumber}`}>
            <p className="text-sm text-gray-500 mb-4">
                يُنشأ عقد جديد مع جدول دفعات جديد، ويصبح العقد الحالي «مجدد».
            </p>

            <div className="space-y-4">
                <div className="grid grid-cols-2 gap-3">
                    <div className="space-y-1.5">
                        <Label>بداية العقد الجديد *</Label>
                        <Input type="date" dir="ltr" value={start}
                               onChange={(e) => { setStart(e.target.value); setError('') }} />
                    </div>
                    <div className="space-y-1.5">
                        <Label>نهاية العقد الجديد *</Label>
                        <Input type="date" dir="ltr" value={end}
                               onChange={(e) => { setEnd(e.target.value); setError('') }} />
                    </div>
                </div>

                <div className="space-y-1.5">
                    <Label>إجمالي قيمة العقد الجديد (ر.س) *</Label>
                    <Input type="number" min={0} step="0.01" dir="ltr" value={amount}
                           onChange={(e) => { setAmount(e.target.value); setError('') }} />
                </div>

                <div className="space-y-1.5">
                    <Label>ملاحظات</Label>
                    <Textarea rows={2} value={notes} onChange={(e) => setNotes(e.target.value)} />
                </div>

                {error && <p className="text-xs text-red-500">{error}</p>}
            </div>

            <div className="flex items-center gap-2 mt-5">
                <Button onClick={submit} disabled={mutation.isPending}
                        className="bg-primary-700 hover:bg-primary-800">
                    {mutation.isPending && <Loader2 className="w-4 h-4 ms-2 animate-spin" />}
                    تجديد العقد
                </Button>
                <Button variant="outline" onClick={onClose} disabled={mutation.isPending}>
                    رجوع
                </Button>
            </div>
        </Modal>
    )
}