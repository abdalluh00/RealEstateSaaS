'use client'
import { AlertCircle } from 'lucide-react'
import { EmptyState } from '@/components/common/EmptyState'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { useParams, useRouter } from 'next/navigation'
import { usePermissions } from '@/hooks/usePermissions'
import { PropertyCover } from '@/components/properties/PropertyCover'
import { PropertyGallery } from '@/components/properties/PropertyGallery'
import { PropertyDocuments } from '@/components/properties/PropertyDocuments'
import {
    ArrowRight,
    Pencil,
    Trash2,
    Bed,
    Bath,
    Square,
    MapPin,
    Phone,
    User,
    Star,
    Eye,
    EyeOff,
    CheckCircle2,
    XCircle,
    Building2
} from 'lucide-react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { StatusBadge } from '@/components/common/StatusBadge'
import { ConfirmDialog } from '@/components/common/ConfirmDialog'
import { PageLoader } from '@/components/common/LoadingSpinner'
import { propertyService } from '@/services/property.service'
import { useAuthStore } from '@/stores/auth.store'
import { ROUTES } from '@/constants/routes'
import {
    PropertyPurposeLabels,
    PropertyTypeLabels
} from '@/constants/enums'
import { useState } from 'react'
import { cn } from '@/lib/utils'

