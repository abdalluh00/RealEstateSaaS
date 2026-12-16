'use client'

import { useForm, type FieldErrors } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
import { useMutation, useQueryClient } from '@tanstack/react-query'
import { useRouter } from 'next/navigation'
import { toast } from 'sonner'
import { Loader2, Save } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Textarea } from '@/components/ui/textarea'
import {
    Select, SelectContent, SelectItem, SelectTrigger, SelectValue
} from '@/components/ui/select'
import { Section, FormField } from '@/components/common/FormParts'
import { EntityPicker } from '@/components/common/EntityPicker'
import { appointmentService } from '@/services/appointment.service'
import { clientService } from '@/services/client.service'
import { propertyService } from '@/services/property.service'
import { useAgents } from '@/hooks/useAgents'
import { usePermissions } from '@/hooks/usePermissions'
import { inputValueToIso, toInputValue } from '@/lib/dates'
import { ClientListItem } from '@/types/client.types'
import { PropertyListItem } from '@/types/property.types'
import { ROUTES } from '@/constants/routes'

const DURATIONS = [
    { value: 15,  label: '15 دقيقة' },
    { value: 30,  label: '30 دقيقة' },
    { value: 45,  label: '45 دقيقة' },
    { value: 60,  label: 'ساعة' },
    { value: 90,  label: 'ساعة ونصف' },
    { value: 120, label: 'ساعتان' }
]

const schema = z.object({
    propertyId: z.string().min(1, 'العقار مطلوب'),
    clientId:   z.string().min(1, 'العميل مطلوب'),
    agentId:    z.string().optional(),
    scheduledAt: z.string().min(1, 'تاريخ ووقت الموعد مطلوب')
        .refine((v) => new Date(v) > new Date(), 'يجب أن يكون الموعد في المستقبل'),
    durationMinutes: z.number(),
    notes:      z.string().max(500).optional()
})

type AppointmentFormValues = z.infer<typeof schema>

// next full hour
const defaultSlot = () => {
    const d = new Date()
    d.setHours(d.getHours() + 1, 0, 0, 0)
    return toInputValue(d)
}

const fetchProperties = async (s: string) =>
    (await propertyService.searchProperties(s)).data?.items ?? []

const fetchClients = async (s: string) =>
    (await clientService.getClients({
        search: s || undefined, isActive: true, pageSize: 8
    })).data?.items ?? []

