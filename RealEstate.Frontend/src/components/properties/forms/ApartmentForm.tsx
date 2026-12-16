'use client'
import { OwnerPicker } from '@/components/owners/OwnerPicker'
import { useAgents } from '@/hooks/useAgents'
import { usePermissions } from '@/hooks/usePermissions'
import type { ApiResponse } from '@/types/api.types'
import { useForm } from 'react-hook-form'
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
import {
    Select,
    SelectContent,
    SelectItem,
    SelectTrigger,
    SelectValue
} from '@/components/ui/select'
import { Switch } from '@/components/ui/switch'
import { propertyService } from '@/services/property.service'
import { ROUTES } from '@/constants/routes'

// ── Validation Schema ──────────────────────────────
const schema = z.object({
    title:       z.string().min(1, 'العنوان مطلوب').max(200),
    description: z.string().optional(),
    purpose:     z.string().min(1, 'الغرض مطلوب'),
    price:       z.number({ error: 'السعر مطلوب' })
                  .positive('السعر يجب أن يكون أكبر من صفر'),
    area:        z.number({ error: 'المساحة مطلوبة' })
                  .positive('المساحة يجب أن تكون أكبر من صفر'),
    city:        z.string().min(1, 'المدينة مطلوبة'),
    district:    z.string().min(1, 'الحي مطلوب'),
    address:     z.string().optional(),
    parkingSpots:       z.number().optional(),
    ageInYears:         z.number().optional(),
    regaLicenseNumber:  z.string().optional(),
    deedNumber:         z.string().optional(),
    municipalityNumber: z.string().optional(),

    bedrooms:    z.number({ error: 'عدد الغرف مطلوب' })
                  .min(1, 'يجب أن يكون غرفة واحدة على الأقل'),
    bathrooms:   z.number({ error: 'عدد دورات المياه مطلوب' })
                  .min(1, 'يجب أن تكون دورة مياه واحدة على الأقل'),
    livingRooms: z.number().optional(),
    floorNumber: z.number().optional(),

    // no .default() here, defaults are set in useForm
    hasElevator:  z.boolean(),
    hasBalcony:   z.boolean(),
    hasCentralAC: z.boolean(),
    hasMaidRoom:  z.boolean(),
    hasStorage:   z.boolean(),

    furnishedStatus: z.string().optional(),

    ownerId:         z.string().optional(),
    agentId:         z.string().optional(),
    latitude:        z.number().optional(),
    longitude:       z.number().optional(),
    facingDirection: z.string().optional(),
    isFeatured:      z.boolean().optional(),
    isPublished:     z.boolean().optional(),
})

// renamed: FormData is a global browser type
type ApartmentFormValues = z.infer<typeof schema>



const FEATURES = [
    { field: 'hasElevator',  label: 'مصعد' },
    { field: 'hasBalcony',   label: 'بلكونة' },
    { field: 'hasCentralAC', label: 'تكييف مركزي' },
    { field: 'hasMaidRoom',  label: 'غرفة خادمة' },
    { field: 'hasStorage',   label: 'مستودع' }
] as const
const PUBLISH_FLAGS = [
    { field: 'isPublished', label: 'منشور' },
    { field: 'isFeatured',  label: 'مميز' }
] as const

interface ApartmentFormProps {
    defaultValues?: Partial<ApartmentFormValues>
    apartmentId?:   string
    ownerName?:     string   // label for the current owner, edit mode only
}

