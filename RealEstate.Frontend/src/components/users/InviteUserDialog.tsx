'use client'

import { useState } from 'react'
import { useMutation } from '@tanstack/react-query'
import { Loader2 } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Modal } from '@/components/common/Modal'
import { Segmented } from '@/components/common/Segmented'
import { userService } from '@/services/user.service'
import { manageableRoles } from '@/constants/users'
import { UserRoleLabels } from '@/constants/enums'
import { UserRole } from '@/types/auth.types'
import { InviteResult } from '@/types/user.types'

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/

interface Props {
    actorRole: string | undefined
    onClose:   () => void
    onDone:    (result: InviteResult, name: string) => void
}

export function InviteUserDialog({ actorRole, onClose, onDone }: Props) {
    const roles = manageableRoles(actorRole).map((k) => ({ key: k, label: UserRoleLabels[k] ?? k }))

    const [name, setName]   = useState('')
    const [email, setEmail] = useState('')
    const [phone, setPhone] = useState('')
    const [role, setRole]   = useState<UserRole | undefined>(roles.at(-2)?.key)   // Agent by default
    const [error, setError] = useState('')

    // server errors (email already registered, and so on) show through the global handler
    const mutation = useMutation({
        mutationFn: () => userService.invite({
            fullName: name.trim(), email: email.trim(), phone: phone.trim(), role: role!
        }),
        onSuccess: (res) => {
            if (!res.success || !res.data) return
            onDone(res.data, name.trim())
            onClose()
        }
    })

    const submit = () => {
        if (!name.trim())           { setError('الاسم مطلوب'); return }
        if (!EMAIL_RE.test(email.trim())) { setError('البريد الإلكتروني غير صحيح'); return }
        if (!/^05\d{8}$/.test(phone.trim())) { setError('رقم الجوال غير صحيح — مثال: 0501234567'); return }
        if (!role)                  { setError('اختر الدور'); return }
        setError('')
        mutation.mutate()
    }

    const clear = <T,>(set: (v: T) => void) => (v: T) => { set(v); setError('') }

    return (
        <Modal open onClose={onClose} title="دعوة مستخدم">
            <div className="space-y-4">
                <div className="space-y-1.5">
                    <Label>الاسم الكامل *</Label>
                    <Input maxLength={200} value={name} onChange={(e) => clear(setName)(e.target.value)} />
                </div>
                <div className="space-y-1.5">
                    <Label>البريد الإلكتروني *</Label>
                    <Input type="email" dir="ltr" className="text-left" maxLength={200} value={email}
                           onChange={(e) => clear(setEmail)(e.target.value)} />
                </div>
                <div className="space-y-1.5">
                    <Label>رقم الجوال *</Label>
                    <Input dir="ltr" className="text-left" placeholder="05xxxxxxxx" value={phone}
                           onChange={(e) => clear(setPhone)(e.target.value)} />
                </div>
                <div className="space-y-1.5">
                    <Label>الدور *</Label>
                    <Segmented options={roles} value={role} onChange={(k) => clear(setRole)(k)} />
                </div>
                {error && <p className="text-xs text-red-500">{error}</p>}
            </div>

            <div className="flex items-center gap-2 mt-5">
                <Button onClick={submit} disabled={mutation.isPending}
                        className="bg-primary-700 hover:bg-primary-800">
                    {mutation.isPending && <Loader2 className="w-4 h-4 ms-2 animate-spin" />}
                    إرسال الدعوة
                </Button>
                <Button variant="outline" onClick={onClose} disabled={mutation.isPending}>رجوع</Button>
            </div>
        </Modal>
    )
}