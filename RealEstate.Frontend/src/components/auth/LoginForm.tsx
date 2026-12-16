'use client'

import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
import { useRouter, useSearchParams } from 'next/navigation'
import { useState } from 'react'
import { toast } from 'sonner'
import { Eye, EyeOff, LogIn, Loader2 } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { authService } from '@/services/auth.service'
import { useAuthStore } from '@/stores/auth.store'
import { ROUTES } from '@/constants/routes'

// ── Validation Schema ──────────────────────────────
const loginSchema = z.object({
    email: z
        .string()
        .min(1, 'البريد الإلكتروني مطلوب')
        .email('البريد الإلكتروني غير صحيح'),
    password: z
        .string()
        .min(1, 'كلمة المرور مطلوبة')
        .min(8, 'كلمة المرور يجب أن تكون 8 أحرف على الأقل')
})

type LoginSchema = z.infer<typeof loginSchema>

export function LoginForm() {
    const router       = useRouter()
    const searchParams = useSearchParams()
    const setUser      = useAuthStore((s) => s.setUser)
    const [showPassword, setShowPassword] = useState(false)

    const {
        register,
        handleSubmit,
        formState: { errors, isSubmitting }
    } = useForm<LoginSchema>({
        resolver: zodResolver(loginSchema)
    })

    const onSubmit = async (data: LoginSchema) => {
        try {
            const response = await authService.login(data)

            if (!response.success) {
                toast.error(response.errors[0] ?? 'حدث خطأ')
                return
            }

            // Store user info in Zustand
            setUser(response.data!)

            toast.success('مرحباً بك ' + response.data!.fullName)

            // Redirect to original destination or dashboard
            const from = searchParams.get('from') ?? ROUTES.DASHBOARD
            router.push(from)
            router.refresh()
        }
        catch (error: unknown) {
            const message = (error as {
                response?: { data?: { errors?: string[] } }
            })?.response?.data?.errors?.[0]
                ?? 'حدث خطأ غير متوقع'

            toast.error(message)
        }
    }

    return (
        <form
            onSubmit={handleSubmit(onSubmit)}
            className="space-y-5"
            noValidate
        >
            {/* ── Email ─────────────────────────── */}
            <div className="space-y-1.5">
                <Label htmlFor="email" className="text-sm font-medium">
                    البريد الإلكتروني
                </Label>
                <Input
                    id="email"
                    type="email"
                    placeholder="example@company.com"
                    autoComplete="email"
                    dir="ltr"
                    className={`text-left ${errors.email
                        ? 'border-red-500 focus-visible:ring-red-500'
                        : ''}`}
                    {...register('email')}
                />
                {errors.email && (
                    <p className="text-xs text-red-500">
                        {errors.email.message}
                    </p>
                )}
            </div>

            {/* ── Password ──────────────────────── */}
            <div className="space-y-1.5">
                <div className="flex items-center justify-between">
                    <Label htmlFor="password" className="text-sm font-medium">
                        كلمة المرور
                    </Label>
                    <a
                        href={ROUTES.RESET_PASSWORD}
                        className="text-xs text-primary hover:underline"
                    >
                        نسيت كلمة المرور؟
                    </a>
                </div>
                <div className="relative">
                    <Input
                        id="password"
                        type={showPassword ? 'text' : 'password'}
                        placeholder="••••••••"
                        autoComplete="current-password"
                        dir="ltr"
                        className={`text-left pe-10 ${errors.password
                            ? 'border-red-500 focus-visible:ring-red-500'
                            : ''}`}
                        {...register('password')}
                    />
                    <button
                        type="button"
                        onClick={() => setShowPassword(!showPassword)}
                        className="absolute inset-y-0 inset-e-3 flex items-center text-gray-400 hover:text-gray-600"
                    >
                        {showPassword
                            ? <EyeOff className="w-4 h-4" />
                            : <Eye    className="w-4 h-4" />}
                    </button>
                </div>
                {errors.password && (
                    <p className="text-xs text-red-500">
                        {errors.password.message}
                    </p>
                )}
            </div>

            {/* ── Submit ────────────────────────── */}
            <Button
                type="submit"
                disabled={isSubmitting}
                className="w-full bg-primary hover:bg-primary-800 text-white h-11"
            >
                {isSubmitting ? (
                    <>
                        <Loader2 className="w-4 h-4 ms-2 animate-spin" />
                        جاري تسجيل الدخول...
                    </>
                ) : (
                    <>
                        <LogIn className="w-4 h-4 ms-2" />
                        تسجيل الدخول
                    </>
                )}
            </Button>
        </form>
    )
}