'use client'

import { useForm, type FieldErrors } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
import { useMutation } from '@tanstack/react-query'
import { useRouter } from 'next/navigation'
import { toast } from 'sonner'
import { Loader2, Save, ShieldAlert } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Textarea } from '@/components/ui/textarea'
import { Section, FormField } from '@/components/common/FormParts'
import { EntityPicker } from '@/components/common/EntityPicker'
import { EmptyState } from '@/components/common/EmptyState'
import { Segmented } from '@/components/common/Segmented'
import { maintenanceService } from '@/services/maintenance.service'
import { propertyService } from '@/services/property.service'
import { clientService } from '@/services/client.service'
import { usePermissions } from '@/hooks/usePermissions'
import { useMaintenanceRefresh } from '@/hooks/useMaintenanceRefresh'
import { MAINTENANCE_CATEGORIES, MAINTENANCE_PRIORITIES } from '@/constants/maintenance'
import { ClientListItem } from '@/types/client.types'
import { PropertyListItem } from '@/types/property.types'
import { ROUTES } from '@/constants/routes'

const schema = z.object({
    title:       z.string().trim().min(1, 'عنوان الطلب مطلوب').max(200, 'العنوان لا يتجاوز 200 حرف'),
    description: z.string().max(2000, 'الوصف لا يتجاوز 2000 حرف').optional(),
    category:    z.enum(['Plumbing', 'Electric', 'AC', 'Elevator', 'Structure', 'Painting', 'Other'],
                        { error: 'التصنيف مطلوب' }),
    priority:    z.enum(['Low', 'Medium', 'High', 'Urgent'], { error: 'الأولوية مطلوبة' }),
    propertyId:  z.string().optional(),
    clientId:    z.string().optional()
})

type MaintenanceFormValues = z.infer<typeof schema>

// every status, not just available: tenants report problems in rented properties
const fetchProperties = async (s: string) =>
    (await propertyService.searchProperties(s, { anyStatus: true })).data?.items ?? []

const fetchClients = async (s: string) =>
    (await clientService.getClients({
        search: s || undefined, isActive: true, pageSize: 8
    })).data?.items ?? []

export function MaintenanceForm() {
    const router  = useRouter()
    const refresh = useMaintenanceRefresh()
    const { canWrite } = usePermissions()

    const {
        register, handleSubmit, setValue, watch,
        formState: { errors }
    } = useForm<MaintenanceFormValues>({
        resolver:      zodResolver(schema),
        defaultValues: { priority: 'Medium' }
    })

    const category   = watch('category')
    const priority   = watch('priority')
    const propertyId = watch('propertyId')
    const clientId   = watch('clientId')

    const mutation = useMutation({
        mutationFn: (v: MaintenanceFormValues) => maintenanceService.create({
            title:       v.title.trim(),
            description: v.description?.trim() || undefined,
            category:    v.category,
            priority:    v.priority,
            propertyId:  v.propertyId || undefined,
            clientId:    v.clientId || undefined
        }),
        onSuccess: (response) => {
            if (!response.success) {
                toast.error(response.errors[0] ?? 'حدث خطأ')
                return
            }
            toast.success('تم إنشاء طلب الصيانة')
            refresh()
            router.push(`${ROUTES.MAINTENANCE}/${response.data}`)
        }
    })

    const onInvalid = (errs: FieldErrors<MaintenanceFormValues>) => {
        console.error('validation failed:', errs)
        toast.error('يوجد حقول غير صحيحة في النموذج')
    }

    // after every hook, so the hook order never changes
    if (!canWrite) {
        return (
            <EmptyState
                icon={ShieldAlert}
                title="ليس لديك صلاحية"
                description="إنشاء طلبات الصيانة غير متاح لحسابك"
                action={{ label: 'رجوع', onClick: () => router.back() }}
            />
        )
    }

    return (
        <form onSubmit={handleSubmit((v) => mutation.mutate(v), onInvalid)} className="space-y-6">
            <Section title="تفاصيل الطلب">
                <div className="space-y-4">
                    <FormField label="عنوان الطلب *" error={errors.title?.message}>
                        <Input maxLength={200} placeholder="مثال: تسريب مياه في الحمام الرئيسي"
                               {...register('title')} />
                    </FormField>

                    <FormField label="التصنيف *" error={errors.category?.message}>
                        <Segmented
                            options={MAINTENANCE_CATEGORIES}
                            value={category}
                            onChange={(k) => setValue('category', k, { shouldValidate: true })}
                        />
                    </FormField>

                    <FormField label="الأولوية *" error={errors.priority?.message}>
                        <Segmented
                            options={MAINTENANCE_PRIORITIES}
                            value={priority}
                            onChange={(k) => setValue('priority', k, { shouldValidate: true })}
                        />
                    </FormField>

                    <FormField label="الوصف" error={errors.description?.message}>
                        <Textarea rows={3} maxLength={2000}
                                  placeholder="تفاصيل المشكلة وموقعها داخل العقار…"
                                  {...register('description')} />
                    </FormField>
                </div>
            </Section>

            <Section title="العقار والعميل (اختياري)">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <FormField label="العقار">
                        <EntityPicker<PropertyListItem>
                            value={propertyId}
                            placeholder="ابحث بالاسم أو الكود أو الحي"
                            queryKey="all-properties"
                            fetcher={fetchProperties}
                            getId={(p) => p.id}
                            getLabel={(p) => p.title}
                            renderItem={(p) => (
                                <>
                                    <p className="text-sm text-gray-900">{p.title}</p>
                                    <p className="text-xs text-gray-400">
                                        {p.type} · {p.propertyCode} · {p.city} · {p.status}
                                    </p>
                                </>
                            )}
                            onChange={(id) => setValue('propertyId', id)}
                        />
                    </FormField>

                    <FormField label="العميل المبلّغ">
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
                            onChange={(id) => setValue('clientId', id)}
                        />
                    </FormField>
                </div>
            </Section>

            <div className="flex items-center gap-3 pt-2">
                <Button type="submit" disabled={mutation.isPending}
                        className="bg-primary-700 hover:bg-primary-800 min-w-30">
                    {mutation.isPending ? (
                        <><Loader2 className="w-4 h-4 ms-2 animate-spin" />جاري الإنشاء...</>
                    ) : (
                        <><Save className="w-4 h-4 ms-2" />إنشاء الطلب</>
                    )}
                </Button>
                <Button type="button" variant="outline" onClick={() => router.back()}>
                    إلغاء
                </Button>
            </div>
        </form>
    )
}