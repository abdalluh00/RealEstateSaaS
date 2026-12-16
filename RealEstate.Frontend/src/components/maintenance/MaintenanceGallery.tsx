'use client'

import { useState } from 'react'
import { useMutation } from '@tanstack/react-query'
import { ImagePlus, Loader2, Trash2 } from 'lucide-react'
import { toast } from 'sonner'
import { ConfirmDialog } from '@/components/common/ConfirmDialog'
import { maintenanceService } from '@/services/maintenance.service'
import { useMaintenanceRefresh } from '@/hooks/useMaintenanceRefresh'
import { MEDIA_RULES } from '@/constants/maintenance'
import { fileUrl } from '@/lib/files'
import { MaintenanceMediaItem, MediaStageKey } from '@/types/maintenance.types'
import { cn } from '@/lib/utils'

interface Props {
    requestId: string
    media:     MaintenanceMediaItem[]
    canUpload: boolean
    canDelete: boolean
}

const STAGES: { key: MediaStageKey; label: string }[] = [
    { key: 'Before', label: 'قبل الإصلاح' },
    { key: 'After',  label: 'بعد الإصلاح' }
]

export function MaintenanceGallery({ requestId, media, canUpload, canDelete }: Props) {
    const refresh = useMaintenanceRefresh()
    const [deleteTarget, setDeleteTarget] = useState<MaintenanceMediaItem | null>(null)

    // one request per file; the global handler reports a failure, and onSettled
    // refreshes so files that did upload still appear
    const upload = useMutation({
        mutationFn: async ({ stage, files }: { stage: MediaStageKey; files: File[] }) => {
            for (const file of files)
                await maintenanceService.uploadMedia(requestId, file, stage)
            return files.length
        },
        onSuccess: (count) =>
            toast.success(count === 1 ? 'تم رفع الملف' : `تم رفع ${count} ملفات`),
        onSettled: () => refresh(requestId)
    })

    const remove = useMutation({
        mutationFn: (m: MaintenanceMediaItem) => maintenanceService.deleteMedia(m.id),
        onSuccess: () => {
            toast.success('تم حذف الملف')
            refresh(requestId)
            setDeleteTarget(null)
        },
        onError: () => setDeleteTarget(null)
    })

    const pick = (stage: MediaStageKey, list: FileList | null) => {
        if (!list || list.length === 0) return

        const accepted: File[] = []
        let rejected = 0
        Array.from(list).forEach((f) => {
            const ext = `.${(f.name.split('.').pop() ?? '').toLowerCase()}`
            if (MEDIA_RULES.extensions.includes(ext) && f.size <= MEDIA_RULES.maxBytes)
                accepted.push(f)
            else rejected++
        })

        if (rejected > 0)
            toast.error(`تعذر رفع ${rejected} ملف: النوع غير مسموح أو الحجم يتجاوز 20MB`)
        if (accepted.length > 0) upload.mutate({ stage, files: accepted })
    }

    return (
        <div className="bg-white rounded-2xl shadow-sm border border-gray-100 p-5 space-y-5">
            <h2 className="font-semibold text-gray-900">الصور والفيديو</h2>

            {STAGES.map(({ key, label }) => {
                const items = media.filter((m) => m.stage === key)
                return (
                    <div key={key} className="space-y-3">
                        <div className="flex items-center justify-between">
                            <p className="text-sm font-medium text-gray-700">
                                {label}
                                <span className="text-gray-400 font-normal ms-2">
                                    {items.length.toLocaleString('ar-SA')}
                                </span>
                            </p>

                            {canUpload && (
                                <label className={cn(
                                    'inline-flex items-center gap-1.5 px-3 h-8 rounded-lg border border-gray-200 text-sm text-gray-600 cursor-pointer hover:bg-gray-50',
                                    upload.isPending && 'opacity-50 pointer-events-none'
                                )}>
                                    {upload.isPending && upload.variables?.stage === key
                                        ? <Loader2 className="w-4 h-4 animate-spin" />
                                        : <ImagePlus className="w-4 h-4" />}
                                    إضافة
                                    <input
                                        type="file"
                                        multiple
                                        hidden
                                        accept={MEDIA_RULES.accept}
                                        onChange={(e) => {
                                            pick(key, e.target.files)
                                            e.target.value = ''   // lets the same file be picked again
                                        }}
                                    />
                                </label>
                            )}
                        </div>

                        {items.length === 0 ? (
                            <p className="text-xs text-gray-400">لا توجد ملفات</p>
                        ) : (
                            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-3">
                                {items.map((m) => (
                                    <div key={m.id}
                                         className="relative aspect-square rounded-xl overflow-hidden bg-gray-100 border border-gray-100">
                                        {m.mediaType === 'Video' ? (
                                            <video src={fileUrl(m.fileUrl)} controls preload="metadata"
                                                   className="w-full h-full object-cover" />
                                        ) : (
                                            <a href={fileUrl(m.fileUrl)} target="_blank" rel="noreferrer">
                                                {/* eslint-disable-next-line @next/next/no-img-element */}
                                                <img src={fileUrl(m.fileUrl)}
                                                     alt={m.fileName ?? 'صورة'}
                                                     loading="lazy"
                                                     className="w-full h-full object-cover" />
                                            </a>
                                        )}
                                        {canDelete && (
                                            <button
                                                type="button"
                                                onClick={() => setDeleteTarget(m)}
                                                aria-label="حذف الملف"
                                                className="absolute top-2 inset-e-2 w-7 h-7 rounded-full bg-white/90 text-red-600 flex items-center justify-center shadow hover:bg-white"
                                            >
                                                <Trash2 className="w-4 h-4" />
                                            </button>
                                        )}
                                    </div>
                                ))}
                            </div>
                        )}
                    </div>
                )
            })}

            <ConfirmDialog
                open={!!deleteTarget}
                onClose={() => setDeleteTarget(null)}
                onConfirm={() => deleteTarget && remove.mutate(deleteTarget)}
                loading={remove.isPending}
                title="حذف الملف"
                description="سيُحذف الملف نهائياً من الخادم. لا يمكن التراجع عن هذا الإجراء."
            />
        </div>
    )
}