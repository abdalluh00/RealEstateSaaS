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
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import { Switch } from '@/components/ui/switch'
import {
    Select, SelectContent, SelectItem, SelectTrigger, SelectValue
} from '@/components/ui/select'
import { Section, FormField } from '@/components/common/FormParts'
import { ownerService } from '@/services/owner.service'
import type { ApiResponse } from '@/types/api.types'
import type { OwnerPayload } from '@/types/owner.types'
import { ROUTES } from '@/constants/routes'

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/
const normalizeIban = (v: string) => v.replace(/\s/g, '').toUpperCase()

const schema = z.object({
    fullName: z.string().min(1, 'اسم المالك مطلوب').max(200),
    phone:    z.string().min(1, 'رقم الجوال مطلوب')
               .regex(/^05\d{8}$/, 'رقم الجوال غير صحيح — مثال: 0501234567'),
    email:    z.string()
               .refine(v => v === '' || EMAIL_RE.test(v), 'البريد الإلكتروني غير صحيح')
               .optional(),
    nationalId:  z.string().max(50).optional(),
    nationality: z.string().max(100).optional(),
    ownerType:   z.string().min(1),
    companyName: z.string().max(200).optional(),
    iban:        z.string()
                  .refine(v => v === '' || /^SA\d{22}$/.test(normalizeIban(v)),
                          'رقم الآيبان غير صحيح — يبدأ بـ SA ويتكون من 24 خانة')
                  .optional(),
    commissionRate: z.number()
                     .min(0, 'النسبة لا يمكن أن تكون سالبة')
                     .max(100, 'النسبة لا تتجاوز 100')
                     .optional(),
    notes:    z.string().max(2000).optional(),
    isActive: z.boolean().optional()
}).refine(
    d => d.ownerType !== 'Company' || !!d.companyName?.trim(),
    { message: 'اسم الشركة مطلوب عند اختيار نوع الشركة', path: ['companyName'] }
)

type OwnerFormValues = z.infer<typeof schema>

// empty input becomes undefined instead of NaN
const optionalNumber = {
    setValueAs: (v: string) => (v === '' || v == null ? undefined : Number(v))
}

// "" must never reach the backend: its validators only skip null,
// and the NationalId unique index only ignores NULL
const clean = (v?: string) => {
    const t = v?.trim()
    return t ? t : undefined
}

function toPayload(v: OwnerFormValues): OwnerPayload {
    return {
        fullName:       v.fullName.trim(),
        phone:          v.phone.trim(),
        email:          clean(v.email),
        nationalId:     clean(v.nationalId),
        nationality:    clean(v.nationality),
        ownerType:      v.ownerType,
        companyName:    v.ownerType === 'Company' ? clean(v.companyName) : undefined,
        iban:           clean(v.iban) ? normalizeIban(v.iban!) : undefined,
        commissionRate: v.commissionRate,
        notes:          clean(v.notes),
        isActive:       v.isActive
    }
}

interface OwnerFormProps {
    defaultValues?: Partial<OwnerFormValues>
    ownerId?:       string
}

