'use client'

import { useRef } from 'react'
import { CheckCircle2, Copy, TriangleAlert } from 'lucide-react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Modal } from '@/components/common/Modal'
import { formatDate, parseApiDate } from '@/lib/dates'
import { InviteResult } from '@/types/user.types'

interface Props {
    result:  InviteResult
    name:    string
    onClose: () => void
}

export function InviteResultDialog({ result, name, onClose }: Props) {
    const input = useRef<HTMLInputElement>(null)
    const expires = formatDate(parseApiDate(result.expiresAt))

    const copy = async () => {
        try {
            await navigator.clipboard.writeText(result.invitationLink ?? '')
            toast.success('تم نسخ الرابط')
        } catch {
            input.current?.select()
            toast.info('حدّد الرابط وانسخه يدوياً')
        }
    }

    return (
        <Modal open onClose={onClose} title="دعوة جديدة">
            {result.deliveredByWhatsApp ? (
                <div className="flex items-start gap-3 text-sm text-gray-700">
                    <CheckCircle2 className="w-5 h-5 text-green-600 shrink-0" />
                    <p>
                        أُرسلت الدعوة إلى {name} عبر واتساب. الرابط صالح حتى {expires}.
                        يمكنك إعادة الإرسال من قائمة المستخدمين إن لم تصل.
                    </p>
                </div>
            ) : (
                <div className="space-y-4">
                    <div className="flex items-start gap-3 text-sm text-amber-800 bg-amber-50 border border-amber-100 rounded-xl p-3">
                        <TriangleAlert className="w-5 h-5 shrink-0" />
                        <p>
                            واتساب غير مفعّل، لذا شارك هذا الرابط مع {name} بنفسك. الرابط يتيح تعيين كلمة
                            المرور للحساب، فلا ترسله لغيره. لن يظهر مرة أخرى، وإعادة الإرسال تنشئ رابطاً
                            جديداً وتلغي القديم.
                        </p>
                    </div>

                    <div className="flex gap-2">
                        <Input ref={input} readOnly dir="ltr" className="text-left text-xs"
                               value={result.invitationLink ?? ''} onFocus={(e) => e.target.select()} />
                        <Button type="button" variant="outline" onClick={copy}>
                            <Copy className="w-4 h-4 ms-2" />نسخ
                        </Button>
                    </div>
                    <p className="text-xs text-gray-400">صالح حتى {expires}</p>
                </div>
            )}

            <div className="mt-5">
                <Button onClick={onClose} className="bg-primary-700 hover:bg-primary-800">تم</Button>
            </div>
        </Modal>
    )
}