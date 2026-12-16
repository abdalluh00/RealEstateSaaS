'use client'

import { useState } from 'react'
import { useForm, type FieldErrors } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
import { useMutation, useQuery } from '@tanstack/react-query'
import { useRouter } from 'next/navigation'
import { toast } from 'sonner'
import { Loader2, Save, ShieldAlert } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import {
    Select, SelectContent, SelectItem, SelectTrigger, SelectValue
} from '@/components/ui/select'
import { Section, FormField } from '@/components/common/FormParts'
import { EntityPicker } from '@/components/common/EntityPicker'
import { EmptyState } from '@/components/common/EmptyState'
import { LoadingSpinner } from '@/components/common/LoadingSpinner'
import { contractService } from '@/services/contract.service'
import { clientService } from '@/services/client.service'
import { propertyService } from '@/services/property.service'
import { useAgents } from '@/hooks/useAgents'
import { useDebounce } from '@/hooks/useDebounce'
import { usePermissions } from '@/hooks/usePermissions'
import { useContractRefresh } from '@/hooks/useContractRefresh'
import { optionalNumber } from '@/lib/forms'
import { formatMoney } from '@/lib/format'
import { dateInputToIso, formatDate, parseApiDate, todayStr } from '@/lib/dates'
import {
    COMMISSION_TYPES, CONTRACT_TYPES, MANUAL_PAYMENT_METHODS, PAYMENT_CYCLES
} from '@/constants/contracts'
import { ClientListItem } from '@/types/client.types'
import { PropertyListItem } from '@/types/property.types'
import {
    CommissionTypeKey, ContractPayload, ContractTypeKey, PaymentCycleKey
} from '@/types/contract.types'
import { ROUTES } from '@/constants/routes'
import { cn } from '@/lib/utils'

const schema = z.object({
    contractType:    z.enum(['Rent', 'Sale']),
    propertyId:      z.string().min(1, 'العقار مطلوب'),
    clientId:        z.string().min(1, 'العميل مطلوب'),
    agentId:         z.string().min(1, 'الوكيل مطلوب'),
    amount:          z.number({ error: 'المبلغ مطلوب' }).positive('المبلغ يجب أن يكون أكبر من صفر'),
    securityDeposit: z.number().min(0, 'مبلغ التأمين لا يمكن أن يكون سالباً').optional(),
    paymentCycle:    z.string().optional(),
    paymentMethod:   z.string().optional(),
    commissionType:  z.enum(['Fixed', 'Percentage']),
    commission:      z.number({ error: 'العمولة مطلوبة' }).min(0, 'العمولة لا يمكن أن تكون سالبة'),
    startDate:       z.string().min(1, 'تاريخ البداية مطلوب'),
    endDate:         z.string().optional(),
    notes:           z.string().max(2000).optional()
}).superRefine((d, ctx) => {
    if (d.contractType === 'Rent') {
        if (!d.paymentCycle)
            ctx.addIssue({ code: 'custom', path: ['paymentCycle'], message: 'دورة الدفع مطلوبة لعقود الإيجار' })
        if (!d.endDate)
            ctx.addIssue({ code: 'custom', path: ['endDate'], message: 'تاريخ الانتهاء مطلوب لعقود الإيجار' })
    }
    if (d.endDate && d.startDate && d.endDate <= d.startDate)
        ctx.addIssue({ code: 'custom', path: ['endDate'], message: 'تاريخ الانتهاء يجب أن يكون بعد تاريخ البداية' })
    if (d.commissionType === 'Percentage' && d.commission > 100)
        ctx.addIssue({ code: 'custom', path: ['commission'], message: 'نسبة العمولة لا تتجاوز 100' })
})

type ContractFormValues = z.infer<typeof schema>

const fetchClients = async (s: string) =>
    (await clientService.getClients({
        search: s || undefined, isActive: true, pageSize: 8
    })).data?.items ?? []

const fetchProperties = (type: ContractTypeKey) => async (s: string) =>
    (await propertyService.searchProperties(s, {
        purpose: type === 'Rent' ? 'ForRent' : 'ForSale'
    })).data?.items ?? []