export default function ApartmentDetailPage() {
    const { id }      = useParams<{ id: string }>()
    const router      = useRouter()
    const queryClient = useQueryClient()
    const canManage   = useAuthStore((s) => s.canManage)
    const { canWrite } = usePermissions()
    const [showDelete, setShowDelete] = useState(false)

    const { data, isLoading, isError } = useQuery({
    queryKey: ['apartment', id],
    queryFn: () => propertyService.getApartmentById(id),
    enabled: !!id,
})

    const deleteMutation = useMutation({
        mutationFn: () => propertyService.deleteApartment(id),
        onSuccess: () => {
            toast.success('تم حذف الشقة بنجاح')
            queryClient.invalidateQueries({ queryKey: ['apartments'] })
            router.push(ROUTES.APARTMENTS)
        },
        
    })

   if (isLoading) return <PageLoader />

const apartment = data?.data

if (isError || !apartment) {
    return (
        <EmptyState
            icon={AlertCircle}
            title="تعذر تحميل البيانات"
            description="العنصر غير موجود أو ليس لديك صلاحية لعرضه"
            action={{
                label: 'رجوع',
                onClick: () => router.back(),
            }}
        />
    )
}

    return (
        <div className="space-y-6 max-w-4xl">

            {/* ── Back + Actions ────────────────── */}
            <div className="flex items-center justify-between">
                <button
                    onClick={() => router.back()}
                    className="flex items-center gap-2 text-gray-500 hover:text-gray-900 text-sm transition-colors"
                >
                    <ArrowRight className="w-4 h-4" />
                    رجوع
                </button>

                {canManage && (
                    <div className="flex items-center gap-2">
                        <Button
                            variant="outline"
                            size="sm"
                            onClick={() => router.push(
                                `${ROUTES.APARTMENTS}/${id}/edit`)}
                        >
                            <Pencil className="w-4 h-4 ms-2" />
                            تعديل
                        </Button>
                        <Button
                            variant="outline"
                            size="sm"
                            className="text-red-600 border-red-200 hover:bg-red-50"
                            onClick={() => setShowDelete(true)}
                        >
                            <Trash2 className="w-4 h-4 ms-2" />
                            حذف
                        </Button>
                    </div>
                )}
            </div>

            {/* ── Hero Card ─────────────────────── */}
            <div className="bg-white rounded-2xl shadow-sm border border-gray-100 overflow-hidden">

                {/* Cover image placeholder */}
                <PropertyCover media={apartment.media} />

                <div className="p-6">
                    {/* Title row */}
                    <div className="flex items-start justify-between gap-4 mb-4">
                        <div>
                            <div className="flex items-center gap-2 mb-1">
                                <span className="text-xs font-mono text-gray-400">
                                    {apartment.propertyCode}
                                </span>
                                {apartment.isFeatured && (
                                    <Star className="w-4 h-4 text-accent fill-accent" />
                                )}
                            </div>
                            <h1 className="text-xl font-bold text-gray-900">
                                {apartment.title}
                            </h1>
                            <div className="flex items-center gap-1 mt-1 text-sm text-gray-500">
                                <MapPin className="w-4 h-4" />
                                {apartment.city}، {apartment.district}
                                {apartment.address && `، ${apartment.address}`}
                            </div>
                        </div>
                        <StatusBadge
                            status={apartment.status}
                            type="property"
                        />
                    </div>

                    {/* Key stats */}
                    <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 py-4 border-y border-gray-100">
                        <StatItem
                            icon={<Bed className="w-4 h-4" />}
                            label="غرف النوم"
                            value={`${apartment.bedrooms} غرف`}
                        />
                        <StatItem
                            icon={<Bath className="w-4 h-4" />}
                            label="دورات المياه"
                            value={`${apartment.bathrooms}`}
                        />
                        <StatItem
                            icon={<Square className="w-4 h-4" />}
                            label="المساحة"
                            value={`${apartment.area} م²`}
                        />
                        <StatItem
                            icon={<Building2 className="w-4 h-4" />}
                            label="الدور"
                            value={apartment.floorNumber
                                ? `الدور ${apartment.floorNumber}`
                                : 'غير محدد'}
                        />
                    </div>

                    {/* Price */}
                    <div className="flex items-center justify-between mt-4">
                        <div>
                            <p className="text-2xl font-bold text-gray-900">
                                {apartment.price.toLocaleString('ar-SA')}
                                <span className="text-base font-normal text-gray-400 me-2">
                                    ر.س
                                </span>
                            </p>
                            <p className="text-sm text-gray-500">
                                {PropertyPurposeLabels[apartment.purpose]
                                    ?? apartment.purpose}
                            </p>
                        </div>
                        <div className="text-right">
                            <p className="text-sm text-gray-500">
                                التأثيث
                            </p>
                            <p className="text-sm font-medium text-gray-900">
                                {apartment.furnishedStatus ?? 'غير محدد'}
                            </p>
                        </div>
                    </div>
                </div>
            </div>

            {/* ── Details Grid ──────────────────── */}
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">

                {/* Features */}
                <div className="bg-white rounded-2xl shadow-sm border border-gray-100 p-5">
                    <h2 className="font-semibold text-gray-900 mb-4">
                        المميزات
                    </h2>
                    <div className="grid grid-cols-2 gap-3">
                        <FeatureItem
                            label="مصعد"
                            value={apartment.hasElevator}
                        />
                        <FeatureItem
                            label="بلكونة"
                            value={apartment.hasBalcony}
                        />
                        <FeatureItem
                            label="تكييف مركزي"
                            value={apartment.hasCentralAC}
                        />
                        <FeatureItem
                            label="غرفة خادمة"
                            value={apartment.hasMaidRoom}
                        />
                        <FeatureItem
                            label="مستودع"
                            value={apartment.hasStorage}
                        />
                        <FeatureItem
                            label="مواقف سيارات"
                            value={!!apartment.parkingSpots}
                        />
                    </div>
                </div>

                {/* Legal Info */}
                <div className="bg-white rounded-2xl shadow-sm border border-gray-100 p-5">
                    <h2 className="font-semibold text-gray-900 mb-4">
                        المعلومات القانونية
                    </h2>
                    <div className="space-y-3">
                        <InfoRow
                            label="رقم الصك"
                            value={apartment.deedNumber}
                        />
                        <InfoRow
                            label="ترخيص فال"
                            value={apartment.regaLicenseNumber}
                        />
                        <InfoRow
                            label="رقم البلدية"
                            value={apartment.municipalityNumber}
                        />
                        <InfoRow
                            label="عمر العقار"
                            value={apartment.ageInYears
                                ? `${apartment.ageInYears} سنوات`
                                : undefined}
                        />
                    </div>
                </div>

                {/* Owner */}
                {apartment.ownerName && (
                    <div className="bg-white rounded-2xl shadow-sm border border-gray-100 p-5">
                        <h2 className="font-semibold text-gray-900 mb-4">
                            المالك
                        </h2>
                        <div className="flex items-center gap-3">
                            <div className="w-10 h-10 bg-primary/10 rounded-full flex items-center justify-center">
                                <User className="w-5 h-5 text-primary" />
                            </div>
                            <div>
                                <p className="font-medium text-gray-900">
                                    {apartment.ownerName}
                                </p>
                                {apartment.ownerPhone && (
                                    <a
                                        href={`tel:${apartment.ownerPhone}`}
                                        className="flex items-center gap-1 text-sm text-primary mt-0.5"
                                    >
                                        <Phone className="w-3.5 h-3.5" />
                                        {apartment.ownerPhone}
                                    </a>
                                )}
                            </div>
                        </div>
                    </div>
                )}

                {/* Agent */}
                {apartment.agentName && (
                    <div className="bg-white rounded-2xl shadow-sm border border-gray-100 p-5">
                        <h2 className="font-semibold text-gray-900 mb-4">
                            الوكيل
                        </h2>
                        <div className="flex items-center gap-3">
                            <div className="w-10 h-10 bg-accent/10 rounded-full flex items-center justify-center">
                                <User className="w-5 h-5 text-accent" />
                            </div>
                            <div>
                                <p className="font-medium text-gray-900">
                                    {apartment.agentName}
                                </p>
                                {apartment.agentPhone && (
                                    <a
                                        href={`tel:${apartment.agentPhone}`}
                                        className="flex items-center gap-1 text-sm text-primary mt-0.5"
                                    >
                                        <Phone className="w-3.5 h-3.5" />
                                        {apartment.agentPhone}
                                    </a>
                                )}
                            </div>
                        </div>
                    </div>
                )}
            </div>
            {/* ── Property Gallery ────────────────── */}
<PropertyGallery
    propertyId={id}
    media={apartment.media}
    canManage={canManage}
    invalidateKey={['apartment', id]}
/>

{/* ── Property Documents ──────────────── */}
{canWrite && (
    <PropertyDocuments
        propertyId={id}
        documents={apartment.documents}
        canManage={canManage}
        invalidateKey={['apartment', id]}
    />
)}
            {/* ── Delete Confirm ────────────────── */}
            <ConfirmDialog
                open={showDelete}
                onClose={() => setShowDelete(false)}
                onConfirm={() => deleteMutation.mutate()}
                loading={deleteMutation.isPending}
                title="حذف الشقة"
                description={`هل أنت متأكد من حذف "${apartment.title}"؟`}
            />
        </div>
    )
}

// ── Small helper components ─────────────────────────
function StatItem({
    icon,
    label,
    value
}: {
    icon:  React.ReactNode
    label: string
    value: string
}) {
    return (
        <div className="flex flex-col items-center text-center gap-1">
            <div className="text-gray-400">{icon}</div>
            <p className="text-base font-semibold text-gray-900">
                {value}
            </p>
            <p className="text-xs text-gray-400">{label}</p>
        </div>
    )
}

function FeatureItem({
    label,
    value
}: {
    label: string
    value: boolean
}) {
    return (
        <div className={cn(
            'flex items-center gap-2 text-sm',
            value ? 'text-green-700' : 'text-gray-400'
        )}>
            {value
                ? <CheckCircle2 className="w-4 h-4 text-green-600" />
                : <XCircle     className="w-4 h-4 text-gray-300" />}
            {label}
        </div>
    )
}

function InfoRow({
    label,
    value
}: {
    label: string
    value: string | null | undefined
}) {
    return (
        <div className="flex items-center justify-between text-sm">
            <span className="text-gray-500">{label}</span>
            <span className="font-medium text-gray-900">
                {value ?? '—'}
            </span>
        </div>
    )
}