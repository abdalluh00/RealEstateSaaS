'use client'

import { useState } from 'react'
import { useMutation } from '@tanstack/react-query'
import { Loader2 } from 'lucide-react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import { Modal } from '@/components/common/Modal'
import { chequeService } from '@/services/cheque.service'
import { useContractRefresh } from '@/hooks/useContractRefresh'
import { ChequeItem } from '@/types/cheque.types'

interface Props {
    cheque:     ChequeItem
    contractId: string
    onClose:    () => void
}

export function BounceChequeDialog({ cheque, contractId, onClose }: Props) {
    const refresh = useContractRefresh()
    const [reason, setReason] = useState('')
    const [error, setError]   = useState('')

    const mutation = useMutation({
        mutationFn: () => chequeService.bounce(cheque.id, reason.trim()),
        onSuccess: () => {
            toast.success('تم تسجيل ارتداد الشيك')
            refresh(contractId)
            onClose()
        }
    })

    const submit = () => {
        if (!reason.trim()) { setError('سبب الارتداد مطلوب'); return }
        mutation.mutate()
    }

    return (
        <Modal open onClose={onClose} title="تسجيل ارتداد شيك">
            <p className="text-sm text-gray-500 mb-4">
                الشيك رقم <span dir="ltr">{cheque.chequeNumber}</span> — {cheque.bankName}.
                لا يمكن التراجع عن هذا الإجراء، ويمكنك بعده تسجيل شيك بديل.
            </p>

            <div className="space-y-1.5">
                <Label>سبب الارتداد *</Label>
                <Textarea
                    rows={3}
                    maxLength={500}
                    value={reason}
                    onChange={(e) => { setReason(e.target.value); setError('') }}
                    placeholder="مثال: رصيد غير كافٍ"
                />
                {error && <p className="text-xs text-red-500">{error}</p>}
            </div>

            <div className="flex items-center gap-2 mt-5">
                <Button onClick={submit} disabled={mutation.isPending}
                        className="bg-red-600 hover:bg-red-700 text-white">
                    {mutation.isPending && <Loader2 className="w-4 h-4 ms-2 animate-spin" />}
                    تسجيل الارتداد
                </Button>
                <Button variant="outline" onClick={onClose} disabled={mutation.isPending}>
                    رجوع
                </Button>
            </div>
        </Modal>
    )
}