function Segmented<K extends string>({ options, value, onChange }: {
    options:  readonly { key: K; label: string }[]
    value:    K
    onChange: (k: K) => void
}) {
    return (
        <div className="grid grid-flow-col auto-cols-fr gap-2">
            {options.map((o) => (
                <button
                    key={o.key}
                    type="button"
                    onClick={() => onChange(o.key)}
                    className={cn(
                        'px-3 py-2 rounded-xl text-sm border transition-colors',
                        value === o.key
                            ? 'bg-primary-700 text-white border-primary-700'
                            : 'bg-white text-gray-600 border-gray-200 hover:bg-gray-50'
                    )}
                >
                    {o.label}
                </button>
            ))}
        </div>
    )
}

function toPayload(v: ContractFormValues): ContractPayload {
    const rent = v.contractType === 'Rent'
    return {
        propertyId:      v.propertyId,
        clientId:        v.clientId,
        agentId:         v.agentId,
        contractType:    v.contractType,
        amount:          v.amount,
        // rent-only fields are dropped for a sale, even if they were filled before switching
        securityDeposit: rent ? v.securityDeposit : undefined,
        paymentCycle:    rent ? v.paymentCycle : undefined,
        paymentMethod:   v.paymentMethod || undefined,
        commissionType:  v.commissionType,
        commission:      v.commission,
        startDate:       dateInputToIso(v.startDate),
        endDate:         rent && v.endDate ? dateInputToIso(v.endDate) : undefined,
        notes:           v.notes?.trim() || undefined
    }
}

