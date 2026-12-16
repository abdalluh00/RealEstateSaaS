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
import { appointmentService } from '@/services/appointment.service'
import { APPOINTMENT_RESULTS } from '@/constants/appointments'
import { inputValueToIso, parseApiDate, toInputValue } from '@/lib/dates'
import { AppointmentListItem, AppointmentResultKey } from '@/types/appointment.types'
import { cn } from '@/lib/utils'

interface Props {
    item:    AppointmentListItem
    onClose: () => void
    onDone:  () => void
}

export function CompleteAppointmentDialog({ item, onClose, onDone }: Props) {
    // default visit time: the scheduled time, unless it's still in the future
    const [visitAt, setVisitAt] = useState(() => {
        const scheduled = parseApiDate(item.scheduledAt)
        return toInputValue(scheduled <= new Date() ? scheduled : new Date())
    })
    const [result, setResult]     = useState<AppointmentResultKey | ''>('')
    const [feedback, setFeedback] = useState('')
    const [error, setError]       = useState('')

    const mutation = useMutation({
        mutationFn: () => appointmentService.complete(item.id, {
            actualVisitAt: inputValueToIso(visitAt),
            result:        result as AppointmentResultKey,
            feedback:      feedback.trim() || undefined
        }),
        onSuccess: () => {
            toast.success('تم إتمام الموعد')
            onDone()
            onClose()
        }
    })

    const submit = () => {
        if (!result)   { setError('نتيجة الزيارة مطلوبة'); return }
        if (!visitAt)  { setError('وقت الزيارة مطلوب'); return }
        if (new Date(visitAt) > new Date()) {
            setError('وقت الزيارة لا يمكن أن يكون في المستقبل')
            return
        }
        setError('')
        mutation.mutate()
    }

    return (
        <Modal open onClose={onClose} title="إتمام الزيارة">
            <p className="text-sm text-gray-500 mb-4">
                {item.clientName} — {item.propertyTitle}
            </p>

            <div className="space-y-4">
                <div className="space-y-1.5">
                    <Label>نتيجة الزيارة *</Label>
                    <div className="grid grid-cols-3 gap-2">
                        {APPOINTMENT_RESULTS.map((r) => (
                            <button
                                key={r.key}
                                type="button"
                                onClick={() => { setResult(r.key); setError('') }}
                                className={cn(
                                    'px-2 py-2 rounded-xl text-sm border transition-colors',
                                    result === r.key
                                        ? 'bg-primary-700 text-white border-primary-700'
                                        : 'bg-white text-gray-600 border-gray-200 hover:bg-gray-50'
                                )}
                            >
                                {r.label}
                            </button>
                        ))}
                    </div>
                </div>

                <div className="space-y-1.5">
                    <Label>وقت الزيارة الفعلي *</Label>
                    <Input
                        type="datetime-local"
                        dir="ltr"
                        value={visitAt}
                        onChange={(e) => { setVisitAt(e.target.value); setError('') }}
                    />
                </div>

                <div className="space-y-1.5">
                    <Label>ملاحظات العميل</Label>
                    <Textarea
                        rows={3}
                        maxLength={500}
                        value={feedback}
                        onChange={(e) => setFeedback(e.target.value)}
                        placeholder="انطباع العميل بعد الزيارة…"
                    />
                </div>

                {error && <p className="text-xs text-red-500">{error}</p>}
            </div>

            <div className="flex items-center gap-2 mt-5">
                <Button
                    onClick={submit}
                    disabled={mutation.isPending}
                    className="bg-primary-700 hover:bg-primary-800"
                >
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