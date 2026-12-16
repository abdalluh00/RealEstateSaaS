
'use client'

import { useQuery } from '@tanstack/react-query'
import { useRouter } from 'next/navigation'
import { AlertCircle } from 'lucide-react'

import { PageHeader } from '@/components/layout/PageHeader'
import { PageLoader } from '@/components/common/LoadingSpinner'
import { EmptyState } from '@/components/common/EmptyState'
import { OwnerForm } from '@/components/owners/OwnerForm'
import { ownerService } from '@/services/owner.service'

interface EditOwnerClientProps {
    id: string
}

// API returns null for empty fields
const u = <T,>(v: T | null | undefined) => v ?? undefined

export default function EditOwnerClient({ id }: EditOwnerClientProps) {
    const router = useRouter()

    const { data, isLoading, isError } = useQuery({
        queryKey: ['owner', id],
        queryFn: () => ownerService.getOwnerById(id)
    })

    if (isLoading) return <PageLoader />

    const o = data?.data

    if (isError || !o) {
        return (
            <EmptyState
                icon={AlertCircle}
                title="تعذر تحميل البيانات"
                description="المالك غير موجود أو ليس لديك صلاحية لعرضه"
                action={{
                    label: 'رجوع',
                    onClick: () => router.back()
                }}
            />
        )
    }

    return (
        <div className="max-w-3xl space-y-6">
            <PageHeader
                title="تعديل المالك"
                description={o.fullName}
            />

            <OwnerForm
                ownerId={id}
                defaultValues={{
                    fullName: o.fullName,
                    phone: o.phone,
                    email: u(o.email),
                    nationalId: u(o.nationalId),
                    nationality: u(o.nationality),
                    ownerType: o.ownerTypeKey,
                    companyName: u(o.companyName),
                    iban: u(o.iban),
                    commissionRate: u(o.commissionRate),
                    notes: u(o.notes),
                    isActive: o.isActive
                }}
            />
        </div>
    )
}
