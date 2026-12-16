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
import { maintenanceService } from '@/services/maintenance.service'
import { useMaintenanceRefresh } from '@/hooks/useMaintenanceRefresh'

interface Props {
    requestId:     string
    requestNumber: string
    onClose:       () => void
}

export function ResolveMaintenanceDialog({ requestId, requestNumber, onClose }: Props) {
    const refresh = useMaintenanceRefresh()
    const [notes, setNotes]       = useState('')
    const [cost, setCost]         = useState('')
    const [contractor, setContractor] = useState('')
    const [phone, setPhone]       = useState('')
    const [error, setError]       = useState('')

    const mutation = useMutation({
        mutationFn: () => maintenanceService.resolve(requestId, {
            resolutionNotes: notes.trim(),
            cost:            cost === '' ? undefined : Number(cost),
            contractorName:  contractor.trim() || undefined,
            contractorPhone: phone.trim() || undefined
        }),
        onSuccess: () => {
            toast.success('تم إغلاق طلب الصيانة')
            refresh(requestId)
            onClose()
        }
    })

    const submit = () => {
        if (!notes.trim()) { setError('ملاحظات الحل مطلوبة'); return }
        if (cost !== '' && !(Number(cost) >= 0)) { setError('التكلفة لا يمكن أن تكون سالبة'); return }
        setError('')
        mutation.mutate()
    }

    const clear = <T,>(set: (v: T) => void) => (v: T) => { set(v); setError('') }

    return (
        <Modal open onClose={onClose} title={`إغلاق الطلب ${requestNumber}`}>
            <p className="text-sm text-gray-500 mb-4">
                سجّل ما تم إنجازه. بعد الإغلاق لا يمكن إعادة فتح الطلب، لكن يمكنك إضافة صور «بعد».
            </p>

            <div className="space-y-4">
                <div className="space-y-1.5">
                    <Label>ملاحظات الحل *</Label>
                    <Textarea rows={3} maxLength={1000} value={notes}
                              onChange={(e) => clear(setNotes)(e.target.value)}
                              placeholder="مثال: تم استبدال القاطع الكهربائي الرئيسي" />
                </div>

                <div className="space-y-1.5">
                    <Label>التكلفة (ر.س)</Label>
                    <Input type="number" min={0} step="0.01" dir="ltr" value={cost}
                           onChange={(e) => clear(setCost)(e.target.value)} placeholder="اختياري" />
                </div>

                <div className="grid grid-cols-2 gap-3">
                    <div className="space-y-1.5">
                        <Label>اسم المقاول</Label>
                        <Input maxLength={200} value={contractor}
                               onChange={(e) => setContractor(e.target.value)} />
                    </div>
                    <div className="space-y-1.5">
                        <Label>جوال المقاول</Label>
                        <Input dir="ltr" className="text-left" maxLength={20} value={phone}
                               onChange={(e) => setPhone(e.target.value)} />
                    </div>
                </div>

                {error && <p className="text-xs text-red-500">{error}</p>}
            </div>

            <div className="flex items-center gap-2 mt-5">
                <Button onClick={submit} disabled={mutation.isPending}
                        className="bg-primary-700 hover:bg-primary-800">
                    {mutation.isPending && <Loader2 className="w-4 h-4 ms-2 animate-spin" />}
                    إغلاق الطلب
                </Button>
                <Button variant="outline" onClick={onClose} disabled={mutation.isPending}>
                    رجوع
                </Button>
            </div>
        </Modal>
    )
}