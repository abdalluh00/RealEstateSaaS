'use client'

import { useState } from 'react'
import { useMutation } from '@tanstack/react-query'
import { Loader2 } from 'lucide-react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Modal } from '@/components/common/Modal'
import { Segmented } from '@/components/common/Segmented'
import { userService } from '@/services/user.service'
import { manageableRoles } from '@/constants/users'
import { UserRoleLabels } from '@/constants/enums'
import { UserRole } from '@/types/auth.types'
import { UserListItem } from '@/types/user.types'

interface Props {
    user:      UserListItem
    actorRole: string | undefined
    onClose:   () => void
    onDone:    () => void
}

export function EditUserDialog({ user, actorRole, onClose, onDone }: Props) {
    const roles = manageableRoles(actorRole).map((k) => ({ key: k, label: UserRoleLabels[k] ?? k }))

    const [name, setName]   = useState(user.fullName)
    const [phone, setPhone] = useState(user.phone)
    const [role, setRole]   = useState<UserRole>(user.roleKey)
    const [error, setError] = useState('')

    const mutation = useMutation({
        mutationFn: () => userService.updateUser(user.id, { fullName: name.trim(), phone: phone.trim(), role }),
        onSuccess: () => {
            toast.success('تم تحديث المستخدم')
            onDone()
            onClose()
        }
    })

    const submit = () => {
        if (!name.trim()) { setError('الاسم مطلوب'); return }
        if (!/^05\d{8}$/.test(phone.trim())) { setError('رقم الجوال غير صحيح — مثال: 0501234567'); return }
        setError('')
        mutation.mutate()
    }

    return (
        <Modal open onClose={onClose} title="تعديل مستخدم">
            <p dir="ltr" className="text-xs text-gray-400 mb-4 text-end">{user.email}</p>

            <div className="space-y-4">
                <div className="space-y-1.5">
                    <Label>الاسم الكامل *</Label>
                    <Input maxLength={200} value={name}
                           onChange={(e) => { setName(e.target.value); setError('') }} />
                </div>
                <div className="space-y-1.5">
                    <Label>رقم الجوال *</Label>
                    <Input dir="ltr" className="text-left" value={phone}
                           onChange={(e) => { setPhone(e.target.value); setError('') }} />
                </div>
                <div className="space-y-1.5">
                    <Label>الدور *</Label>
                    <Segmented options={roles} value={role} onChange={setRole} />
                    {role !== user.roleKey && (
                        <p className="text-xs text-gray-400">
                            يسري الدور الجديد خلال 15 دقيقة كحد أقصى. عملاء المستخدم لا يُعاد تعيينهم تلقائياً.
                        </p>
                    )}
                </div>
                {error && <p className="text-xs text-red-500">{error}</p>}
            </div>

            <div className="flex items-center gap-2 mt-5">
                <Button onClick={submit} disabled={mutation.isPending}
                        className="bg-primary-700 hover:bg-primary-800">
                    {mutation.isPending && <Loader2 className="w-4 h-4 ms-2 animate-spin" />}
                    حفظ
                </Button>
                <Button variant="outline" onClick={onClose} disabled={mutation.isPending}>رجوع</Button>
            </div>
        </Modal>
    )
}