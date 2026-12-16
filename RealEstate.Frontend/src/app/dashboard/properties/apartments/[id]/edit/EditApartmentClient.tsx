
'use client'

import { AlertCircle } from 'lucide-react'
import { useQuery } from '@tanstack/react-query'
import { useParams, useRouter } from 'next/navigation'

import { EmptyState } from '@/components/common/EmptyState'
import { PageHeader } from '@/components/layout/PageHeader'
import { PageLoader } from '@/components/common/LoadingSpinner'
import { ApartmentForm } from '@/components/properties/forms/ApartmentForm'
import { propertyService } from '@/services/property.service'

import {
    PurposeFromLabel,
    FurnishedFromLabel,
    FacingFromLabel
} from '@/constants/enum-values'

// API returns null for empty fields, but Zod's .optional() rejects null
const u = <T,>(v: T | null | undefined) => v ?? undefined

export default function EditApartmentPage() {
    const { id } = useParams<{ id: string }>()
    const router = useRouter()

    const { data, isLoading, isError } = useQuery({
        queryKey: ['apartment', id],
        queryFn: () => propertyService.getApartmentById(id),
        enabled: !!id,
    })

    if (isLoading) return <PageLoader />

    if (isError || !data?.data) {
        return (
            <EmptyState
                icon={AlertCircle}
                title="تعذر تحميل البيانات"
                description="العنصر غير موجود أو ليس لديك صلاحية لعرضه"
                action={{
                    label: 'رجوع',
                    onClick: () => router.back()
                }}
            />
        )
    }

    const a = data.data

    return (
        <div className="max-w-3xl space-y-6">
            <PageHeader title="تعديل الشقة" description={a.title} />

            <ApartmentForm
                apartmentId={id}
                 ownerName={u(a.ownerName)}
                defaultValues={{
                    title: a.title,
                    description: u(a.description),
                    purpose: PurposeFromLabel[a.purpose] ?? a.purpose,
                    price: a.price,
                    area: a.area,
                    city: a.city,
                    district: a.district,
                    address: u(a.address),
                    parkingSpots: u(a.parkingSpots),
                    ageInYears: u(a.ageInYears),
                    regaLicenseNumber: u(a.regaLicenseNumber),
                    deedNumber: u(a.deedNumber),
                    municipalityNumber: u(a.municipalityNumber),
                    bedrooms: a.bedrooms,
                    bathrooms: a.bathrooms,
                    livingRooms: u(a.livingRooms),
                    floorNumber: u(a.floorNumber),
                    hasElevator: a.hasElevator,
                    hasBalcony: a.hasBalcony,
                    hasCentralAC: a.hasCentralAC,
                    hasMaidRoom: a.hasMaidRoom,
                    hasStorage: a.hasStorage,

                    furnishedStatus: a.furnishedStatus
                        ? FurnishedFromLabel[a.furnishedStatus]
                        : undefined,

                    ownerId: u(a.ownerId),
                    agentId: u(a.agentId),
                    latitude: u(a.latitude),
                    longitude: u(a.longitude),

                    facingDirection: a.facingDirection
                        ? FacingFromLabel[a.facingDirection]
                        : undefined,

                    isFeatured: a.isFeatured,
                    isPublished: a.isPublished
                }}
            />
        </div>
    )
}
