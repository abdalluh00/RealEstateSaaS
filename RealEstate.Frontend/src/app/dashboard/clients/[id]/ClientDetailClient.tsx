'use client'

import { useState } from 'react'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { useParams, useRouter } from 'next/navigation'
import {
    ArrowRight, Pencil, Trash2, Phone, Mail, AlertCircle, User, Loader2
} from 'lucide-react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import {
    Select, SelectContent, SelectItem, SelectTrigger, SelectValue
} from '@/components/ui/select'
import { PageLoader } from '@/components/common/LoadingSpinner'
import { EmptyState } from '@/components/common/EmptyState'
import { ConfirmDialog } from '@/components/common/ConfirmDialog'
import { StatusBadge } from '@/components/common/StatusBadge'
import { clientService } from '@/services/client.service'
import { useAgents } from '@/hooks/useAgents'
import { usePermissions } from '@/hooks/usePermissions'
import { LEAD_STATUSES } from '@/constants/clients'
import { LeadStatusKey } from '@/types/client.types'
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

export default function ClientDetailClient() {
    const { id }      = useParams<{ id: string }>()
    const router      = useRouter()
    const queryClient = useQueryClient()
    const { canWrite, canAdmin } = usePermissions()
    const agents = useAgents(canAdmin)

    const [showDelete, setShowDelete]     = useState(false)
    const [pickedAgent, setPickedAgent]   = useState<string | null>(null)

    const { data, isLoading, isError } = useQuery({
        queryKey: ['client', id],
        queryFn:  () => clientService.getClientById(id)
    })

    const refresh = () => {
        queryClient.invalidateQueries({ queryKey: ['client', id] })
        queryClient.invalidateQueries({ queryKey: ['clients'] })
    }

    // errors for all three mutations come from the global handler
    const statusMutation = useMutation({
        mutationFn: (key: LeadStatusKey) => clientService.updateLeadStatus(id, key),
        onSuccess: () => { toast.success('تم تحديث مرحلة العميل'); refresh() }
    })

    const reassignMutation = useMutation({
        mutationFn: (agentId: string | null) => clientService.reassignAgent(id, agentId),
        onSuccess: (_res, agentId) => {
            toast.success(agentId ? 'تم تعيين الوكيل' : 'تم إلغاء تعيين الوكيل')
            setPickedAgent(null)
            refresh()
        }
    })

    const deleteMutation = useMutation({
        mutationFn: () => clientService.deleteClient(id),
        onSuccess: () => {
            toast.success('تم حذف العميل بنجاح')
            queryClient.invalidateQueries({ queryKey: ['clients'] })
            router.push(ROUTES.CLIENTS)
        },
        onError: () => setShowDelete(false)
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

    const selectedAgent = pickedAgent ?? c.assignedAgentId ?? 'none'
    const agentChanged  = selectedAgent !== (c.assignedAgentId ?? 'none')

    return (
        <div className="space-y-6 max-w-4xl">
            <div className="flex items-center justify-between">
                <button onClick={() => router.back()}
                        className="flex items-center gap-2 text-gray-500 hover:text-gray-900 text-sm transition-colors">
                    <ArrowRight className="w-4 h-4" />رجوع
                </button>

                <div className="flex items-center gap-2">
                    {canWrite && (
                        <Button variant="outline" size="sm"
                                onClick={() => router.push(`${ROUTES.CLIENTS}/${id}/edit`)}>
                            <Pencil className="w-4 h-4 ms-2" />تعديل
                        </Button>
                    )}
                    {canAdmin && (
                        <Button variant="outline" size="sm"
                                className="text-red-600 border-red-200 hover:bg-red-50"
                                onClick={() => setShowDelete(true)}>
                            <Trash2 className="w-4 h-4 ms-2" />حذف
                        </Button>
                    )}
                </div>
            </div>

            {/* Hero */}
            <div className="bg-white rounded-2xl shadow-sm border border-gray-100 p-6">
                <div className="flex items-start gap-4">
                    <div className="w-14 h-14 bg-primary-50 rounded-2xl flex items-center justify-center shrink-0">
                        <User className="w-7 h-7 text-primary-700" />
                    </div>
                    <div className="flex-1 min-w-0">
                        <div className="flex flex-wrap items-center gap-2">
                            <h1 className="text-xl font-bold text-gray-900">{c.fullName}</h1>
                            <StatusBadge status={c.leadStatus} type="lead" />
                            {!c.isActive && (
                                <span className="status-badge bg-gray-100 text-gray-600">غير نشط</span>
                            )}
                        </div>
                        <div className="flex flex-wrap items-center gap-4 mt-3 text-sm">
                            <a href={`tel:${c.phone}`} dir="ltr"
                               className="flex items-center gap-1.5 text-primary-700">
                                <Phone className="w-4 h-4" />{c.phone}
                            </a>
                            {c.email && (
                                <a href={`mailto:${c.email}`} dir="ltr"
                                   className="flex items-center gap-1.5 text-primary-700">
                                    <Mail className="w-4 h-4" />{c.email}
                                </a>
                            )}
                        </div>
                    </div>
                </div>

                {/* Lead-status stepper: any stage can be set; the backend has no ordering rule */}
                <div className="mt-6 pt-5 border-t border-gray-100">
                    <p className="text-sm text-gray-500 mb-3">مرحلة العميل</p>
                    <div className="flex flex-wrap gap-2">
                        {LEAD_STATUSES.map((s) => {
                            const current = c.leadStatusKey === s.key
                            return (
                                <button
                                    key={s.key}
                                    disabled={!canWrite || current || statusMutation.isPending}
                                    onClick={() => statusMutation.mutate(s.key)}
                                    className={cn(
                                        'px-4 py-2 rounded-xl text-sm border transition-colors disabled:cursor-default',
                                        current
                                            ? 'bg-primary-700 text-white border-primary-700'
                                            : 'bg-white text-gray-600 border-gray-200 hover:bg-gray-50 disabled:opacity-60'
                                    )}
                                >
                                    {s.label}
                                </button>
                            )
                        })}
                    </div>
                </div>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                <div className="bg-white rounded-2xl shadow-sm border border-gray-100 p-5 space-y-3">
                    <h2 className="font-semibold text-gray-900 mb-1">البيانات الشخصية</h2>
                    <InfoRow label="رقم الهوية" value={c.nationalId} dir="ltr" />
                    <InfoRow label="الجنسية" value={c.nationality} />
                    <InfoRow label="المصدر" value={c.source} />
                    {c.notes && (
                        <p className="text-sm text-gray-600 pt-3 border-t border-gray-100">{c.notes}</p>
                    )}
                </div>

                <div className="bg-white rounded-2xl shadow-sm border border-gray-100 p-5 space-y-3">
                    <h2 className="font-semibold text-gray-900 mb-1">الوكيل المسؤول</h2>
                    <InfoRow label="الاسم" value={c.assignedAgentName ?? 'غير معيّن'} />
                    <InfoRow label="الجوال" value={c.assignedAgentPhone} dir="ltr" />

                    {canAdmin && (
                        <div className="pt-3 border-t border-gray-100 flex items-center gap-2">
                            <Select
                                value={selectedAgent}
                                onValueChange={(v) => setPickedAgent(v ?? 'none')}
                            >
                                <SelectTrigger className="h-9 text-sm flex-1">
                                    <SelectValue placeholder="اختر وكيلاً" />
                                </SelectTrigger>
                                <SelectContent>
                                    <SelectItem value="none">بدون وكيل</SelectItem>
                                    {agents.map((a) => (
                                        <SelectItem key={a.id} value={a.id}>{a.fullName}</SelectItem>
                                    ))}
                                </SelectContent>
                            </Select>
                            <Button
                                size="sm"
                                disabled={!agentChanged || reassignMutation.isPending}
                                onClick={() =>
                                    reassignMutation.mutate(
                                        selectedAgent === 'none' ? null : selectedAgent)}
                                className="bg-primary-700 hover:bg-primary-800"
                            >
                                {reassignMutation.isPending
                                    ? <Loader2 className="w-4 h-4 animate-spin" />
                                    : 'تعيين'}
                            </Button>
                        </div>
                    )}
                </div>
            </div>

            <ConfirmDialog
                open={showDelete}
                onClose={() => setShowDelete(false)}
                onConfirm={() => deleteMutation.mutate()}
                loading={deleteMutation.isPending}
                title="حذف العميل"
                description={`هل أنت متأكد من حذف "${c.fullName}"؟ لا يمكن حذف عميل لديه عقد نشط.`}
            />
        </div>
    )
}