export function OwnerForm({ defaultValues, ownerId }: OwnerFormProps) {
    const router      = useRouter()
    const queryClient = useQueryClient()
    const isEdit      = !!ownerId

    const {
        register, handleSubmit, setValue, watch,
        formState: { errors }
    } = useForm<OwnerFormValues>({
        resolver: zodResolver(schema),
        defaultValues: {
            ownerType: 'Individual',
            isActive:  true,
            ...defaultValues
        }
    })

    const ownerType = watch('ownerType')

    // errors reach the user through the global QueryClient handler
    const mutation = useMutation({
        mutationFn: async (data: OwnerFormValues): Promise<ApiResponse<unknown>> =>
            isEdit
                ? ownerService.updateOwner(ownerId!, toPayload(data))
                : ownerService.createOwner(toPayload(data)),
        onSuccess: (response) => {
            if (!response.success) {
                toast.error(response.errors[0] ?? 'حدث خطأ')
                return
            }
            toast.success(isEdit ? 'تم تحديث المالك بنجاح' : 'تم إضافة المالك بنجاح')
            queryClient.invalidateQueries({ queryKey: ['owners'] })
            if (ownerId)
                queryClient.invalidateQueries({ queryKey: ['owner', ownerId] })
            router.push(isEdit ? `${ROUTES.OWNERS}/${ownerId}` : ROUTES.OWNERS)
        }
    })

   const onInvalid = (errs: FieldErrors<OwnerFormValues>) => {
    console.log('Validation errors:', JSON.stringify(errs, null, 2))

    Object.entries(errs).forEach(([field, error]) => {
        console.error(`Field: ${field}`, error)
    })

    toast.error('يوجد حقول غير صحيحة في النموذج')
}

    return (
        <form
            onSubmit={handleSubmit((d) => mutation.mutate(d), onInvalid)}
            className="space-y-6"
        >
            <Section title="المعلومات الأساسية">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <FormField label="الاسم الكامل *" error={errors.fullName?.message}>
                        <Input placeholder="محمد عبدالله الغامدي" {...register('fullName')} />
                    </FormField>

                    <FormField label="رقم الجوال *" error={errors.phone?.message}>
                        <Input dir="ltr" className="text-left" placeholder="05xxxxxxxx"
                               {...register('phone')} />
                    </FormField>

                    <FormField label="البريد الإلكتروني" error={errors.email?.message}>
                        <Input type="email" dir="ltr" className="text-left"
                               placeholder="اختياري" {...register('email')} />
                    </FormField>

                    <FormField label="نوع المالك *">
                        <Select
                            value={ownerType}
                            onValueChange={(v) =>
                                setValue('ownerType', v ?? 'Individual', { shouldValidate: true })}
                        >
                            <SelectTrigger><SelectValue placeholder="اختر النوع" /></SelectTrigger>
                            <SelectContent>
                                <SelectItem value="Individual">فرد</SelectItem>
                                <SelectItem value="Company">شركة</SelectItem>
                            </SelectContent>
                        </Select>
                    </FormField>

                    {ownerType === 'Company' && (
                        <div className="md:col-span-2">
                            <FormField label="اسم الشركة *" error={errors.companyName?.message}>
                                <Input placeholder="مجموعة الشهري للاستثمار"
                                       {...register('companyName')} />
                            </FormField>
                        </div>
                    )}
                </div>
            </Section>

            <Section title="الهوية والبيانات المالية">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <FormField label="رقم الهوية" error={errors.nationalId?.message}>
                        <Input dir="ltr" className="text-left" placeholder="اختياري"
                               {...register('nationalId')} />
                    </FormField>

                    <FormField label="الجنسية" error={errors.nationality?.message}>
                        <Input placeholder="سعودي" {...register('nationality')} />
                    </FormField>

                    <FormField label="رقم الآيبان" error={errors.iban?.message}>
                        <Input dir="ltr" className="text-left" placeholder="SA…"
                               {...register('iban')} />
                    </FormField>

                    <FormField label="نسبة العمولة (%)" error={errors.commissionRate?.message}>
                        <Input type="number" step="0.01" min={0} max={100}
                               {...register('commissionRate', optionalNumber)} />
                    </FormField>
                </div>
            </Section>

            <Section title="ملاحظات">
                <Textarea rows={3} placeholder="ملاحظات إضافية…" {...register('notes')} />
            </Section>

            {isEdit && (
                <Section title="الحالة">
                    <div className="flex items-center justify-between p-3 rounded-xl border border-gray-100 bg-gray-50">
                        <Label className="font-normal">مالك نشط</Label>
                        <Switch
                            checked={!!watch('isActive')}
                            onCheckedChange={(c) => setValue('isActive', c)}
                        />
                    </div>
                </Section>
            )}

            <div className="flex items-center gap-3 pt-2">
                <Button
                    type="submit"
                    disabled={mutation.isPending}
                    className="bg-primary-700 hover:bg-primary-800 min-w-[120px]"
                >
                    {mutation.isPending ? (
                        <><Loader2 className="w-4 h-4 ms-2 animate-spin" />جاري الحفظ...</>
                    ) : (
                        <><Save className="w-4 h-4 ms-2" />{isEdit ? 'حفظ التعديلات' : 'إضافة المالك'}</>
                    )}
                </Button>
                <Button type="button" variant="outline" onClick={() => router.back()}>
                    إلغاء
                </Button>
            </div>
        </form>
    )
}