'use client'

import { useState } from 'react'
import { useMutation } from '@tanstack/react-query'
import { Loader2 } from 'lucide-react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import { Modal } from '@/components/common/Modal'
import { appointmentService } from '@/services/appointment.service'
import { AppointmentListItem } from '@/types/appointment.types'

interface Props {
    item:    AppointmentListItem
    onClose: () => void
    onDone:  () => void
}

export function CancelAppointmentDialog({ item, onClose, onDone }: Props) {
    const [reason, setReason] = useState('')
    const [error, setError]   = useState('')

    // server errors show through the global QueryClient handler
    const mutation = useMutation({
        mutationFn: () => appointmentService.cancel(item.id, reason.trim()),
        onSuccess: () => {
            toast.success('تم إلغاء الموعد')
            onDone()
            onClose()
        }
    })

    const submit = () => {
        if (!reason.trim()) { setError('سبب الإلغاء مطلوب'); return }
        mutation.mutate()
    }

    return (
        <Modal open onClose={onClose} title="إلغاء الموعد">
            <p className="text-sm text-gray-500 mb-4">
                {item.clientName} — {item.propertyTitle}
            </p>

            <div className="space-y-1.5">
                <Label>سبب الإلغاء *</Label>
                <Textarea
                    rows={3}
                    maxLength={500}
                    value={reason}
                    onChange={(e) => { setReason(e.target.value); setError('') }}
                    placeholder="مثال: العميل اعتذر بسبب ارتباط مفاجئ"
                />
                {error && <p className="text-xs text-red-500">{error}</p>}
            </div>

            <div className="flex items-center gap-2 mt-5">
                <Button
                    onClick={submit}
                    disabled={mutation.isPending}
                    className="bg-red-600 hover:bg-red-700 text-white"
                >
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