export function AppointmentForm() {
    const router      = useRouter()
    const queryClient = useQueryClient()
    const { user, canAdmin } = usePermissions()
    const agents = useAgents(canAdmin)

    const {
        handleSubmit, register, setValue, setError, watch,
        formState: { errors }
    } = useForm<AppointmentFormValues>({
        resolver: zodResolver(schema),
        defaultValues: { durationMinutes: 30, scheduledAt: defaultSlot() }
    })

    const propertyId = watch('propertyId')
    const clientId   = watch('clientId')
    const agentId    = watch('agentId')
    const duration   = watch('durationMinutes')

    // conflicts and "property unavailable" show through the global handler
    const mutation = useMutation({
        mutationFn: (v: AppointmentFormValues) =>
            appointmentService.createAppointment({
                propertyId:      v.propertyId,
                clientId:        v.clientId,
                // admins choose; agents always book for themselves
                agentId:         canAdmin ? v.agentId! : user!.userId,
                scheduledAt:     inputValueToIso(v.scheduledAt),
                durationMinutes: v.durationMinutes,
                notes:           v.notes?.trim() || undefined
            }),
        onSuccess: (response) => {
            if (!response.success) {
                toast.error(response.errors[0] ?? 'حدث خطأ')
                return
            }
            toast.success('تم حجز الموعد بنجاح')
            queryClient.invalidateQueries({ queryKey: ['appointments'] })
            queryClient.invalidateQueries({ queryKey: ['today-appointments'] })
            router.push(ROUTES.APPOINTMENTS)
        }
    })

    const onSubmit = (v: AppointmentFormValues) => {
        if (canAdmin && !v.agentId) {
            setError('agentId', { message: 'الوكيل مطلوب' })
            return
        }
        mutation.mutate(v)
    }

    const onInvalid = (errs: FieldErrors<AppointmentFormValues>) => {
        console.error('validation failed:', errs)
        toast.error('يوجد حقول غير صحيحة في النموذج')
    }

    return (
        <form onSubmit={handleSubmit(onSubmit, onInvalid)} className="space-y-6">
            <Section title="العقار والعميل">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <FormField label="العقار *" error={errors.propertyId?.message}>
                        <EntityPicker<PropertyListItem>
                            value={propertyId}
                            placeholder="ابحث بالاسم أو الكود أو الحي"
                            queryKey="available-properties"
                            fetcher={fetchProperties}
                            getId={(p) => p.id}
                            getLabel={(p) => p.title}
                            renderItem={(p) => (
                                <>
                                    <p className="text-sm text-gray-900">{p.title}</p>
                                    <p className="text-xs text-gray-400">
                                        {p.propertyCode} · {p.city}، {p.district}
                                    </p>
                                </>
                            )}
                            onChange={(id) =>
                                setValue('propertyId', id ?? '', { shouldValidate: true })}
                        />
                    </FormField>

                    <FormField label="العميل *" error={errors.clientId?.message}>
                        <EntityPicker<ClientListItem>
                            value={clientId}
                            placeholder="ابحث بالاسم أو الجوال"
                            queryKey="active-clients"
                            fetcher={fetchClients}
                            getId={(c) => c.id}
                            getLabel={(c) => c.fullName}
                            renderItem={(c) => (
                                <>
                                    <p className="text-sm text-gray-900">{c.fullName}</p>
                                    <p dir="ltr" className="text-xs text-gray-400 text-end">{c.phone}</p>
                                </>
                            )}
                            onChange={(id) =>
                                setValue('clientId', id ?? '', { shouldValidate: true })}
                        />
                    </FormField>
                </div>
            </Section>

            <Section title="الموعد">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <FormField label="التاريخ والوقت *" error={errors.scheduledAt?.message}>
                        <Input
                            type="datetime-local"
                            dir="ltr"
                            min={toInputValue(new Date())}
                            {...register('scheduledAt')}
                        />
                    </FormField>

                    <FormField label="المدة">
                        <Select
                            value={String(duration)}
                            onValueChange={(v) => setValue('durationMinutes', Number(v ?? 30))}
                        >
                            <SelectTrigger><SelectValue /></SelectTrigger>
                            <SelectContent>
                                {DURATIONS.map((d) => (
                                    <SelectItem key={d.value} value={String(d.value)}>
                                        {d.label}
                                    </SelectItem>
                                ))}
                            </SelectContent>
                        </Select>
                    </FormField>

                    {canAdmin ? (
                        <FormField label="الوكيل *" error={errors.agentId?.message}>
                            <Select
                                value={agentId || 'none'}
                                onValueChange={(v) =>
                                    setValue('agentId', !v || v === 'none' ? undefined : v,
                                             { shouldValidate: true })}
                            >
                                <SelectTrigger><SelectValue placeholder="اختر الوكيل" /></SelectTrigger>
                                <SelectContent>
                                    <SelectItem value="none">اختر الوكيل</SelectItem>
                                    {agents.map((a) => (
                                        <SelectItem key={a.id} value={a.id}>{a.fullName}</SelectItem>
                                    ))}
                                </SelectContent>
                            </Select>
                        </FormField>
                    ) : (
                        <div className="space-y-1.5">
                            <span className="text-sm font-medium">الوكيل</span>
                            <p className="h-9 flex items-center px-3 rounded-md border border-gray-200 bg-gray-50 text-sm text-gray-600">
                                {user?.fullName} (أنت)
                            </p>
                        </div>
                    )}

                    <div className="md:col-span-2">
                        <FormField label="ملاحظات" error={errors.notes?.message}>
                            <Textarea rows={3} maxLength={500}
                                      placeholder="مثال: زيارة أولى لمشاهدة العقار"
                                      {...register('notes')} />
                        </FormField>
                    </div>
                </div>
            </Section>

            <div className="flex items-center gap-3 pt-2">
                <Button type="submit" disabled={mutation.isPending}
                        className="bg-primary-700 hover:bg-primary-800 min-w-[120px]">
                    {mutation.isPending ? (
                        <><Loader2 className="w-4 h-4 ms-2 animate-spin" />جاري الحجز...</>
                    ) : (
                        <><Save className="w-4 h-4 ms-2" />حجز الموعد</>
                    )}
                </Button>
                <Button type="button" variant="outline" onClick={() => router.back()}>
                    إلغاء
                </Button>
            </div>
        </form>
    )
}