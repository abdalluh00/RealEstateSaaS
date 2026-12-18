import { LoginForm } from '@/components/auth/LoginForm'
import type { Metadata } from 'next'
import { Suspense } from 'react'
import Link from 'next/link'
import { ROUTES } from '@/constants/routes'
export const metadata: Metadata = {
    title: 'تسجيل الدخول — عقاري'
}

export default function LoginPage() {
    return (
        <div className="min-h-screen bg-linear-to-br from-primary-900 via-primary-700 to-primary-500 flex items-center justify-center p-4">

            {/* ── Background pattern ────────────── */}
            <div className="absolute inset-0 opacity-10">
                <div className="absolute inset-0"
                    style={{
                        backgroundImage: `url("data:image/svg+xml,%3Csvg width='60' height='60' viewBox='0 0 60 60' xmlns='http://www.w3.org/2000/svg'%3E%3Cg fill='none' fill-rule='evenodd'%3E%3Cg fill='%23ffffff' fill-opacity='0.4'%3E%3Cpath d='M36 34v-4h-2v4h-4v2h4v4h2v-4h4v-2h-4zm0-30V0h-2v4h-4v2h4v4h2V6h4V4h-4zM6 34v-4H4v4H0v2h4v4h2v-4h4v-2H6zM6 4V0H4v4H0v2h4v4h2V6h4V4H6z'/%3E%3C/g%3E%3C/g%3E%3C/svg%3E")`,
                    }}
                />
            </div>

            {/* ── Login Card ────────────────────── */}
            <div className="relative w-full max-w-md">

                {/* Logo */}
                <div className="text-center mb-8">
                    <div className="inline-flex items-center justify-center w-16 h-16 bg-white/10 rounded-2xl mb-4 backdrop-blur-sm">
                        <span className="text-3xl">🏢</span>
                    </div>
                    <h1 className="text-3xl font-bold text-white">
                        عقاري
                    </h1>
                    <p className="text-white/70 mt-1 text-sm">
                        نظام إدارة العقارات
                    </p>
                </div>

                {/* Form Card */}
                <div className="bg-white rounded-2xl shadow-2xl p-8">
                    <h2 className="text-xl font-semibold text-gray-800 mb-6">
                        تسجيل الدخول
                    </h2>
                    <Suspense fallback={
                        <div className="space-y-4 animate-pulse">
                            <div className="h-10 bg-gray-200 rounded-md w-full" />
                            <div className="h-10 bg-gray-200 rounded-md w-full" />
                            <div className="h-10 bg-primary/20 rounded-md w-full mt-6" />
                        </div>
                    }>
                        <LoginForm />
                    </Suspense>
                  <div className="mt-4 text-left">
    <Link
        href={ROUTES.RESET_PASSWORD}
        className="text-sm text-primary-700 hover:text-primary-900 hover:underline transition-colors"
    >
        نسيت كلمة المرور؟
    </Link>
</div>
                </div>

                {/* Footer */}
                <p className="text-center text-white/50 text-xs mt-6">
                    © 2024 عقاري — جميع الحقوق محفوظة
                </p>
            </div>
        </div>
    )
}