export function ContractForm() {
    const router  = useRouter()
    const refresh = useContractRefresh()
    const { user, canAdmin } = usePermissions()
    const agents = useAgents(canAdmin)
    const [selectedProperty, setSelectedProperty] = useState<PropertyListItem>()

    const {
        register, handleSubmit, setValue, watch,
        formState: { errors }
    } = useForm<ContractFormValues>({
        resolver: zodResolver(schema),
        defaultValues: {
            contractType:   'Rent',
            commissionType: 'Percentage',
            paymentCycle:   'Monthly',
            startDate:      todayStr()
        }
    })

    const contractType   = watch('contractType')
    const propertyId     = watch('propertyId')
    const clientId       = watch('clientId')
    const agentId        = watch('agentId')
    const paymentCycle   = watch('paymentCycle')
    const paymentMethod  = watch('paymentMethod')
    const commissionType = watch('commissionType')
    const commission     = watch('commission')
    const amount         = watch('amount')
    const startDate      = watch('startDate')
    const endDate        = watch('endDate')
    const isRent         = contractType === 'Rent'

    // the creating admin can be the agent too
    const agentOptions = [
        ...(user ? [{ id: user.userId, fullName: `${user.fullName} (أنا)` }] : []),
        ...agents
    ]

    // the property list depends on the contract type, so changing it clears the pick
    const changeType = (t: ContractTypeKey) => {
        if (t === contractType) return
        setValue('contractType', t)
        setValue('propertyId', '')
        setSelectedProperty(undefined)
    }

    // ── Schedule preview, computed by the backend generator ──────────
    // a primitive key keeps the debounce stable; an object would change identity every render
    const previewKey = useDebounce(
        isRent && amount > 0 && paymentCycle && startDate && endDate && endDate > startDate
            ? [amount, paymentCycle, startDate, endDate].join('|')
            : ''
    )

    const { data: previewRes, isFetching: previewLoading } = useQuery({
        queryKey: ['contract-schedule-preview', previewKey],
        queryFn: () => {
            const [a, c, s, e] = previewKey.split('|')
            return contractService.previewSchedule({
                amount:       Number(a),
                paymentCycle: c as PaymentCycleKey,
                startDate:    dateInputToIso(s),
                endDate:      dateInputToIso(e)
            })
        },
        enabled: !!previewKey
    })

    const schedule     = previewKey ? (previewRes?.data ?? []) : []
    const scheduleSum  = Math.round(schedule.reduce((s, i) => s + i.amount, 0) * 100) / 100
    const todayStart   = new Date(`${todayStr()}T00:00:00`)
    const pastCount    = schedule.filter((i) => parseApiDate(i.dueDate) < todayStart).length

    // errors (property no longer available, and so on) show through the global handler
    const mutation = useMutation({
        mutationFn: (v: ContractFormValues) => contractService.createContract(toPayload(v)),
        onSuccess: (response) => {
            if (!response.success) {
                toast.error(response.errors[0] ?? 'حدث خطأ')
                return
            }
            toast.success('تم إنشاء العقد بنجاح')
            refresh()
            router.push(`${ROUTES.CONTRACTS}/${response.data}`)
        }
    })

    const onInvalid = (errs: FieldErrors<ContractFormValues>) => {
        console.error('validation failed:', errs)
        toast.error('يوجد حقول غير صحيحة في النموذج')
    }

    // after every hook, so the hook order never changes
    if (user && !canAdmin) {
        return (
            <EmptyState
                icon={ShieldAlert}
                title="ليس لديك صلاحية"
                description="إنشاء العقود متاح للمدير والمالك فقط"
                action={{ label: 'رجوع', onClick: () => router.back() }}
            />
        )
    }

    const commissionAmount = commissionType === 'Percentage' && amount > 0 && commission >= 0
        ? amount * commission / 100 : null

    return (
        <form onSubmit={handleSubmit((v) => mutation.mutate(v), onInvalid)} className="space-y-6">
            <Section title="نوع العقد">
                <Segmented options={CONTRACT_TYPES} value={contractType} onChange={changeType} />
            </Section>

            <Section title="العقار والعميل">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <FormField label="العقار *" error={errors.propertyId?.message}>
                        <EntityPicker<PropertyListItem>
                            value={propertyId}
                            placeholder="ابحث بالاسم أو الكود أو الحي"
                            queryKey={`contract-properties-${contractType}`}
                            fetcher={fetchProperties(contractType)}
                            getId={(p) => p.id}
                            getLabel={(p) => p.title}
                            renderItem={(p) => (
                                <>
                                    <p className="text-sm text-gray-900">{p.title}</p>
                                    <p className="text-xs text-gray-400">
                                        {p.type} · {p.propertyCode} · {p.city}، {p.district}
                                    </p>
                                    <p className="text-xs text-gray-500">{formatMoney(p.price)}</p>
                                </>
                            )}
                            onSelect={setSelectedProperty}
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

                    <FormField label="الوكيل *" error={errors.agentId?.message}>
                        <Select
                            value={agentId || 'none'}
                            onValueChange={(v) =>
                                setValue('agentId', !v || v === 'none' ? '' : v,
                                         { shouldValidate: true })}
                        >
                            <SelectTrigger><SelectValue placeholder="اختر الوكيل" /></SelectTrigger>
                            <SelectContent>
                                <SelectItem value="none">اختر الوكيل</SelectItem>
                                {agentOptions.map((a) => (
                                    <SelectItem key={a.id} value={a.id}>{a.fullName}</SelectItem>
                                ))}
                            </SelectContent>
                        </Select>
                    </FormField>
                </div>
            </Section>

            <Section title="القيمة والمدة">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div>
                        <FormField
                            label={isRent ? 'إجمالي قيمة الإيجار للمدة (ر.س) *' : 'سعر البيع (ر.س) *'}
                            error={errors.amount?.message}
                        >
                            <Input type="number" min={0} step="0.01" dir="ltr"
                                   {...register('amount', { valueAsNumber: true })} />
                        </FormField>
                        {selectedProperty && (
                            <p className="text-xs text-gray-400 mt-1.5">
                                سعر العقار المعروض: {formatMoney(selectedProperty.price)} ({selectedProperty.purpose})
                            </p>
                        )}
                    </div>

                    {isRent && (
                        <FormField label="مبلغ التأمين (ر.س)" error={errors.securityDeposit?.message}>
                            <Input type="number" min={0} step="0.01" dir="ltr" placeholder="اختياري"
                                   {...register('securityDeposit', optionalNumber)} />
                        </FormField>
                    )}

                    <FormField label="تاريخ البداية *" error={errors.startDate?.message}>
                        <Input type="date" dir="ltr" {...register('startDate')} />
                    </FormField>

                    {isRent && (
                        <FormField label="تاريخ الانتهاء *" error={errors.endDate?.message}>
                            <Input type="date" dir="ltr" min={startDate} {...register('endDate')} />
                        </FormField>
                    )}

                    {isRent && (
                        <FormField label="دورة الدفع *" error={errors.paymentCycle?.message}>
                            <Select
                                value={paymentCycle || 'none'}
                                onValueChange={(v) =>
                                    setValue('paymentCycle', !v || v === 'none' ? undefined : v,
                                             { shouldValidate: true })}
                            >
                                <SelectTrigger><SelectValue placeholder="اختر الدورة" /></SelectTrigger>
                                <SelectContent>
                                    <SelectItem value="none">اختر الدورة</SelectItem>
                                    {PAYMENT_CYCLES.map((c) => (
                                        <SelectItem key={c.key} value={c.key}>{c.label}</SelectItem>
                                    ))}
                                </SelectContent>
                            </Select>
                        </FormField>
                    )}

                    <FormField label="طريقة الدفع المتفق عليها">
                        <Select
                            value={paymentMethod || 'none'}
                            onValueChange={(v) =>
                                setValue('paymentMethod', !v || v === 'none' ? undefined : v)}
                        >
                            <SelectTrigger><SelectValue placeholder="اختياري" /></SelectTrigger>
                            <SelectContent>
                                <SelectItem value="none">غير محددة</SelectItem>
                                {MANUAL_PAYMENT_METHODS.map((m) => (
                                    <SelectItem key={m.key} value={m.key}>{m.label}</SelectItem>
                                ))}
                            </SelectContent>
                        </Select>
                    </FormField>
                </div>
            </Section>

            {isRent && (
                <Section title="جدول الدفعات المتوقع">
                    {!previewKey ? (
                        <p className="text-sm text-gray-400">
                            أدخل المبلغ والتواريخ ودورة الدفع لعرض الجدول
                        </p>
                    ) : previewLoading && schedule.length === 0 ? (
                        <LoadingSpinner className="py-6" />
                    ) : (
                        <div className="space-y-3">
                            <div className="max-h-64 overflow-y-auto rounded-xl border border-gray-100 divide-y divide-gray-50">
                                {schedule.map((i) => (
                                    <div key={i.paymentNumber}
                                         className="flex items-center justify-between px-3 py-2 text-sm">
                                        <span className="w-8 text-gray-400">{i.paymentNumber}</span>
                                        <span className="flex-1 text-gray-700">
                                            {formatDate(parseApiDate(i.dueDate))}
                                        </span>
                                        <span className="font-medium text-gray-900">{formatMoney(i.amount)}</span>
                                    </div>
                                ))}
                            </div>
                            <p className="text-sm text-gray-600">
                                {schedule.length.toLocaleString('ar-SA')} دفعات · الإجمالي{' '}
                                <span className="font-semibold">{formatMoney(scheduleSum)}</span>
                            </p>
                            {pastCount > 0 && (
                                <p className="text-sm text-amber-700 bg-amber-50 border border-amber-100 rounded-xl p-3">
                                    {pastCount.toLocaleString('ar-SA')} من الدفعات تقع قبل اليوم، وستُسجَّل
                                    كدفعات متأخرة تلقائياً.
                                </p>
                            )}
                        </div>
                    )}
                </Section>
            )}

            <Section title="العمولة">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <FormField label="نوع العمولة *">
                        <Segmented<CommissionTypeKey>
                            options={COMMISSION_TYPES}
                            value={commissionType}
                            onChange={(k) => setValue('commissionType', k, { shouldValidate: true })}
                        />
                    </FormField>

                    <div>
                        <FormField
                            label={commissionType === 'Percentage' ? 'النسبة (%) *' : 'المبلغ (ر.س) *'}
                            error={errors.commission?.message}
                        >
                            <Input type="number" min={0} step="0.01" dir="ltr"
                                   {...register('commission', { valueAsNumber: true })} />
                        </FormField>
                        {commissionAmount !== null && (
                            <p className="text-xs text-gray-400 mt-1.5">
                                = {formatMoney(commissionAmount)}
                            </p>
                        )}
                    </div>
                </div>
            </Section>

            <Section title="ملاحظات">
                <Textarea rows={3} maxLength={2000} placeholder="ملاحظات إضافية…"
                          {...register('notes')} />
            </Section>

            <div className="flex items-center gap-3 pt-2">
                <Button type="submit" disabled={mutation.isPending}
                        className="bg-primary-700 hover:bg-primary-800 min-w-[120px]">
                    {mutation.isPending ? (
                        <><Loader2 className="w-4 h-4 ms-2 animate-spin" />جاري الإنشاء...</>
                    ) : (
                        <><Save className="w-4 h-4 ms-2" />إنشاء العقد</>
                    )}
                </Button>
                <Button type="button" variant="outline" onClick={() => router.back()}>
                    إلغاء
                </Button>
            </div>
        </form>
    )
}