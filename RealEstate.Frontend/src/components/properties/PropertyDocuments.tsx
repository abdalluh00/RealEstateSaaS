'use client'

import { useState } from 'react'
import { useMutation, useQueryClient } from '@tanstack/react-query'
import { FileText, Plus, Trash2 } from 'lucide-react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { ConfirmDialog } from '@/components/common/ConfirmDialog'
import { AddDocumentDialog } from '@/components/properties/AddDocumentDialog'
import { propertyService } from '@/services/property.service'
import { documentTypeLabel } from '@/constants/property-files'
import { daysUntil, formatDate, parseDateOnly } from '@/lib/dates'
import { formatBytes } from '@/lib/format'
import { fileUrl } from '@/lib/files'
import { PropertyDocument } from '@/types/property.types'
import { cn } from '@/lib/utils'

interface Props {
    propertyId:    string
    documents:     PropertyDocument[]
    canManage:     boolean
    invalidateKey: readonly unknown[]
}

// licenses and permits expire: flag the ones that already have, or soon will
function expiryBadge(d: PropertyDocument) {
    if (!d.expiryDate) return null
    const days = daysUntil(d.expiryDate)
    if (days < 0)   return { label: 'منتهية', style: 'bg-red-100 text-red-800' }
    if (days === 0) return { label: 'تنتهي اليوم', style: 'bg-amber-100 text-amber-800' }
    if (days <= 30) return {
        label: `تنتهي خلال ${days.toLocaleString('ar-SA')} يوماً`,
        style: 'bg-amber-100 text-amber-800'
    }
    return null
}

export function PropertyDocuments({ propertyId, documents, canManage, invalidateKey }: Props) {
    const qc = useQueryClient()
    const [showAdd, setShowAdd]           = useState(false)
    const [deleteTarget, setDeleteTarget] = useState<PropertyDocument | null>(null)
    const refresh = () => qc.invalidateQueries({ queryKey: invalidateKey })

    const remove = useMutation({
        mutationFn: (d: PropertyDocument) => propertyService.deleteDocument(propertyId, d.id),
        onSuccess: () => { toast.success('تم حذف المستند'); refresh(); setDeleteTarget(null) },
        onError: () => setDeleteTarget(null)
    })

    return (
        <div className="bg-white rounded-2xl shadow-sm border border-gray-100 p-5 space-y-4">
            <div className="flex items-center justify-between">
                <h2 className="font-semibold text-gray-900">
                    المستندات
                    <span className="text-gray-400 font-normal ms-2">
                        {documents.length.toLocaleString('ar-SA')}
                    </span>
                </h2>
                {canManage && (
                    <Button size="sm" className="bg-primary-700 hover:bg-primary-800"
                            onClick={() => setShowAdd(true)}>
                        <Plus className="w-4 h-4 ms-2" />إضافة مستند
                    </Button>
                )}
            </div>

            {documents.length === 0 ? (
                <p className="text-sm text-gray-400 py-6 text-center">لا توجد مستندات مرفوعة</p>
            ) : (
                <div className="rounded-xl border border-gray-100 divide-y divide-gray-50">
                    {documents.map((d) => {
                        const badge = expiryBadge(d)
                        return (
                            <div key={d.id} className="flex items-start gap-3 p-4">
                                <div className="w-10 h-10 rounded-xl bg-primary-50 flex items-center justify-center shrink-0">
                                    <FileText className="w-5 h-5 text-primary-700" />
                                </div>

                                <div className="flex-1 min-w-0 space-y-1">
                                    <div className="flex flex-wrap items-center gap-2">
                                        <a href={fileUrl(d.fileUrl)} target="_blank" rel="noreferrer"
                                           className="text-sm font-medium text-gray-900 hover:text-primary-700 hover:underline">
                                            {d.documentName}
                                        </a>
                                        <span className="status-badge bg-gray-100 text-gray-600">
                                            {documentTypeLabel(d.documentType)}
                                        </span>
                                        {badge && <span className={cn('status-badge', badge.style)}>{badge.label}</span>}
                                    </div>

                                    <p className="text-xs text-gray-400 flex flex-wrap gap-x-3">
                                        {d.documentNumber && <span dir="ltr">{d.documentNumber}</span>}
                                        {d.issueDate && <span>إصدار {formatDate(parseDateOnly(d.issueDate))}</span>}
                                        {d.expiryDate && <span>انتهاء {formatDate(parseDateOnly(d.expiryDate))}</span>}
                                        {d.fileSizeInBytes ? <span>{formatBytes(d.fileSizeInBytes)}</span> : null}
                                    </p>

                                    {d.notes && (
                                        <p className="text-xs text-gray-500 whitespace-pre-line">{d.notes}</p>
                                    )}
                                </div>

                                {canManage && (
                                    <button type="button" aria-label="حذف المستند"
                                            onClick={() => setDeleteTarget(d)}
                                            className="w-8 h-8 rounded-md text-gray-400 hover:text-red-600 hover:bg-red-50 flex items-center justify-center shrink-0">
                                        <Trash2 className="w-4 h-4" />
                                    </button>
                                )}
                            </div>
                        )
                    })}
                </div>
            )}

            {showAdd && (
                <AddDocumentDialog propertyId={propertyId}
                                   onClose={() => setShowAdd(false)}
                                   onDone={refresh} />
            )}

            <ConfirmDialog
                open={!!deleteTarget}
                onClose={() => setDeleteTarget(null)}
                onConfirm={() => deleteTarget && remove.mutate(deleteTarget)}
                loading={remove.isPending}
                title="حذف المستند"
                description={`سيُحذف المستند «${deleteTarget?.documentName ?? ''}» نهائياً من الخادم.`}
            />
        </div>
    )
}