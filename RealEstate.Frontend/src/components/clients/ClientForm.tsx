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
import { clientService } from '@/services/client.service'
import { useAgents } from '@/hooks/useAgents'
import { usePermissions } from '@/hooks/usePermissions'
import { LEAD_SOURCES } from '@/constants/clients'
import type { ApiResponse } from '@/types/api.types'
import type { ClientPayload } from '@/types/client.types'
import { ROUTES } from '@/constants/routes'

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/

const schema = z.object({
    fullName: z.string().min(1, 'اسم العميل مطلوب').max(200),
    phone:    z.string().min(1, 'رقم الجوال مطلوب')
               .regex(/^05\d{8}$/, 'رقم الجوال غير صحيح — مثال: 0501234567'),
    email:    z.string()
               .refine(v => v === '' || EMAIL_RE.test(v), 'البريد الإلكتروني غير صحيح')
               .optional(),
    nationalId:      z.string().max(50).optional(),
    nationality:     z.string().max(100).optional(),
    source:          z.string().optional(),
    notes:           z.string().max(2000).optional(),
    isActive:        z.boolean().optional(),
    assignedAgentId: z.string().optional()
})

type ClientFormValues = z.infer<typeof schema>

// "" must never reach the backend: its validators only skip null
const clean = (v?: string) => {
    const t = v?.trim()
    return t ? t : undefined
}

interface ClientFormProps {
    defaultValues?: Partial<ClientFormValues>
    clientId?:      string
}

export function ClientForm({ defaultValues, clientId }: ClientFormProps) {
    const router      = useRouter()
    const queryClient = useQueryClient()
    const isEdit      = !!clientId
    const { user, canAdmin, isAgent } = usePermissions()

    // the picker exists only when an admin creates a client; agents get themselves
    const showAgentPicker = !isEdit && canAdmin
    const agents = useAgents(showAgentPicker)

    const {
        register, handleSubmit, setValue, watch,
        formState: { errors }
    } = useForm<ClientFormValues>({
        resolver: zodResolver(schema),
        defaultValues: { isActive: true, ...defaultValues }
    })

    const source          = watch('source')
    const assignedAgentId = watch('assignedAgentId')

    function toPayload(v: ClientFormValues): ClientPayload {
        return {
            fullName:    v.fullName.trim(),
            phone:       v.phone.trim(),
            email:       clean(v.email),
            nationalId:  clean(v.nationalId),
            nationality: clean(v.nationality),
            source:      v.source || undefined,
            notes:       clean(v.notes),
            isActive:    v.isActive,
            // create only: update never changes the agent (that is the reassign endpoint)
            assignedAgentId: isEdit
                ? undefined
                : (canAdmin ? v.assignedAgentId : isAgent ? user?.userId : undefined)
        }
    }

    const mutation = useMutation({
        mutationFn: async (data: ClientFormValues): Promise<ApiResponse<unknown>> =>
            isEdit
                ? clientService.updateClient(clientId!, toPayload(data))
                : clientService.createClient(toPayload(data)),
        onSuccess: (response) => {
            if (!response.success) {
                toast.error(response.errors[0] ?? 'حدث خطأ')
                return
            }
            toast.success(isEdit ? 'تم تحديث العميل بنجاح' : 'تم إضافة العميل بنجاح')
            queryClient.invalidateQueries({ queryKey: ['clients'] })
            if (clientId) queryClient.invalidateQueries({ queryKey: ['client', clientId] })
            router.push(isEdit ? `${ROUTES.CLIENTS}/${clientId}` : ROUTES.CLIENTS)
        }
    })

    const onInvalid = (errs: FieldErrors<ClientFormValues>) => {
        console.error('validation failed:', errs)
        toast.error('يوجد حقول غير صحيحة في النموذج')
    }

    return (
        <form onSubmit={handleSubmit((d) => mutation.mutate(d), onInvalid)} className="space-y-6">
            <Section title="المعلومات الأساسية">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <FormField label="الاسم الكامل *" error={errors.fullName?.message}>
                        <Input placeholder="عبدالرحمن خالد السبيعي" {...register('fullName')} />
                    </FormField>

                    <FormField label="رقم الجوال *" error={errors.phone?.message}>
                        <Input dir="ltr" className="text-left" placeholder="05xxxxxxxx"
                               {...register('phone')} />
                    </FormField>

                    <FormField label="البريد الإلكتروني" error={errors.email?.message}>
                        <Input type="email" dir="ltr" className="text-left"
                               placeholder="اختياري" {...register('email')} />
                    </FormField>

                    <FormField label="مصدر العميل">
                        <Select
                            value={source || 'none'}
                            onValueChange={(v) =>
                                setValue('source', !v || v === 'none' ? undefined : v)}
                        >
                            <SelectTrigger><SelectValue placeholder="اختر المصدر" /></SelectTrigger>
                            <SelectContent>
                                <SelectItem value="none">غير محدد</SelectItem>
                                {LEAD_SOURCES.map((s) => (
                                    <SelectItem key={s.key} value={s.key}>{s.label}</SelectItem>
                                ))}
                            </SelectContent>
                        </Select>
                    </FormField>

                    <FormField label="رقم الهوية" error={errors.nationalId?.message}>
                        <Input dir="ltr" className="text-left" placeholder="اختياري"
                               {...register('nationalId')} />
                    </FormField>

                    <FormField label="الجنسية" error={errors.nationality?.message}>
                        <Input placeholder="سعودي" {...register('nationality')} />
                    </FormField>

                    {showAgentPicker && (
                        <div className="md:col-span-2">
                            <FormField label="الوكيل المسؤول">
                                <Select
                                    value={assignedAgentId || 'none'}
                                    onValueChange={(v) =>
                                        setValue('assignedAgentId', !v || v === 'none' ? undefined : v)}
                                >
                                    <SelectTrigger><SelectValue placeholder="اختر الوكيل" /></SelectTrigger>
                                    <SelectContent>
                                        <SelectItem value="none">بدون وكيل</SelectItem>
                                        {agents.map((a) => (
                                            <SelectItem key={a.id} value={a.id}>{a.fullName}</SelectItem>
                                        ))}
                                    </SelectContent>
                                </Select>
                            </FormField>
                        </div>
                    )}
                </div>
            </Section>

            <Section title="ملاحظات">
                <Textarea rows={3} placeholder="ملاحظات إضافية…" {...register('notes')} />
            </Section>

            {isEdit && (
                <Section title="الحالة">
                    <div className="flex items-center justify-between p-3 rounded-xl border border-gray-100 bg-gray-50">
                        <Label className="font-normal">عميل نشط</Label>
                        <Switch
                            checked={!!watch('isActive')}
                            onCheckedChange={(c) => setValue('isActive', c)}
                        />
                    </div>
                </Section>
            )}

            <div className="flex items-center gap-3 pt-2">
                <Button type="submit" disabled={mutation.isPending}
                        className="bg-primary-700 hover:bg-primary-800 min-w-[120px]">
                    {mutation.isPending ? (
                        <><Loader2 className="w-4 h-4 ms-2 animate-spin" />جاري الحفظ...</>
                    ) : (
                        <><Save className="w-4 h-4 ms-2" />{isEdit ? 'حفظ التعديلات' : 'إضافة العميل'}</>
                    )}
                </Button>
                <Button type="button" variant="outline" onClick={() => router.back()}>إلغاء</Button>
            </div>
        </form>
    )
}