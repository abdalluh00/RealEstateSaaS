'use client'

import { useState } from 'react'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { useRouter } from 'next/navigation'
import { ColumnDef } from '@tanstack/react-table'
import {
    Plus, Search, MoreVertical, Eye, Pencil, Trash2, UserCheck
} from 'lucide-react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import {
    Select, SelectContent, SelectItem, SelectTrigger, SelectValue
} from '@/components/ui/select'
import {
    DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger
} from '@/components/ui/dropdown-menu'
import { PageHeader } from '@/components/layout/PageHeader'
import { DataTable } from '@/components/common/DataTable'
import { Pagination } from '@/components/common/Pagination'
import { EmptyState } from '@/components/common/EmptyState'
import { ConfirmDialog } from '@/components/common/ConfirmDialog'
import { ownerService } from '@/services/owner.service'
import { useAuthStore } from '@/stores/auth.store'
import { useDebounce } from '@/hooks/useDebounce'
import { OwnerListItem } from '@/types/owner.types'
import { ROUTES } from '@/constants/routes'
import { cn } from '@/lib/utils'

export default function OwnersPage() {
    const router      = useRouter()
    const queryClient = useQueryClient()
    const canManage   = useAuthStore((s) => s.canManage)

    const [page, setPage]           = useState(1)
    const [searchInput, setSearch]  = useState('')
    const [ownerType, setOwnerType] = useState('')
    const [isActive, setIsActive]   = useState('')
    const [deleteId, setDeleteId]   = useState<string | null>(null)

    const search = useDebounce(searchInput)

    const { data, isLoading } = useQuery({
        queryKey: ['owners', page, search, ownerType, isActive],
        queryFn:  () => ownerService.getOwners({
            page,
            pageSize:  10,
            search:    search || undefined,
            ownerType: ownerType || undefined,
            isActive:  isActive === '' ? undefined : isActive === 'true'
        })
    })

    // Errors (for example "owner still has properties") show through the global handler
    const deleteMutation = useMutation({
        mutationFn: (id: string) => ownerService.deleteOwner(id),
        onSuccess: () => {
            toast.success('تم حذف المالك بنجاح')
            queryClient.invalidateQueries({ queryKey: ['owners'] })
            setDeleteId(null)
        },
        onError: () => setDeleteId(null)
    })

    const columns: ColumnDef<OwnerListItem>[] = [
        {
            accessorKey: 'fullName',
            header:      'المالك',
            cell: ({ row }) => (
                <div>
                    <p className="text-sm font-medium text-gray-900">
                        {row.original.fullName}
                    </p>
                    {row.original.companyName && (
                        <p className="text-xs text-gray-400 mt-0.5">
                            {row.original.companyName}
                        </p>
                    )}
                </div>
            )
        },
        {
            accessorKey: 'phone',
            header:      'الجوال',
            cell: ({ row }) => (
                <span dir="ltr" className="text-sm text-gray-600">
                    {row.original.phone}
                </span>
            )
        },
        {
            accessorKey: 'ownerType',
            header:      'النوع',
            cell: ({ row }) => (
                <span className={cn(
                    'status-badge',
                    row.original.ownerTypeKey === 'Company'
                        ? 'bg-purple-100 text-purple-800'
                        : 'bg-blue-100 text-blue-800'
                )}>
                    {row.original.ownerType}
                </span>
            )
        },
        {
            accessorKey: 'propertyCount',
            header:      'العقارات',
            cell: ({ row }) => (
                <span className="text-sm text-gray-700">
                    {row.original.propertyCount.toLocaleString('ar-SA')}
                </span>
            )
        },
        {
            accessorKey: 'isActive',
            header:      'الحالة',
            cell: ({ row }) => (
                <span className={cn(
                    'status-badge',
                    row.original.isActive
                        ? 'bg-green-100 text-green-800'
                        : 'bg-gray-100 text-gray-600'
                )}>
                    {row.original.isActive ? 'نشط' : 'غير نشط'}
                </span>
            )
        },
        {
            id:     'actions',
            header: '',
            cell: ({ row }) => (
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
                                router.push(`${ROUTES.OWNERS}/${row.original.id}`)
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
                                        router.push(`${ROUTES.OWNERS}/${row.original.id}/edit`)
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

    const owners     = data?.data?.items ?? []
    const totalPages = data?.data?.totalPages ?? 1
    const totalCount = data?.data?.totalCount ?? 0

    return (
        <div className="space-y-4">
            <PageHeader
                title="الملاك"
                description={`${totalCount.toLocaleString('ar-SA')} مالك`}
                actions={canManage && (
                    <Button
                        size="sm"
                        onClick={() => router.push(`${ROUTES.OWNERS}/new`)}
                        className="bg-primary-700 hover:bg-primary-800"
                    >
                        <Plus className="w-4 h-4 ms-2" />
                        إضافة مالك
                    </Button>
                )}
            />

            {/* Filters */}
            <div className="bg-white rounded-xl border border-gray-100 p-4 grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div className="relative">
                    <Search className="absolute top-2.5 start-3 w-4 h-4 text-gray-400" />
                    <Input
                        value={searchInput}
                        onChange={(e) => { setSearch(e.target.value); setPage(1) }}
                        placeholder="بحث بالاسم أو الجوال"
                        className="h-9 text-sm ps-9"
                    />
                </div>

                <Select
                    value={ownerType || 'all'}
                    onValueChange={(v) => {
                        setOwnerType(!v || v === 'all' ? '' : v)
                        setPage(1)
                    }}
                >
                    <SelectTrigger className="h-9 text-sm">
                        <SelectValue placeholder="النوع" />
                    </SelectTrigger>
                    <SelectContent>
                        <SelectItem value="all">كل الأنواع</SelectItem>
                        <SelectItem value="Individual">فرد</SelectItem>
                        <SelectItem value="Company">شركة</SelectItem>
                    </SelectContent>
                </Select>

                <Select
                    value={isActive || 'all'}
                    onValueChange={(v) => {
                        setIsActive(!v || v === 'all' ? '' : v)
                        setPage(1)
                    }}
                >
                    <SelectTrigger className="h-9 text-sm">
                        <SelectValue placeholder="الحالة" />
                    </SelectTrigger>
                    <SelectContent>
                        <SelectItem value="all">كل الحالات</SelectItem>
                        <SelectItem value="true">نشط</SelectItem>
                        <SelectItem value="false">غير نشط</SelectItem>
                    </SelectContent>
                </Select>
            </div>

            {/* Table */}
            {!isLoading && owners.length === 0 ? (
                <EmptyState
                    icon={UserCheck}
                    title="لا يوجد ملاك"
                    description="لم يتم العثور على ملاك مطابقين"
                    action={canManage ? {
                        label:   'إضافة مالك جديد',
                        onClick: () => router.push(`${ROUTES.OWNERS}/new`)
                    } : undefined}
                />
            ) : (
                <>
                    <DataTable
                        columns={columns}
                        data={owners}
                        isLoading={isLoading}
                        onRowClick={(row) => router.push(`${ROUTES.OWNERS}/${row.id}`)}
                    />
                    <Pagination
                        page={page}
                        totalPages={totalPages}
                        onPageChange={setPage}
                        isLoading={isLoading}
                    />
                </>
            )}

            <ConfirmDialog
                open={!!deleteId}
                onClose={() => setDeleteId(null)}
                onConfirm={() => deleteId && deleteMutation.mutate(deleteId)}
                loading={deleteMutation.isPending}
                title="حذف المالك"
                description="هل أنت متأكد من حذف هذا المالك؟ لا يمكن حذف مالك لديه عقارات."
            />
        </div>
    )
}