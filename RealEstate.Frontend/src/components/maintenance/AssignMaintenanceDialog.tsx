'use client'

import { useState } from 'react'
import { useMutation } from '@tanstack/react-query'
import { Loader2 } from 'lucide-react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Modal } from '@/components/common/Modal'
import { LoadingSpinner } from '@/components/common/LoadingSpinner'
import { maintenanceService } from '@/services/maintenance.service'
import { useStaff } from '@/hooks/useStaff'
import { useMaintenanceRefresh } from '@/hooks/useMaintenanceRefresh'
import { UserRoleLabels } from '@/constants/enums'
import { cn } from '@/lib/utils'

interface Props {
    requestId:         string
    currentAssigneeId: string | null
    onClose:           () => void
}

export function AssignMaintenanceDialog({ requestId, currentAssigneeId, onClose }: Props) {
    const refresh = useMaintenanceRefresh()
    const { staff, isLoading } = useStaff(true)
    const [picked, setPicked] = useState<string | null>(currentAssigneeId)

    const mutation = useMutation({
        mutationFn: () => maintenanceService.assign(requestId, picked!),
        onSuccess: () => {
            toast.success('تم إسناد الطلب')
            refresh(requestId)
            onClose()
        }
    })

    return (
        <Modal open onClose={onClose}
               title={currentAssigneeId ? 'إعادة إسناد الطلب' : 'إسناد الطلب'}>
            <p className="text-sm text-gray-500 mb-4">
                عند الإسناد تتحول حالة الطلب إلى «قيد التنفيذ».
            </p>

            {isLoading ? (
                <LoadingSpinner className="py-6" />
            ) : staff.length === 0 ? (
                <p className="text-sm text-gray-400 py-4 text-center">لا يوجد موظفون متاحون للإسناد</p>
            ) : (
                // a plain list: dropdowns render underneath a modal's overlay
                <div className="max-h-64 overflow-y-auto space-y-2">
                    {staff.map((s) => (
                        <button
                            key={s.id}
                            type="button"
                            onClick={() => setPicked(s.id)}
                            className={cn(
                                'w-full flex items-center justify-between px-3 py-2.5 rounded-xl border text-sm transition-colors',
                                picked === s.id
                                    ? 'bg-primary-700 text-white border-primary-700'
                                    : 'bg-white text-gray-700 border-gray-200 hover:bg-gray-50'
                            )}
                        >
                            <span>{s.fullName}</span>
                            <span className={cn('text-xs',
                                picked === s.id ? 'text-white/80' : 'text-gray-400')}>
                                {UserRoleLabels[s.roleKey] ?? s.roleKey}
                            </span>
                        </button>
                    ))}
                </div>
            )}

            <div className="flex items-center gap-2 mt-5">
                <Button
                    onClick={() => mutation.mutate()}
                    disabled={!picked || picked === currentAssigneeId || mutation.isPending}
                    className="bg-primary-700 hover:bg-primary-800"
                >
                    {mutation.isPending && <Loader2 className="w-4 h-4 ms-2 animate-spin" />}
                    {currentAssigneeId ? 'إعادة الإسناد' : 'إسناد'}
                </Button>
                <Button variant="outline" onClick={onClose} disabled={mutation.isPending}>
                    رجوع
                </Button>
            </div>
        </Modal>
    )
}