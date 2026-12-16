import { PageHeader } from '@/components/layout/PageHeader'
import { OwnerForm } from '@/components/owners/OwnerForm'

export const instant = false

export default function NewOwnerPage() {
    return (
        <div className="max-w-3xl space-y-6">
            <PageHeader
                title="إضافة مالك جديد"
                description="أدخل بيانات المالك"
            />
            <OwnerForm />
        </div>
    )
}