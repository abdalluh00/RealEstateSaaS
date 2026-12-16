import { PageHeader } from '@/components/layout/PageHeader'
import { MaintenanceForm } from '@/components/maintenance/MaintenanceForm'
export default function NewMaintenancePage() {
    return (
        <div className="max-w-3xl space-y-6">
            <PageHeader title="طلب صيانة جديد" description="سجّل المشكلة وحدد أولويتها" />
            <MaintenanceForm />
        </div>
    )
}