'use client'

import { useQuery } from '@tanstack/react-query'
import { Modal } from '@/components/common/Modal'
import { LoadingSpinner } from '@/components/common/LoadingSpinner'
import { StatusBadge } from '@/components/common/StatusBadge'
import { appointmentService } from '@/services/appointment.service'
import { formatDateTime, parseApiDate } from '@/lib/dates'

function Row({ label, value, dir }: {
    label:  string
    value?: string | null
    dir?:   'ltr' | 'rtl'
}) {
    return (
        <div className="flex items-start justify-between gap-4 text-sm">
            <span className="text-gray-500 flex-shrink-0">{label}</span>
            <span dir={dir} className="font-medium text-gray-900 text-end">{value || '—'}</span>
        </div>
    )
}

function Group({ title, children }: { title: string; children: React.ReactNode }) {
    return (
        <div className="space-y-2.5 pt-4 first:pt-0 border-t first:border-t-0 border-gray-100">
            <h3 className="text-xs font-semibold text-gray-400">{title}</h3>
            {children}
        </div>
    )
}

interface Props {
    appointmentId: string | null
    onClose:       () => void
}

export function AppointmentDetailModal({ appointmentId, onClose }: Props) {
    const { data, isLoading, isError } = useQuery({
        queryKey: ['appointment', appointmentId],
        queryFn:  () => appointmentService.getAppointmentById(appointmentId!),
        enabled:  !!appointmentId
    })
    const a = data?.data

    return (
        <Modal open={!!appointmentId} onClose={onClose} title="تفاصيل الموعد">
            {isLoading ? (
                <LoadingSpinner className="py-10" />
            ) : isError || !a ? (
                <p className="text-sm text-gray-500 py-6 text-center">تعذر تحميل البيانات</p>
            ) : (
                <div className="space-y-4">
                    <div className="flex items-center justify-between">
                        <StatusBadge status={a.status} type="appointment" />
                        <span className="text-xs text-gray-400">
                            {formatDateTime(parseApiDate(a.scheduledAt))}
                            {a.durationMinutes ? ` · ${a.durationMinutes} د` : ''}
                        </span>
                    </div>

                    <Group title="العقار">
                        <Row label="العقار" value={a.propertyTitle} />
                        <Row label="الكود" value={a.propertyCode} dir="ltr" />
                        <Row label="النوع" value={a.propertyType} />
                        <Row label="الموقع" value={`${a.propertyCity}، ${a.propertyDistrict}`} />
                    </Group>

                    <Group title="العميل">
                        <Row label="الاسم" value={a.clientName} />
                        <Row label="الجوال" value={a.clientPhone} dir="ltr" />
                        <Row label="البريد" value={a.clientEmail} dir="ltr" />
                    </Group>

                    <Group title="الوكيل">
                        <Row label="الاسم" value={a.agentName} />
                        <Row label="الجوال" value={a.agentPhone} dir="ltr" />
                    </Group>

                    {a.notes && (
                        <Group title="ملاحظات">
                            <p className="text-sm text-gray-700">{a.notes}</p>
                        </Group>
                    )}

                    {a.statusKey === 'Done' && (
                        <Group title="نتيجة الزيارة">
                            <Row label="النتيجة" value={a.result} />
                            <Row label="وقت الزيارة"
                                 value={a.actualVisitAt
                                     ? formatDateTime(parseApiDate(a.actualVisitAt)) : null} />
                            <Row label="ملاحظات العميل" value={a.feedback} />
                        </Group>
                    )}

                    {a.statusKey === 'Cancelled' && (
                        <Group title="الإلغاء">
                            <Row label="السبب" value={a.cancellationReason} />
                            <Row label="وقت الإلغاء"
                                 value={a.cancelledAt
                                     ? formatDateTime(parseApiDate(a.cancelledAt)) : null} />
                        </Group>
                    )}
                </div>
            )}
        </Modal>
    )
}