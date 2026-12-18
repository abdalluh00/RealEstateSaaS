// src/app/(auth)/reset-password/ResetPasswordClient.tsx
'use client'

import { useState } from 'react'
import Link from 'next/link'
import { useRouter, useSearchParams } from 'next/navigation'
import { useMutation } from '@tanstack/react-query'
import { Loader2 } from 'lucide-react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { SetPasswordForm } from '@/components/auth/SetPasswordForm'
import { authService } from '@/services/auth.service'
import { ROUTES } from '@/constants/routes'

function RequestForm() {
    const [email, setEmail] = useState('')
    const [sent, setSent]   = useState(false)

    const mutation = useMutation({
        mutationFn: () => authService.requestPasswordReset(email.trim()),
        onSuccess: () => setSent(true)
    })

    // the same answer whether or not the account exists
    if (sent) {
        return (
            <p className="text-sm text-gray-600">
                إذا كان هذا البريد مسجلاً لدينا، فسيصلك رابط استعادة كلمة المرور عبر واتساب.
            </p>
        )
    }

    return (
        <form onSubmit={(e) => { e.preventDefault(); if (email.trim()) mutation.mutate() }} className="space-y-4">
            <div className="space-y-1.5">
                <Label>البريد الإلكتروني</Label>
                <Input type="email" dir="ltr" className="text-left" value={email}
                       onChange={(e) => setEmail(e.target.value)} />
            </div>
            <Button type="submit" disabled={mutation.isPending || !email.trim()}
                    className="w-full bg-primary-700 hover:bg-primary-800">
                {mutation.isPending && <Loader2 className="w-4 h-4 ms-2 animate-spin" />}
                إرسال رابط الاستعادة
            </Button>
        </form>
    )
}

export default function ResetPasswordClient() {
    const router = useRouter()
    const token  = useSearchParams().get('token')

    return (
        <div className="min-h-screen flex items-center justify-center bg-gray-50 p-4">
            <div className="w-full max-w-md bg-white rounded-2xl shadow-sm border border-gray-100 p-6 space-y-5">
                <div>
                    <h1 className="text-xl font-bold text-gray-900">استعادة كلمة المرور</h1>
                    <p className="text-sm text-gray-500 mt-1">
                        {token ? 'اختر كلمة مرور جديدة' : 'أدخل بريدك الإلكتروني وسنرسل لك رابطاً'}
                    </p>
                </div>

                {token ? (
                    <SetPasswordForm
                        submitLabel="تغيير كلمة المرور"
                        onSubmit={(newPassword, confirmPassword) =>
                            authService.resetPassword({ token, newPassword, confirmPassword })}
                        onSuccess={() => {
                            toast.success('تم تغيير كلمة المرور، سجّل الدخول بكلمة المرور الجديدة')
                            router.push(ROUTES.LOGIN)
                        }}
                    />
                ) : <RequestForm />}

                <Link href={ROUTES.LOGIN} className="block text-center text-sm text-primary-700 hover:underline">
                    العودة لتسجيل الدخول
                </Link>
            </div>
        </div>
    )
}