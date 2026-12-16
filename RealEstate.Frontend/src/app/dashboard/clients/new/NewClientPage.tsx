import { PageHeader } from '@/components/layout/PageHeader'
import { ClientForm } from '@/components/clients/ClientForm'

export default function NewClientPage() {
    return (
        <div className="max-w-3xl space-y-6">
            <PageHeader title="إضافة عميل جديد" description="أدخل بيانات العميل" />
            <ClientForm />
        </div>
    )
}