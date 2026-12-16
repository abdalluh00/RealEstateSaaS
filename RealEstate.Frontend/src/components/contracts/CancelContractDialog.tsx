'use client'

import { useState } from 'react'
import { useMutation } from '@tanstack/react-query'
import { Loader2 } from 'lucide-react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import { Modal } from '@/components/common/Modal'
import { contractService } from '@/services/contract.service'
import { useContractRefresh } from '@/hooks/useContractRefresh'

interface Props {
    contractId:     string
    contractNumber: string
    onClose:        () => void
}

export function CancelContractDialog({ contractId, contractNumber, onClose }: Props) {
    const refresh = useContractRefresh()
    const [reason, setReason] = useState('')
    const [error, setError]   = useState('')

    // server errors show through the global QueryClient handler
    const mutation = useMutation({
        mutationFn: () => contractService.cancel(contractId, reason.trim()),
        onSuccess: () => {
            toast.success('تم إلغاء العقد')
            refresh(contractId)
            onClose()
        }
    })

    const submit = () => {
        if (!reason.trim()) { setError('سبب الإلغاء مطلوب'); return }
        mutation.mutate()
    }

    return (
        <Modal open onClose={onClose} title={`إلغاء العقد ${contractNumber}`}>
            <ul className="text-sm text-gray-600 mb-4 space-y-1 list-disc ps-5">
                <li>يعود العقار إلى حالة «متاح».</li>
                <li>تُلغى الدفعات القادمة غير المستحقة بعد.</li>
                <li>الدفعات المتأخرة تبقى مسجلة كمبالغ مستحقة.</li>
                <li>تُلغى الشيكات المعلقة، أما الشيكات المودعة فتبقى كما هي.</li>
            </ul>

            <div className="space-y-1.5">
                <Label>سبب الإلغاء *</Label>
                <Textarea
                    rows={3}
                    maxLength={500}
                    value={reason}
                    onChange={(e) => { setReason(e.target.value); setError('') }}
                />
                {error && <p className="text-xs text-red-500">{error}</p>}
            </div>

            <div className="flex items-center gap-2 mt-5">
                <Button onClick={submit} disabled={mutation.isPending}
                        className="bg-red-600 hover:bg-red-700 text-white">
                    {mutation.isPending && <Loader2 className="w-4 h-4 ms-2 animate-spin" />}
                    تأكيد الإلغاء
                </Button>
                <Button variant="outline" onClick={onClose} disabled={mutation.isPending}>
                    رجوع
                </Button>
            </div>
        </Modal>
    )
}