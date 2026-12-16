import { ApartmentForm } from '@/components/properties/forms/ApartmentForm'
import { PageHeader } from '@/components/layout/PageHeader'
import type { Metadata } from 'next'

export const metadata: Metadata = {
    title: 'إضافة شقة — عقاري'
}

export default function NewApartmentPage() {
    return (
        <div className="max-w-3xl space-y-6">
            <PageHeader
                title="إضافة شقة جديدة"
                description="أدخل بيانات الشقة السكنية"
            />
            <ApartmentForm />
        </div>
    )
}