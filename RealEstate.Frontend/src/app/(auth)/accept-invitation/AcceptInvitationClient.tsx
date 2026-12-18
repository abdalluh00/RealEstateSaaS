// src/app/(auth)/accept-invitation/AcceptInvitationClient.tsx
'use client'

import Link from 'next/link'
import { useRouter, useSearchParams } from 'next/navigation'
import { toast } from 'sonner'
import { SetPasswordForm } from '@/components/auth/SetPasswordForm'
import { authService } from '@/services/auth.service'
import { ROUTES } from '@/constants/routes'

export default function AcceptInvitationClient() {
    const router = useRouter()
    const token  = useSearchParams().get('token')

    return (
        <div className="min-h-screen flex items-center justify-center bg-gray-50 p-4">
            <div className="w-full max-w-md bg-white rounded-2xl shadow-sm border border-gray-100 p-6 space-y-5">
                <div>
                    <h1 className="text-xl font-bold text-gray-900">تفعيل الحساب</h1>
                    <p className="text-sm text-gray-500 mt-1">اختر كلمة مرور لإكمال تفعيل حسابك</p>
                </div>

                {token ? (
                    <SetPasswordForm
                        submitLabel="تفعيل الحساب"
                        onSubmit={(password, confirmPassword) =>
                            authService.acceptInvitation({ token, password, confirmPassword })}
                        onSuccess={() => {
                            toast.success('تم تفعيل حسابك، سجّل الدخول للمتابعة')
                            router.push(ROUTES.LOGIN)
                        }}
                    />
                ) : (
                    <p className="text-sm text-red-600">رابط الدعوة غير صالح. اطلب من المدير دعوة جديدة.</p>
                )}

                <Link href={ROUTES.LOGIN} className="block text-center text-sm text-primary-700 hover:underline">
                    العودة لتسجيل الدخول
                </Link>
            </div>
        </div>
    )
}