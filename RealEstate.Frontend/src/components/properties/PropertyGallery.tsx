'use client'

import { useState } from 'react'
import { useMutation, useQueryClient } from '@tanstack/react-query'
import { ImagePlus, Loader2, Star, Trash2 } from 'lucide-react'
import { toast } from 'sonner'
import { ConfirmDialog } from '@/components/common/ConfirmDialog'
import { propertyService } from '@/services/property.service'
import { PROPERTY_MEDIA_RULES } from '@/constants/property-files'
import { fileUrl } from '@/lib/files'
import { PropertyMedia } from '@/types/property.types'
import { cn } from '@/lib/utils'

interface Props {
    propertyId:    string
    media:         PropertyMedia[]
    canManage:     boolean
    invalidateKey: readonly unknown[]
}

export function PropertyGallery({ propertyId, media, canManage, invalidateKey }: Props) {
    const qc = useQueryClient()
    const [deleteTarget, setDeleteTarget] = useState<PropertyMedia | null>(null)
    const refresh = () => qc.invalidateQueries({ queryKey: invalidateKey })

    const items = [...media].sort(
        (a, b) => Number(b.isCover) - Number(a.isCover) || a.sortOrder - b.sortOrder)
    const nextOrder = Math.max(-1, ...media.map((m) => m.sortOrder)) + 1

    // one request per file; the global handler reports a failure, and onSettled refreshes
    // so files that did upload still appear
    const upload = useMutation({
        mutationFn: async (files: File[]) => {
            for (let i = 0; i < files.length; i++)
                await propertyService.uploadMedia(propertyId, files[i], nextOrder + i)
            return files.length
        },
        onSuccess: (count) =>
            toast.success(count === 1 ? 'تم رفع الملف' : `تم رفع ${count} ملفات`),
        onSettled: () => refresh()
    })

    const cover = useMutation({
        mutationFn: (m: PropertyMedia) => propertyService.setCover(propertyId, m.id),
        onSuccess: () => { toast.success('تم تعيين صورة الغلاف'); refresh() }
    })

    const remove = useMutation({
        mutationFn: (m: PropertyMedia) => propertyService.deleteMedia(propertyId, m.id),
        onSuccess: () => { toast.success('تم حذف الملف'); refresh(); setDeleteTarget(null) },
        onError: () => setDeleteTarget(null)
    })

    const pick = (list: FileList | null) => {
        if (!list || list.length === 0) return
        const accepted: File[] = []
        let rejected = 0
        Array.from(list).forEach((f) => {
            const ext = `.${(f.name.split('.').pop() ?? '').toLowerCase()}`
            if (PROPERTY_MEDIA_RULES.extensions.includes(ext) && f.size <= PROPERTY_MEDIA_RULES.maxBytes)
                accepted.push(f)
            else rejected++
        })
        if (rejected > 0)
            toast.error(`تعذر رفع ${rejected} ملف: النوع غير مسموح أو الحجم يتجاوز 20MB`)
        if (accepted.length > 0) upload.mutate(accepted)
    }

    const deletingCover = !!deleteTarget?.isCover &&
        media.some((m) => m.id !== deleteTarget.id && m.mediaType === 'Image')

    return (
        <div className="bg-white rounded-2xl shadow-sm border border-gray-100 p-5 space-y-4">
            <div className="flex items-center justify-between">
                <h2 className="font-semibold text-gray-900">
                    الصور والفيديو
                    <span className="text-gray-400 font-normal ms-2">
                        {items.length.toLocaleString('ar-SA')}
                    </span>
                </h2>

                {canManage && (
                    <label className={cn(
                        'inline-flex items-center gap-1.5 px-3 h-8 rounded-lg border border-gray-200 text-sm text-gray-600 cursor-pointer hover:bg-gray-50',
                        upload.isPending && 'opacity-50 pointer-events-none'
                    )}>
                        {upload.isPending
                            ? <Loader2 className="w-4 h-4 animate-spin" />
                            : <ImagePlus className="w-4 h-4" />}
                        إضافة
                        <input
                            type="file"
                            multiple
                            hidden
                            accept={PROPERTY_MEDIA_RULES.accept}
                            onChange={(e) => {
                                pick(e.target.files)
                                e.target.value = ''   // lets the same file be picked again
                            }}
                        />
                    </label>
                )}
            </div>

            {items.length === 0 ? (
                <p className="text-sm text-gray-400 py-6 text-center">لا توجد صور لهذا العقار بعد</p>
            ) : (
                <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-3">
                    {items.map((m) => (
                        <div key={m.id}
                             className="relative aspect-square rounded-xl overflow-hidden bg-gray-100 border border-gray-100">
                            {m.mediaType === 'Video' ? (
                                <video src={fileUrl(m.mediaUrl)} controls preload="metadata"
                                       className="w-full h-full object-cover" />
                            ) : (
                                <a href={fileUrl(m.mediaUrl)} target="_blank" rel="noreferrer">
                                    {/* eslint-disable-next-line @next/next/no-img-element */}
                                    <img src={fileUrl(m.mediaUrl)} alt={m.fileName ?? 'صورة'}
                                         loading="lazy" className="w-full h-full object-cover" />
                                </a>
                            )}

                            {m.isCover && (
                                <span className="absolute top-2 inset-s-2 inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-accent text-white text-xs">
                                    <Star className="w-3 h-3 fill-white" />الغلاف
                                </span>
                            )}

                            {canManage && (
                                <div className="absolute top-2 inset-e-2 flex gap-1.5">
                                    {m.mediaType === 'Image' && !m.isCover && (
                                        <button type="button" aria-label="تعيين كغلاف"
                                                disabled={cover.isPending}
                                                onClick={() => cover.mutate(m)}
                                                className="w-7 h-7 rounded-full bg-white/90 text-gray-700 flex items-center justify-center shadow hover:bg-white">
                                            <Star className="w-4 h-4" />
                                        </button>
                                    )}
                                    <button type="button" aria-label="حذف الملف"
                                            onClick={() => setDeleteTarget(m)}
                                            className="w-7 h-7 rounded-full bg-white/90 text-red-600 flex items-center justify-center shadow hover:bg-white">
                                        <Trash2 className="w-4 h-4" />
                                    </button>
                                </div>
                            )}
                        </div>
                    ))}
                </div>
            )}

            <ConfirmDialog
                open={!!deleteTarget}
                onClose={() => setDeleteTarget(null)}
                onConfirm={() => deleteTarget && remove.mutate(deleteTarget)}
                loading={remove.isPending}
                title="حذف الملف"
                description={deletingCover
                    ? 'هذه صورة الغلاف، وستُعيَّن الصورة التالية كغلاف تلقائياً. سيُحذف الملف نهائياً.'
                    : 'سيُحذف الملف نهائياً من الخادم. لا يمكن التراجع عن هذا الإجراء.'}
            />
        </div>
    )
}