'use client'
import { useState } from 'react'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { useRouter } from 'next/navigation'
import { ColumnDef } from '@tanstack/react-table'
import { Plus, Filter, MapPin, Bed, Bath } from 'lucide-react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { PageHeader } from '@/components/layout/PageHeader'
import { DataTable } from '@/components/common/DataTable'
import { Pagination } from '@/components/common/Pagination'
import { StatusBadge } from '@/components/common/StatusBadge'
import { EmptyState } from '@/components/common/EmptyState'
import { ConfirmDialog } from '@/components/common/ConfirmDialog'
import { ApartmentFilters } from '@/components/properties/ApartmentFilters'
import { propertyService } from '@/services/property.service'
import { useAuthStore } from '@/stores/auth.store'
import { ApartmentListItem } from '@/types/property.types'
import { ROUTES } from '@/constants/routes'
import { PropertyPurposeLabels } from '@/constants/enums'
import { Building2, MoreVertical, Eye, Pencil, Trash2 } from 'lucide-react'
import {
    DropdownMenu,
    DropdownMenuContent,
    DropdownMenuItem,
    DropdownMenuTrigger
} from '@/components/ui/dropdown-menu'

export default function ApartmentsPage() {
    const router      = useRouter()
    const queryClient = useQueryClient()
    const canManage   = useAuthStore((s) => s.canManage)

    const [page, setPage]               = useState(1)
    const [showFilters, setShowFilters] = useState(false)
    const [deleteId, setDeleteId]       = useState<string | null>(null)
    const [filters, setFilters]         = useState({
        status:          '',
        purpose:         '',
        minBedrooms:     '',
        maxBedrooms:     '',
        furnishedStatus: ''
    })

    // ── Fetch ────────────────────────────────────
    const { data, isLoading } = useQuery({
        queryKey: ['apartments', page, filters],
        queryFn:  () => propertyService.getApartments({
            page,
            pageSize:        10,
            status:          filters.status     || undefined,
            purpose:         filters.purpose    || undefined,
            minBedrooms:     filters.minBedrooms
                ? Number(filters.minBedrooms)   : undefined,
            maxBedrooms:     filters.maxBedrooms
                ? Number(filters.maxBedrooms)   : undefined,
            furnishedStatus: filters.furnishedStatus || undefined
        })
    })

    // ── Delete ───────────────────────────────────
    const deleteMutation = useMutation({
        mutationFn: (id: string) =>
            propertyService.deleteApartment(id),
        onSuccess: () => {
            toast.success('تم حذف الشقة بنجاح')
            queryClient.invalidateQueries({ queryKey: ['apartments'] })
            setDeleteId(null)
        },
        onError: (error: { response?: { data?: { errors?: string[] } } }) => {
            toast.error(
                error.response?.data?.errors?.[0] ??
                'حدث خطأ أثناء الحذف')
            setDeleteId(null)
        }
    })

    // ── Columns ──────────────────────────────────
    const columns: ColumnDef<ApartmentListItem>[] = [
        {
            accessorKey: 'propertyCode',
            header:      'الكود',
            cell:        ({ row }) => (
                <span className="text-xs font-mono text-gray-500">
                    {row.original.propertyCode}
                </span>
            )
        },
        {
            accessorKey: 'title',
            header:      'العقار',
            cell:        ({ row }) => (
                <div>
                    <p className="text-sm font-medium text-gray-900">
                        {row.original.title}
                    </p>
                    <div className="flex items-center gap-1 mt-0.5 text-xs text-gray-400">
                        <MapPin className="w-3 h-3" />
                        {row.original.city}،
                        {row.original.district}
                    </div>
                </div>
            )
        },
        {
            accessorKey: 'bedrooms',
            header:      'الغرف',
            cell:        ({ row }) => (
                <div className="flex items-center gap-3 text-sm text-gray-600">
                    <span className="flex items-center gap-1">
                        <Bed className="w-3.5 h-3.5" />
                        {row.original.bedrooms}
                    </span>
                    <span className="flex items-center gap-1">
                        <Bath className="w-3.5 h-3.5" />
                        {row.original.bathrooms}
                    </span>
                </div>
            )
        },
        {
            accessorKey: 'price',
            header:      'السعر',
            cell:        ({ row }) => (
                <div>
                    <p className="text-sm font-semibold text-gray-900">
                        {row.original.price.toLocaleString('ar-SA')}
                    </p>
                    <p className="text-xs text-gray-400">
                        {PropertyPurposeLabels[row.original.purpose]
                            ?? row.original.purpose}
                    </p>
                </div>
            )
        },
        {
            accessorKey: 'status',
            header:      'الحالة',
            cell:        ({ row }) => (
                <StatusBadge
                    status={row.original.status}
                    type="property"
                />
            )
        },
        {
            id:     'actions',
            header: '',
            cell:   ({ row }) => (
                <DropdownMenu>
                  <DropdownMenuTrigger
    className="w-8 h-8 inline-flex items-center justify-center rounded-md hover:bg-gray-100"
    onClick={(e) => e.stopPropagation()}
>
    <MoreVertical className="w-4 h-4" />
</DropdownMenuTrigger>
                    <DropdownMenuContent align="start">
                        <DropdownMenuItem
                            onClick={(e) => {
                                e.stopPropagation()
                                router.push(
                                    `${ROUTES.APARTMENTS}/${row.original.id}`)
                            }}
                        >
                            <Eye className="w-4 h-4 ms-2" />
                            عرض التفاصيل
                        </DropdownMenuItem>
                        {canManage && (
                            <>
                                <DropdownMenuItem
                                    onClick={(e) => {
                                        e.stopPropagation()
                                        router.push(
                                            `${ROUTES.APARTMENTS}/${row.original.id}/edit`)
                                    }}
                                >
                                    <Pencil className="w-4 h-4 ms-2" />
                                    تعديل
                                </DropdownMenuItem>
                                <DropdownMenuItem
                                    className="text-red-600 focus:text-red-600"
                                    onClick={(e) => {
                                        e.stopPropagation()
                                        setDeleteId(row.original.id)
                                    }}
                                >
                                    <Trash2 className="w-4 h-4 ms-2" />
                                    حذف
                                </DropdownMenuItem>
                            </>
                        )}
                    </DropdownMenuContent>
                </DropdownMenu>
            )
        }
    ]

    const apartments   = data?.data?.items ?? []
    const totalPages   = data?.data?.totalPages ?? 1
    const totalCount   = data?.data?.totalCount ?? 0

    return (
        <div className="space-y-4">
            {/* ── Header ───────────────────────── */}
            <PageHeader
                title="الشقق السكنية"
                description={`${totalCount.toLocaleString('ar-SA')} شقة`}
                actions={
                    <div className="flex items-center gap-2">
                        <Button
                            variant="outline"
                            size="sm"
                            onClick={() => setShowFilters(!showFilters)}
                            className={showFilters
                                ? 'border-primary text-primary'
                                : ''}
                        >
                            <Filter className="w-4 h-4 ms-2" />
                            فلترة
                        </Button>
                        {canManage && (
                            <Button
                                size="sm"
                                onClick={() => router.push(
                                    `${ROUTES.APARTMENTS}/new`)}
                                className="bg-primary hover:bg-primary-800"
                            >
                                <Plus className="w-4 h-4 ms-2" />
                                إضافة شقة
                            </Button>
                        )}
                    </div>
                }
            />

            {/* ── Filters ──────────────────────── */}
            {showFilters && (
                <ApartmentFilters
                    filters={filters}
                    onChange={(newFilters) => {
                        setFilters(newFilters)
                        setPage(1)
                    }}
                    onClear={() => {
                        setFilters({
                            status:          '',
                            purpose:         '',
                            minBedrooms:     '',
                            maxBedrooms:     '',
                            furnishedStatus: ''
                        })
                        setPage(1)
                    }}
                />
            )}

            {/* ── Table ────────────────────────── */}
            {!isLoading && apartments.length === 0 ? (
                <EmptyState
                    icon={Building2}
                    title="لا توجد شقق"
                    description="لم يتم إضافة أي شقق حتى الآن"
                    action={canManage ? {
                        label:   'إضافة شقة جديدة',
                        onClick: () => router.push(
                            `${ROUTES.APARTMENTS}/new`)
                    } : undefined}
                />
            ) : (
                <>
                    <DataTable
                        columns={columns}
                        data={apartments}
                        isLoading={isLoading}
                        onRowClick={(row) =>
                            router.push(
                                `${ROUTES.APARTMENTS}/${row.id}`)}
                    />
                    <Pagination
                        page={page}
                        totalPages={totalPages}
                        onPageChange={setPage}
                        isLoading={isLoading}
                    />
                </>
            )}

            {/* ── Delete Confirm ────────────────── */}
            <ConfirmDialog
                open={!!deleteId}
                onClose={() => setDeleteId(null)}
                onConfirm={() =>
                    deleteId && deleteMutation.mutate(deleteId)}
                loading={deleteMutation.isPending}
                title="حذف الشقة"
                description="هل أنت متأكد من حذف هذه الشقة؟ لا يمكن التراجع عن هذا الإجراء."
            />
        </div>
    )
}