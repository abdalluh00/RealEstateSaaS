
'use client'

import { useState, useEffect } from 'react'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { AlertCircle, Loader2, Save } from 'lucide-react'
import { toast } from 'sonner'

import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { PageHeader } from '@/components/layout/PageHeader'
import { PageLoader } from '@/components/common/LoadingSpinner'
import { EmptyState } from '@/components/common/EmptyState'
import { Section } from '@/components/common/FormParts'
import { InfoRow } from '@/components/common/InfoRow'

import { companyService } from '@/services/company.service'
import { usePermissions } from '@/hooks/usePermissions'
import { formatDate, parseApiDate } from '@/lib/dates'
import { CompanyInfo } from '@/types/user.types'
import { cn } from '@/lib/utils'

// ── Company Form ─────────────────────────────────────

function CompanyForm({
    company,
    canEdit
}: {
    company: CompanyInfo
    canEdit: boolean
}) {
    const qc = useQueryClient()

    const [name, setName] = useState(company.name)
    const [phone, setPhone] = useState(company.phone ?? '')
    const [error, setError] = useState('')

    const mutation = useMutation({
        mutationFn: () =>
            companyService.update({
                name: name.trim(),
                phone: phone.trim()
            }),
        onSuccess: () => {
            toast.success('تم تحديث بيانات الشركة')
            qc.invalidateQueries({ queryKey: ['company'] })
        }
    })

    const submit = () => {
        if (!name.trim()) {
            setError('اسم الشركة مطلوب')
            return
        }

        if (!phone.trim()) {
            setError('رقم الهاتف مطلوب')
            return
        }

        setError('')
        mutation.mutate()
    }

    return (
        <Section title="بيانات الشركة">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">

                <div className="space-y-1.5">
                    <Label>اسم الشركة *</Label>
                    <Input
                        maxLength={200}
                        value={name}
                        disabled={!canEdit}
                        onChange={(e) => {
                            setName(e.target.value)
                            setError('')
                        }}
                    />
                </div>

                <div className="space-y-1.5">
                    <Label>رقم الهاتف *</Label>
                    <Input
                        dir="ltr"
                        className="text-left"
                        maxLength={20}
                        value={phone}
                        disabled={!canEdit}
                        onChange={(e) => {
                            setPhone(e.target.value)
                            setError('')
                        }}
                    />
                </div>

            </div>

            {error && (
                <p className="text-xs text-red-500 mt-3">
                    {error}
                </p>
            )}

            {canEdit ? (
                <div className="mt-5">
                    <Button
                        onClick={submit}
                        disabled={mutation.isPending}
                        className="bg-primary-700 hover:bg-primary-800"
                    >
                        {mutation.isPending ? (
                            <>
                                <Loader2 className="w-4 h-4 ms-2 animate-spin" />
                                جاري الحفظ...
                            </>
                        ) : (
                            <>
                                <Save className="w-4 h-4 ms-2" />
                                حفظ
                            </>
                        )}
                    </Button>
                </div>
            ) : (
                <p className="text-xs text-gray-400 mt-4">
                    يمكن لمالك الحساب فقط تعديل هذه البيانات.
                </p>
            )}
        </Section>
    )
}

// ── Subscription Plans ───────────────────────────────

const PLAN_LABELS = {
    Basic: 'الباقة الأساسية',
    Pro: 'الباقة الاحترافية',
    Business: 'باقة الأعمال'
} as const

// ── Settings Page ────────────────────────────────────

export default function SettingsClient() {
    const { user, isOwner } = usePermissions()

    // Capture current time after mounting (React render purity)
    const [now, setNow] = useState<number | null>(null)

    useEffect(() => {
    const timer = window.setTimeout(() => {
        setNow(Date.now())
    }, 0)

    return () => window.clearTimeout(timer)
}, [])

    const {
        data,
        isLoading,
        isError
    } = useQuery({
        queryKey: ['company'],
        queryFn: companyService.get,
        enabled: !!user
    })

    if (isLoading) {
        return <PageLoader />
    }

    const company = data?.data

    if (isError || !company) {
        return (
            <EmptyState
                icon={AlertCircle}
                title="تعذر تحميل البيانات"
                description="لم نتمكن من جلب بيانات الشركة"
            />
        )
    }

    // ── Calculate remaining subscription days ────────

    const days = company.subscriptionExpiry && now !== null
        ? Math.ceil(
            (
                parseApiDate(company.subscriptionExpiry).getTime() - now
            ) / 86_400_000
        )
        : null

    // ── Subscription status ──────────────────────────

    const state =
        days === null
            ? {
                label: 'غير محدد',
                style: 'bg-gray-100 text-gray-600'
            }
            : days < 0
                ? {
                    label: 'منتهي',
                    style: 'bg-red-100 text-red-800'
                }
                : days <= 14
                    ? {
                        label: `ينتهي خلال ${days.toLocaleString('ar-SA')} يوماً`,
                        style: 'bg-amber-100 text-amber-800'
                    }
                    : {
                        label: 'ساري',
                        style: 'bg-green-100 text-green-800'
                    }

    return (
        <div className="max-w-3xl space-y-6">

            <PageHeader
                title="الإعدادات"
                description="بيانات الشركة والاشتراك"
            />

            {/* Company Information */}

            <CompanyForm
                company={company}
                canEdit={isOwner}
            />

            {/* Subscription Information */}

            <Section title="الاشتراك">
                <div className="space-y-3">

                    <InfoRow
                        label="الباقة"
                        value={
                            PLAN_LABELS[
                                company.subscriptionPlanKey as keyof typeof PLAN_LABELS
                            ] ?? company.subscriptionPlan
                        }
                    />

                    <div className="flex items-center justify-between text-sm">
                        <span className="text-gray-500">
                            الحالة
                        </span>

                        <span className={cn('status-badge', state.style)}>
                            {state.label}
                        </span>
                    </div>

                    <InfoRow
                        label="تاريخ الانتهاء"
                        value={
                            company.subscriptionExpiry
                                ? formatDate(
                                    parseApiDate(company.subscriptionExpiry)
                                )
                                : null
                        }
                    />

                    <InfoRow
                        label="المستخدمون النشطون"
                        value={company.activeUserCount.toLocaleString('ar-SA')}
                    />

                </div>

                <p className="text-xs text-gray-400 mt-4">
                    لتغيير الباقة أو تجديد الاشتراك تواصل مع الدعم.
                </p>
            </Section>

        </div>
    )
}
