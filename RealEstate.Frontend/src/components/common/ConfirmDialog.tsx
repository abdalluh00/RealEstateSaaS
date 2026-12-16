'use client'

import {
    AlertDialog,
    AlertDialogAction,
    AlertDialogCancel,
    AlertDialogContent,
    AlertDialogDescription,
    AlertDialogFooter,
    AlertDialogHeader,
    AlertDialogTitle,
} from '@/components/ui/alert-dialog'
import { Loader2 } from 'lucide-react'

interface ConfirmDialogProps {
    open:        boolean
    onClose:     () => void
    onConfirm:   () => void
    title:       string
    description: string
    loading?:    boolean
    variant?:    'default' | 'destructive'
}

export function ConfirmDialog({
    open,
    onClose,
    onConfirm,
    title,
    description,
    loading = false,
    variant = 'destructive'
}: ConfirmDialogProps) {
    return (
        <AlertDialog open={open} onOpenChange={onClose}>
            <AlertDialogContent className="max-w-md" dir="rtl">
                <AlertDialogHeader>
                    <AlertDialogTitle className="text-right">
                        {title}
                    </AlertDialogTitle>
                    <AlertDialogDescription className="text-right">
                        {description}
                    </AlertDialogDescription>
                </AlertDialogHeader>
                <AlertDialogFooter className="flex-row-reverse gap-2">
                    <AlertDialogCancel disabled={loading}>
                        إلغاء
                    </AlertDialogCancel>
                    <AlertDialogAction
                        onClick={onConfirm}
                        disabled={loading}
                        className={
                            variant === 'destructive'
                                ? 'bg-red-600 hover:bg-red-700'
                                : ''
                        }
                    >
                        {loading && (
                            <Loader2 className="w-4 h-4 ms-2 animate-spin" />
                        )}
                        تأكيد
                    </AlertDialogAction>
                </AlertDialogFooter>
            </AlertDialogContent>
        </AlertDialog>
    )
}