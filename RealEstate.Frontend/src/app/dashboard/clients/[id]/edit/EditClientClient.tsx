'use client'

import { useQuery } from '@tanstack/react-query'
import { useParams, useRouter } from 'next/navigation'
import { AlertCircle } from 'lucide-react'
import { PageHeader } from '@/components/layout/PageHeader'
import { PageLoader } from '@/components/common/LoadingSpinner'
import { EmptyState } from '@/components/common/EmptyState'
import { ClientForm } from '@/components/clients/ClientForm'
import { clientService } from '@/services/client.service'

// the API returns null for empty fields, but the schema's .optional() rejects null
const u = <T,>(v: T | null | undefined) => v ?? undefined

export default function EditClientClient() {
    const { id }  = useParams<{ id: string }>()
    const router  = useRouter()

    const { data, isLoading, isError } = useQuery({
        queryKey: ['client', id],
        queryFn:  () => clientService.getClientById(id)
    })

    if (isLoading) return <PageLoader />

    const c = data?.data
    if (isError || !c) {
        return (
            <EmptyState
                icon={AlertCircle}
                title="تعذر تحميل البيانات"
                description="العميل غير موجود أو ليس لديك صلاحية لعرضه"
                action={{ label: 'رجوع', onClick: () => router.back() }}
            />
        )
    }

    return (
        <div className="max-w-3xl space-y-6">
            <PageHeader title="تعديل العميل" description={c.fullName} />

            <ClientForm
                clientId={id}
                defaultValues={{
                    fullName:    c.fullName,
                    phone:       c.phone,
                    email:       u(c.email),
                    nationalId:  u(c.nationalId),
                    nationality: u(c.nationality),
                    source:      u(c.sourceKey),    // raw key, no reverse map
                    notes:       u(c.notes),
                    isActive:    c.isActive
                }}
            />
        </div>
    )
}