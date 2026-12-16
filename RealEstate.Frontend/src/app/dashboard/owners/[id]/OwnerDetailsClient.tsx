'use client'

import { useState } from 'react'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { useParams, useRouter } from 'next/navigation'
import {
    ArrowRight, Pencil, Trash2, Phone, Mail, AlertCircle, User
} from 'lucide-react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { PageLoader } from '@/components/common/LoadingSpinner'
import { EmptyState } from '@/components/common/EmptyState'
import { ConfirmDialog } from '@/components/common/ConfirmDialog'
import { OwnerProperties } from '@/components/owners/OwnerProperties'
import { ownerService } from '@/services/owner.service'
import { useAuthStore } from '@/stores/auth.store'
import { ROUTES } from '@/constants/routes'
import { cn } from '@/lib/utils'

function InfoRow({ label, value, dir }: {
    label: string
    value?: string | null
    dir?:   'ltr' | 'rtl'
}) {
    return (
        <div className="flex items-center justify-between text-sm gap-4">
            <span className="text-gray-500">{label}</span>
            <span dir={dir} className="font-medium text-gray-900">{value || '—'}</span>
        </div>
    )
}

export default function OwnerDetailPage() {
    const { id }      = useParams<{ id: string }>()
    const router      = useRouter()
    const queryClient = useQueryClient()
    const canManage   = useAuthStore((s) => s.canManage)
    const [showDelete, setShowDelete] = useState(false)

    const { data, isLoading, isError } = useQuery({
        queryKey: ['owner', id],
        queryFn:  () => ownerService.getOwnerById(id)
    })

    const deleteMutation = useMutation({
        mutationFn: () => ownerService.deleteOwner(id),
        onSuccess: () => {
            toast.success('تم حذف المالك بنجاح')
            queryClient.invalidateQueries({ queryKey: ['owners'] })
            router.push(ROUTES.OWNERS)
        },
        onError: () => setShowDelete(false)   // the toast comes from the global handler
    })

    if (isLoading) return <PageLoader />

    const o = data?.data
    if (isError || !o) {
        return (
            <EmptyState
                icon={AlertCircle}
                title="تعذر تحميل البيانات"
                description="المالك غير موجود أو ليس لديك صلاحية لعرضه"
                action={{ label: 'رجوع', onClick: () => router.back() }}
            />
        )
    }

    // for roles without access the backend sends null; show why instead of a bare dash
    const hidden = (v: string | null) => v ?? (canManage ? null : 'مخفي')

    return (
        <div className="space-y-6 max-w-4xl">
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
                        <Button variant="outline" size="sm"
                                onClick={() => router.push(`${ROUTES.OWNERS}/${id}/edit`)}>
                            <Pencil className="w-4 h-4 ms-2" />تعديل
                        </Button>
                        <Button variant="outline" size="sm"
                                className="text-red-600 border-red-200 hover:bg-red-50"
                                onClick={() => setShowDelete(true)}>
                            <Trash2 className="w-4 h-4 ms-2" />حذف
                        </Button>
                    </div>
                )}
            </div>

            {/* Hero */}
            <div className="bg-white rounded-2xl shadow-sm border border-gray-100 p-6">
                <div className="flex items-start gap-4">
                    <div className="w-14 h-14 bg-primary-50 rounded-2xl flex items-center justify-center flex-shrink-0">
                        <User className="w-7 h-7 text-primary-700" />
                    </div>
                    <div className="flex-1 min-w-0">
                        <div className="flex flex-wrap items-center gap-2">
                            <h1 className="text-xl font-bold text-gray-900">{o.fullName}</h1>
                            <span className={cn('status-badge',
                                o.ownerTypeKey === 'Company'
                                    ? 'bg-purple-100 text-purple-800'
                                    : 'bg-blue-100 text-blue-800')}>
                                {o.ownerType}
                            </span>
                            <span className={cn('status-badge',
                                o.isActive
                                    ? 'bg-green-100 text-green-800'
                                    : 'bg-gray-100 text-gray-600')}>
                                {o.isActive ? 'نشط' : 'غير نشط'}
                            </span>
                        </div>
                        {o.companyName && (
                            <p className="text-sm text-gray-500 mt-1">{o.companyName}</p>
                        )}
                        <div className="flex flex-wrap items-center gap-4 mt-3 text-sm">
                            <a href={`tel:${o.phone}`} dir="ltr"
                               className="flex items-center gap-1.5 text-primary-700">
                                <Phone className="w-4 h-4" />{o.phone}
                            </a>
                            {o.email && (
                                <a href={`mailto:${o.email}`} dir="ltr"
                                   className="flex items-center gap-1.5 text-primary-700">
                                    <Mail className="w-4 h-4" />{o.email}
                                </a>
                            )}
                        </div>
                    </div>
                    <div className="text-center flex-shrink-0">
                        <p className="text-2xl font-bold text-gray-900">
                            {o.propertyCount.toLocaleString('ar-SA')}
                        </p>
                        <p className="text-xs text-gray-400">عقار</p>
                    </div>
                </div>
            </div>

            {/* Details */}
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                <div className="bg-white rounded-2xl shadow-sm border border-gray-100 p-5 space-y-3">
                    <h2 className="font-semibold text-gray-900 mb-1">البيانات الشخصية</h2>
                    <InfoRow label="الجنسية" value={o.nationality} />
                    <InfoRow label="رقم الهوية" value={hidden(o.nationalId)} dir="ltr" />
                    {o.notes && (
                        <p className="text-sm text-gray-600 pt-3 border-t border-gray-100">{o.notes}</p>
                    )}
                </div>

                <div className="bg-white rounded-2xl shadow-sm border border-gray-100 p-5 space-y-3">
                    <h2 className="font-semibold text-gray-900 mb-1">البيانات المالية</h2>
                    <InfoRow label="نسبة العمولة"
                             value={o.commissionRate != null ? `${o.commissionRate}%` : null} />
                    <InfoRow label="رقم الآيبان" value={hidden(o.iban)} dir="ltr" />
                </div>
            </div>

            <OwnerProperties ownerId={id} />

            <ConfirmDialog
                open={showDelete}
                onClose={() => setShowDelete(false)}
                onConfirm={() => deleteMutation.mutate()}
                loading={deleteMutation.isPending}
                title="حذف المالك"
                description={`هل أنت متأكد من حذف "${o.fullName}"؟ لا يمكن حذف مالك لديه عقارات.`}
            />
        </div>
    )
}