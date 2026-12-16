
'use client'

import { useState } from 'react'
import { useMutation } from '@tanstack/react-query'
import { FileUp, Loader2 } from 'lucide-react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import { Modal } from '@/components/common/Modal'
import { Segmented } from '@/components/common/Segmented'
import { propertyService } from '@/services/property.service'
import {
    DOCUMENT_RULES,
    DOCUMENT_TYPES,
    documentTypeLabel
} from '@/constants/property-files'
import type { DocumentTypeKey } from '@/constants/property-files'
import { formatBytes } from '@/lib/format'

interface Props {
    propertyId: string
    onClose: () => void
    onDone: () => void
}

export function AddDocumentDialog({ propertyId, onClose, onDone }: Props) {
    const [file, setFile] = useState<File | null>(null)
    const [type, setType] = useState<DocumentTypeKey>(DOCUMENT_TYPES[0].key)
    const [name, setName] = useState('')
    const [number, setNumber] = useState('')
    const [issueDate, setIssueDate] = useState('')
    const [expiryDate, setExpiryDate] = useState('')
    const [notes, setNotes] = useState('')
    const [error, setError] = useState('')

    const mutation = useMutation({
        mutationFn: () => propertyService.uploadDocument(propertyId, file!, {
            documentType: type,
            documentName: name.trim() || documentTypeLabel(type),
            documentNumber: number.trim() || undefined,
            issueDate: issueDate || undefined,
            expiryDate: expiryDate || undefined,
            notes: notes.trim() || undefined
        }),
        onSuccess: () => {
            toast.success('تم رفع المستند')
            onDone()
            onClose()
        }
    })

    const pickFile = (f: File | undefined) => {
        if (!f) return

        const ext = `.${(f.name.split('.').pop() ?? '').toLowerCase()}`

        if (!DOCUMENT_RULES.extensions.includes(ext)) {
            setError('نوع الملف غير مسموح — pdf أو jpg أو png فقط')
            return
        }

        if (f.size > DOCUMENT_RULES.maxBytes) {
            setError('حجم الملف يتجاوز الحد المسموح 10MB')
            return
        }

        setError('')
        setFile(f)
    }

    const submit = () => {
        if (!file) {
            setError('اختر ملف المستند')
            return
        }

        if (issueDate && expiryDate && expiryDate <= issueDate) {
            setError('تاريخ الانتهاء يجب أن يكون بعد تاريخ الإصدار')
            return
        }

        setError('')
        mutation.mutate()
    }

    return (
        <Modal open onClose={onClose} title="إضافة مستند">
            <div className="space-y-4">
                <div className="space-y-1.5">
                    <Label>الملف *</Label>
                    <label className="flex items-center gap-2 px-3 h-10 rounded-md border border-dashed border-gray-300 text-sm text-gray-600 cursor-pointer hover:bg-gray-50">
                        <FileUp className="w-4 h-4 shrink-0" />
                        <span className="truncate">
                            {file
                                ? `${file.name} · ${formatBytes(file.size)}`
                                : 'اختر ملف PDF أو صورة (حتى 10MB)'}
                        </span>
                        <input
                            type="file"
                            hidden
                            accept={DOCUMENT_RULES.accept}
                            onChange={(e) => {
                                pickFile(e.target.files?.[0])
                                e.target.value = ''
                            }}
                        />
                    </label>
                </div>

                <div className="space-y-1.5">
                    <Label>نوع المستند *</Label>
                    <Segmented
                        options={DOCUMENT_TYPES}
                        value={type}
                        onChange={setType}
                    />
                </div>

                <div className="space-y-1.5">
                    <Label>اسم المستند</Label>
                    <Input
                        maxLength={200}
                        value={name}
                        onChange={(e) => setName(e.target.value)}
                        placeholder={documentTypeLabel(type)}
                    />
                </div>

                <div className="space-y-1.5">
                    <Label>رقم المستند</Label>
                    <Input
                        dir="ltr"
                        className="text-left"
                        maxLength={100}
                        value={number}
                        onChange={(e) => setNumber(e.target.value)}
                        placeholder="اختياري"
                    />
                </div>

                <div className="grid grid-cols-2 gap-3">
                    <div className="space-y-1.5">
                        <Label>تاريخ الإصدار</Label>
                        <Input
                            type="date"
                            dir="ltr"
                            value={issueDate}
                            onChange={(e) => {
                                setIssueDate(e.target.value)
                                setError('')
                            }}
                        />
                    </div>

                    <div className="space-y-1.5">
                        <Label>تاريخ الانتهاء</Label>
                        <Input
                            type="date"
                            dir="ltr"
                            min={issueDate || undefined}
                            value={expiryDate}
                            onChange={(e) => {
                                setExpiryDate(e.target.value)
                                setError('')
                            }}
                        />
                    </div>
                </div>

                <div className="space-y-1.5">
                    <Label>ملاحظات</Label>
                    <Textarea
                        rows={2}
                        maxLength={2000}
                        value={notes}
                        onChange={(e) => setNotes(e.target.value)}
                    />
                </div>

                {error && (
                    <p className="text-xs text-red-500">{error}</p>
                )}
            </div>

            <div className="flex items-center gap-2 mt-5">
                <Button
                    onClick={submit}
                    disabled={mutation.isPending}
                    className="bg-primary-700 hover:bg-primary-800"
                >
                    {mutation.isPending && (
                        <Loader2 className="w-4 h-4 ms-2 animate-spin" />
                    )}
                    رفع المستند
                </Button>

                <Button
                    variant="outline"
                    onClick={onClose}
                    disabled={mutation.isPending}
                >
                    رجوع
                </Button>
            </div>
        </Modal>
    )
}