export function ApartmentForm({ defaultValues, apartmentId, ownerName }: ApartmentFormProps) {
    const router      = useRouter()
    const queryClient = useQueryClient()
    const isEdit      = !!apartmentId
        // Permissions and ownership
    const { canAdmin } = usePermissions()
    const agents = useAgents(canAdmin)

   
    const {
        register, handleSubmit, setValue, watch,
        formState: { errors, isSubmitting }
    } = useForm<ApartmentFormValues>({
        resolver: zodResolver(schema),
        defaultValues: {
            hasElevator:  false,
            hasBalcony:   false,
            hasCentralAC: false,
            hasMaidRoom:  false,
            hasStorage:   false,
            ...defaultValues
        }
    })
 // Watch ownership fields
    const ownerId = watch('ownerId')
    const agentId = watch('agentId')

   const mutation = useMutation({
    mutationFn: async (
        data: ApartmentFormValues
    ): Promise<ApiResponse<unknown>> =>
        isEdit
            ? propertyService.updateApartment(apartmentId!, data)
            : propertyService.createApartment(data),

    onSuccess: () => {
        toast.success(
            isEdit
                ? 'تم تحديث الشقة بنجاح'
                : 'تم إضافة الشقة بنجاح'
        )

        // Refresh apartments list
        queryClient.invalidateQueries({
            queryKey: ['apartments']
        })

        // Refresh apartment details
        if (apartmentId) {
            queryClient.invalidateQueries({
                queryKey: ['apartment', apartmentId]
            })
        }

        router.push(
            isEdit
                ? `${ROUTES.APARTMENTS}/${apartmentId}`
                : ROUTES.APARTMENTS
        )
    }
})

    const onSubmit = (data: ApartmentFormValues) => mutation.mutate(data)

    return (
        <form
            onSubmit={handleSubmit(onSubmit)}
            className="space-y-6"
        >
            {/* ── Basic Info ────────────────────── */}
            <Section title="المعلومات الأساسية">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">

                    {/* Title */}
                    <div className="md:col-span-2 space-y-1.5">
                        <Label>عنوان العقار *</Label>
                        <Input
                            placeholder="مثال: شقة فاخرة في حي العليا"
                            {...register('title')}
                        />
                        <FieldError message={errors.title?.message} />
                    </div>

                    {/* Purpose */}
                    <FormField
                        label="الغرض *"
                        error={errors.purpose?.message}
                    >
                        <Select
    onValueChange={(v) => setValue('purpose', v ?? '', { shouldValidate: true })}
    defaultValue={defaultValues?.purpose}
>
                            <SelectTrigger>
                                <SelectValue placeholder="اختر الغرض" />
                            </SelectTrigger>
                            <SelectContent>
                                <SelectItem value="ForRent">للإيجار</SelectItem>
                                <SelectItem value="ForSale">للبيع</SelectItem>
                                <SelectItem value="ForRentAndSale">للبيع أو للإيجار</SelectItem>
                            </SelectContent>
                        </Select>
                    </FormField>

                    {/* Price */}
                    <FormField
                        label="السعر (ريال سعودي) *"
                        error={errors.price?.message}
                    >
                        <Input
                            type="number"
                            placeholder="0"
                            {...register('price', { valueAsNumber: true })}
                        />
                    </FormField>

                    {/* Area */}
                    <FormField
                        label="المساحة (م²) *"
                        error={errors.area?.message}
                    >
                        <Input
                            type="number"
                            placeholder="0"
                            {...register('area', { valueAsNumber: true })}
                        />
                    </FormField>

                    {/* Description */}
                    <div className="md:col-span-2 space-y-1.5">
                        <Label>الوصف</Label>
                        <Textarea
                            placeholder="وصف تفصيلي للعقار..."
                            rows={3}
                            {...register('description')}
                        />
                    </div>
                </div>
            </Section>
<Section title="الملكية والوكيل">
    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div className="space-y-1.5">
            <Label>المالك</Label>
            <OwnerPicker
                value={ownerId}
                initialLabel={ownerName}
                onChange={(id) => setValue('ownerId', id)}
            />
        </div>

        {canAdmin && (
            <div className="space-y-1.5">
                <Label>الوكيل المسؤول</Label>
                <Select
                    value={agentId || 'none'}
                    onValueChange={(v) =>
                        setValue('agentId', !v || v === 'none' ? undefined : v)}
                >
                    <SelectTrigger><SelectValue placeholder="اختر الوكيل" /></SelectTrigger>
                    <SelectContent>
                        <SelectItem value="none">بدون وكيل</SelectItem>
                        {agents.map((a) => (
                            <SelectItem key={a.id} value={a.id}>{a.fullName}</SelectItem>
                        ))}
                    </SelectContent>
                </Select>
            </div>
        )}
    </div>
</Section>
            {/* ── Location ──────────────────────── */}
            <Section title="الموقع">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">

                    <FormField
                        label="المدينة *"
                        error={errors.city?.message}
                    >
                        <Input
                            placeholder="الرياض"
                            {...register('city')}
                        />
                    </FormField>

                    <FormField
                        label="الحي *"
                        error={errors.district?.message}
                    >
                        <Input
                            placeholder="العليا"
                            {...register('district')}
                        />
                    </FormField>

                    <div className="md:col-span-2 space-y-1.5">
                        <Label>العنوان التفصيلي</Label>
                        <Input
                            placeholder="شارع التخصصي، برج الأفق"
                            {...register('address')}
                        />
                    </div>
                </div>
            </Section>

            {/* ── Apartment Details ─────────────── */}
            <Section title="تفاصيل الشقة">
                <div className="grid grid-cols-2 md:grid-cols-4 gap-4">

                    <FormField
                        label="غرف النوم *"
                        error={errors.bedrooms?.message}
                    >
                        <Input
                            type="number"
                            min={1}
                            {...register('bedrooms', { valueAsNumber: true })}
                        />
                    </FormField>

                    <FormField
                        label="دورات المياه *"
                        error={errors.bathrooms?.message}
                    >
                        <Input
                            type="number"
                            min={1}
                            {...register('bathrooms', { valueAsNumber: true })}
                        />
                    </FormField>

                    <FormField
                        label="غرف المعيشة"
                        error={errors.livingRooms?.message}
                    >
                        <Input
                            type="number"
                            min={0}
                            {...register('livingRooms', {
    setValueAs: (v) => v === '' ? undefined : Number(v)
})}
                        />
                    </FormField>

                    <FormField
                        label="رقم الدور"
                        error={errors.floorNumber?.message}
                    >
                        <Input
                            type="number"
                            min={0}
                            {...register('floorNumber', { valueAsNumber: true })}
                        />
                    </FormField>

                    <FormField
                        label="مواقف السيارات"
                        error={errors.parkingSpots?.message}
                    >
                        <Input
                            type="number"
                            min={0}
                            {...register('parkingSpots', { valueAsNumber: true })}
                        />
                    </FormField>

                    <FormField
                        label="عمر العقار (سنوات)"
                        error={errors.ageInYears?.message}
                    >
                        <Input
                            type="number"
                            min={0}
                            {...register('ageInYears', { valueAsNumber: true })}
                        />
                    </FormField>

                    <div className="md:col-span-2">
                        <FormField
                            label="حالة التأثيث"
                            error={undefined}
                        >
                           <Select
    onValueChange={(v) => setValue('furnishedStatus', v ?? undefined)}
    defaultValue={defaultValues?.furnishedStatus}
>
                                <SelectTrigger>
                                    <SelectValue placeholder="اختر" />
                                </SelectTrigger>
                                <SelectContent>
                                    <SelectItem value="FullyFurnished">مفروش</SelectItem>
                                    <SelectItem value="Unfurnished">غير مفروش</SelectItem>
                                    <SelectItem value="SemiFurnished">نصف مفروش</SelectItem>
                                </SelectContent>
                            </Select>
                        </FormField>
                    </div>
                </div>
            </Section>

            {/* ── Features ──────────────────────── */}
<Section title="المميزات">
    <div className="grid grid-cols-2 md:grid-cols-3 gap-4">
        {FEATURES.map(({ field, label }) => (
            <div
                key={field}
                className="flex items-center justify-between p-3 rounded-xl border border-gray-100 bg-gray-50"
            >
                <Label className="font-normal cursor-pointer">{label}</Label>
                <Switch
                    checked={watch(field)}
                   onCheckedChange={(checked) =>
    setValue(field, checked, {
        shouldDirty: true,
        shouldValidate: true
    })
}
                />
            </div>
        ))}
    </div>
</Section>
{/* ── Publish Flags (Edit Mode Only) ── */}
{isEdit && (
    <Section title="النشر والتمييز">
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            {PUBLISH_FLAGS.map(({ field, label }) => (
                <div
                    key={field}
                    className="flex items-center justify-between p-3 rounded-xl border border-gray-100 bg-gray-50"
                >
                    <Label className="font-normal">{label}</Label>
                    <Switch
                        checked={!!watch(field)}
                        onCheckedChange={(checked) => setValue(field, checked)}
                    />
                </div>
            ))}
        </div>
    </Section>
)}
            {/* ── Legal ─────────────────────────── */}
            <Section title="المعلومات القانونية">
                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                    <FormField label="رقم الصك" error={undefined}>
                        <Input
                            placeholder="اختياري"
                            {...register('deedNumber')}
                        />
                    </FormField>
                    <FormField label="ترخيص فال" error={undefined}>
                        <Input
                            placeholder="اختياري"
                            {...register('regaLicenseNumber')}
                        />
                    </FormField>
                    <FormField label="رقم البلدية" error={undefined}>
                        <Input
                            placeholder="اختياري"
                            {...register('municipalityNumber')}
                        />
                    </FormField>
                </div>
            </Section>

            {/* ── Submit ────────────────────────── */}
            <div className="flex items-center gap-3 pt-2">
                <Button
                    type="submit"
                    disabled={isSubmitting || mutation.isPending}
                    className="bg-primary hover:bg-primary-800 min-w-[120px]"
                >
                    {(isSubmitting || mutation.isPending) ? (
                        <>
                            <Loader2 className="w-4 h-4 ms-2 animate-spin" />
                            جاري الحفظ...
                        </>
                    ) : (
                        <>
                            <Save className="w-4 h-4 ms-2" />
                            {isEdit ? 'حفظ التعديلات' : 'إضافة الشقة'}
                        </>
                    )}
                </Button>
                <Button
                    type="button"
                    variant="outline"
                    onClick={() => router.back()}
                >
                    إلغاء
                </Button>
            </div>
        </form>
    )
}

// ── Helper components ──────────────────────────────
function Section({
    title,
    children
}: {
    title:    string
    children: React.ReactNode
}) {
    return (
        <div className="bg-white rounded-2xl shadow-sm border border-gray-100 p-5">
            <h2 className="font-semibold text-gray-900 mb-4 pb-3 border-b border-gray-100">
                {title}
            </h2>
            {children}
        </div>
    )
}

function FormField({
    label,
    error,
    children
}: {
    label:    string
    error:    string | undefined
    children: React.ReactNode
}) {
    return (
        <div className="space-y-1.5">
            <Label>{label}</Label>
            {children}
            <FieldError message={error} />
        </div>
    )
}

function FieldError({ message }: { message?: string }) {
    if (!message) return null
    return (
        <p className="text-xs text-red-500">{message}</p>
    )
}