// src/components/auth/SetPasswordForm.tsx
'use client'

import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
import { useMutation } from '@tanstack/react-query'
import { Loader2 } from 'lucide-react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { FormField } from '@/components/common/FormParts'
import type { ApiResponse } from '@/types/api.types'

const schema = z.object({
    password: z.string()
        .min(8, 'كلمة المرور يجب ألا تقل عن 8 أحرف')
        .regex(/[A-Z]/, 'يجب أن تحتوي على حرف كبير')
        .regex(/[a-z]/, 'يجب أن تحتوي على حرف صغير')
        .regex(/\d/, 'يجب أن تحتوي على رقم'),
    confirmPassword: z.string()
}).refine((v) => v.password === v.confirmPassword, {
    message: 'كلمتا المرور غير متطابقتين', path: ['confirmPassword']
})

type Values = z.infer<typeof schema>

interface Props {
    submitLabel: string
    onSubmit:    (password: string, confirm: string) => Promise<ApiResponse<unknown>>
    onSuccess:   () => void
}

export function SetPasswordForm({ submitLabel, onSubmit, onSuccess }: Props) {
    const { register, handleSubmit, formState: { errors } } = useForm<Values>({
        resolver: zodResolver(schema)
    })

    const mutation = useMutation({
        mutationFn: (v: Values) => onSubmit(v.password, v.confirmPassword),
        onSuccess: (res) => {
            if (!res.success) { toast.error(res.errors[0] ?? 'حدث خطأ'); return }
            onSuccess()
        }
    })

    return (
        <form onSubmit={handleSubmit((v) => mutation.mutate(v))} className="space-y-4">
            <FormField label="كلمة المرور *" error={errors.password?.message}>
                <Input type="password" dir="ltr" className="text-left" autoComplete="new-password"
                       {...register('password')} />
            </FormField>
            <FormField label="تأكيد كلمة المرور *" error={errors.confirmPassword?.message}>
                <Input type="password" dir="ltr" className="text-left" autoComplete="new-password"
                       {...register('confirmPassword')} />
            </FormField>
            <Button type="submit" disabled={mutation.isPending}
                    className="w-full bg-primary-700 hover:bg-primary-800">
                {mutation.isPending && <Loader2 className="w-4 h-4 ms-2 animate-spin" />}
                {submitLabel}
            </Button>
        </form>
    )
}