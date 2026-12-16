import { PageHeader } from '@/components/layout/PageHeader'
import { ContractForm } from '@/components/contracts/ContractForm'

export default function NewContractPage() {
    return (
        <div className="max-w-3xl space-y-6">
            <PageHeader title="عقد جديد" description="اختر العقار والعميل وحدّد شروط العقد" />
            <ContractForm />
        </div>
    )
}