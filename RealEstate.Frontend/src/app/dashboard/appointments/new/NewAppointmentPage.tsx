import { PageHeader } from '@/components/layout/PageHeader'
import { AppointmentForm } from '@/components/appointments/AppointmentForm'

export default function NewAppointmentPage() {
    return (
        <div className="max-w-3xl space-y-6">
            <PageHeader title="حجز موعد جديد" description="اختر العقار والعميل ووقت الزيارة" />
            <AppointmentForm />
        </div>
    )
}
