'use client'

import { useState } from 'react'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { ColumnDef } from '@tanstack/react-table'
import {
    MoreVertical, Pencil, Plus, Search, Send, ShieldAlert, UserCheck, UserX, Users, LockOpen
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
import { InviteUserDialog } from '@/components/users/InviteUserDialog'
import { EditUserDialog } from '@/components/users/EditUserDialog'
import { InviteResultDialog } from '@/components/users/InviteResultDialog'
import { userService } from '@/services/user.service'
import { useDebounce } from '@/hooks/useDebounce'
import { usePermissions } from '@/hooks/usePermissions'
import { canManageRole, manageableRoles } from '@/constants/users'
import { UserRoleLabels } from '@/constants/enums'
import { formatDate, parseApiDate } from '@/lib/dates'
import { InviteResult, UserListItem } from '@/types/user.types'
import { cn } from '@/lib/utils'

type RowAction = { type: 'edit' | 'deactivate'; user: UserListItem } | null

function statusOf(u: UserListItem) {
    if (!u.isActive)            return { label: 'معطل',              style: 'bg-gray-100 text-gray-600' }
    if (!u.isInvitationAccepted)
        return u.invitationExpired
            ? { label: 'دعوة منتهية',    style: 'bg-red-100 text-red-800' }
            : { label: 'بانتظار القبول', style: 'bg-amber-100 text-amber-800' }
    if (u.isLocked)             return { label: 'مقفل مؤقتاً',        style: 'bg-amber-100 text-amber-800' }
    return                             { label: 'نشط',                style: 'bg-green-100 text-green-800' }
}

export default function UsersClient() {
    const qc = useQueryClient()
    const { user: me, canAdmin } = usePermissions()
    const myRole = me?.role

    const [page, setPage]          = useState(1)
    const [searchInput, setSearch] = useState('')
    const [role, setRole]          = useState('')
    const [active, setActive]      = useState('')
    const [showInvite, setShowInvite] = useState(false)
    const [action, setAction]      = useState<RowAction>(null)
    const [invite, setInvite]      = useState<{ result: InviteResult; name: string } | null>(null)

    const search = useDebounce(searchInput)

    const { data, isLoading } = useQuery({
        queryKey: ['users', page, search, role, active],
        queryFn:  () => userService.getUsers({
            page, pageSize: 10,
            search:   search || undefined,
            role:     role || undefined,
            isActive: active === '' ? undefined : active === 'true'
        }),
        enabled: canAdmin
    })

    // the agent and staff pickers cache their lists, so they are refreshed as well
    const refresh = () => ['users', 'agents', 'staff'].forEach((k) => qc.invalidateQueries({ queryKey: [k] }))

    // errors for these mutations show through the global handler
    const resend = useMutation({
        mutationFn: (u: UserListItem) => userService.resendInvitation(u.id),
        onSuccess: (res, u) => {
            if (res.data) setInvite({ result: res.data, name: u.fullName })
            refresh()
        }
    })

    const toggleActive = useMutation({
        mutationFn: ({ u, isActive }: { u: UserListItem; isActive: boolean }) =>
            userService.setActive(u.id, isActive),
        onSuccess: (_r, { isActive }) => {
            toast.success(isActive ? 'تمت إعادة تفعيل المستخدم' : 'تم تعطيل المستخدم')
            refresh()
            setAction(null)
        },
        onError: () => setAction(null)
    })

    const unlock = useMutation({
        mutationFn: (u: UserListItem) => userService.unlock(u.id),
        onSuccess: () => { toast.success('تم فك قفل الحساب'); refresh() }
    })

    const columns: ColumnDef<UserListItem>[] = [
        {
            id: 'user', header: 'المستخدم',
            cell: ({ row }) => (
                <div>
                    <p className="text-sm font-medium text-gray-900">{row.original.fullName}</p>
                    <p dir="ltr" className="text-xs text-gray-400 text-end">{row.original.email}</p>
                </div>
            )
        },
        {
            id: 'phone', header: 'الجوال',
            cell: ({ row }) => <span dir="ltr" className="text-sm text-gray-600">{row.original.phone}</span>
        },
        {
            id: 'role', header: 'الدور',
            cell: ({ row }) => (
                <span className="status-badge bg-blue-100 text-blue-800">
                    {UserRoleLabels[row.original.roleKey] ?? row.original.role}
                </span>
            )
        },
        {
            id: 'status', header: 'الحالة',
            cell: ({ row }) => {
                const s = statusOf(row.original)
                return <span className={cn('status-badge', s.style)}>{s.label}</span>
            }
        },
        {
            id: 'login', header: 'آخر دخول',
            cell: ({ row }) => (
                <span className="text-xs text-gray-500">
                    {row.original.lastLoginAt ? formatDate(parseApiDate(row.original.lastLoginAt)) : '—'}
                </span>
            )
        },
        {
            id: 'actions', header: '',
            cell: ({ row }) => {
                const u = row.original
                // only the people this account may manage, and never oneself
                if (u.id === me?.userId || !canManageRole(myRole, u.roleKey)) return null
                const pending = !u.isInvitationAccepted && u.isActive

                return (
                    <DropdownMenu>
                        <DropdownMenuTrigger
                            className="w-8 h-8 inline-flex items-center justify-center rounded-md hover:bg-gray-100"
                        >
                            <MoreVertical className="w-4 h-4" />
                        </DropdownMenuTrigger>
                        <DropdownMenuContent align="start">
                            <DropdownMenuItem onClick={() => setAction({ type: 'edit', user: u })}>
                                <Pencil className="w-4 h-4 ms-2" />تعديل
                            </DropdownMenuItem>
                            {pending && (
                                <DropdownMenuItem onClick={() => resend.mutate(u)}>
                                    <Send className="w-4 h-4 ms-2" />إعادة إرسال الدعوة
                                </DropdownMenuItem>
                            )}
                            {u.isLocked && u.isActive && (
                                <DropdownMenuItem onClick={() => unlock.mutate(u)}>
                                    <LockOpen className="w-4 h-4 ms-2" />فك القفل
                                </DropdownMenuItem>
                            )}
                            {u.isActive ? (
                                <DropdownMenuItem className="text-red-600 focus:text-red-600"
                                                  onClick={() => setAction({ type: 'deactivate', user: u })}>
                                    <UserX className="w-4 h-4 ms-2" />تعطيل
                                </DropdownMenuItem>
                            ) : (
                                <DropdownMenuItem onClick={() => toggleActive.mutate({ u, isActive: true })}>
                                    <UserCheck className="w-4 h-4 ms-2" />إعادة تفعيل
                                </DropdownMenuItem>
                            )}
                        </DropdownMenuContent>
                    </DropdownMenu>
                )
            }
        }
    ]

    // after every hook, so the hook order never changes
    if (me && !canAdmin) {
        return (
            <EmptyState icon={ShieldAlert} title="ليس لديك صلاحية"
                        description="إدارة المستخدمين متاحة للمدير والمالك فقط" />
        )
    }

    const users      = data?.data?.items ?? []
    const totalPages = data?.data?.totalPages ?? 1
    const totalCount = data?.data?.totalCount ?? 0
    const target     = action?.user

    return (
        <div className="space-y-4">
            <PageHeader
                title="المستخدمون"
                description={`${totalCount.toLocaleString('ar-SA')} مستخدم`}
                actions={manageableRoles(myRole).length > 0 && (
                    <Button size="sm" onClick={() => setShowInvite(true)}
                            className="bg-primary-700 hover:bg-primary-800">
                        <Plus className="w-4 h-4 ms-2" />دعوة مستخدم
                    </Button>
                )}
            />

            <div className="bg-white rounded-xl border border-gray-100 p-4 grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div className="relative">
                    <Search className="absolute top-2.5 inset-s-3 w-4 h-4 text-gray-400" />
                    <Input value={searchInput} placeholder="بحث بالاسم أو البريد أو الجوال"
                           onChange={(e) => { setSearch(e.target.value); setPage(1) }}
                           className="h-9 text-sm ps-9" />
                </div>

                <Select value={role || 'all'}
                        onValueChange={(v) => { setRole(!v || v === 'all' ? '' : v); setPage(1) }}>
                    <SelectTrigger className="h-9 text-sm"><SelectValue placeholder="الدور" /></SelectTrigger>
                    <SelectContent>
                        <SelectItem value="all">كل الأدوار</SelectItem>
                        {(['Owner', 'Admin', 'Agent', 'Viewer'] as const).map((r) => (
                            <SelectItem key={r} value={r}>{UserRoleLabels[r] ?? r}</SelectItem>
                        ))}
                    </SelectContent>
                </Select>

                <Select value={active || 'all'}
                        onValueChange={(v) => { setActive(!v || v === 'all' ? '' : v); setPage(1) }}>
                    <SelectTrigger className="h-9 text-sm"><SelectValue placeholder="الحالة" /></SelectTrigger>
                    <SelectContent>
                        <SelectItem value="all">كل الحالات</SelectItem>
                        <SelectItem value="true">مفعّل</SelectItem>
                        <SelectItem value="false">معطل</SelectItem>
                    </SelectContent>
                </Select>
            </div>

            {!isLoading && users.length === 0 ? (
                <EmptyState icon={Users} title="لا يوجد مستخدمون" description="لم يتم العثور على مستخدمين مطابقين" />
            ) : (
                <>
                    <DataTable columns={columns} data={users} isLoading={isLoading} />
                    <Pagination page={page} totalPages={totalPages} onPageChange={setPage} isLoading={isLoading} />
                </>
            )}

            {showInvite && (
                <InviteUserDialog
                    actorRole={myRole}
                    onClose={() => setShowInvite(false)}
                    onDone={(result, name) => { setInvite({ result, name }); refresh() }}
                />
            )}

            {action?.type === 'edit' && target && (
                <EditUserDialog user={target} actorRole={myRole}
                                onClose={() => setAction(null)} onDone={refresh} />
            )}

            {invite && (
                <InviteResultDialog result={invite.result} name={invite.name} onClose={() => setInvite(null)} />
            )}

            <ConfirmDialog
                open={action?.type === 'deactivate'}
                onClose={() => setAction(null)}
                onConfirm={() => target && toggleActive.mutate({ u: target, isActive: false })}
                loading={toggleActive.isPending}
                title="تعطيل المستخدم"
                description={`سيُسجَّل خروج ${target?.fullName ?? ''} من جميع الأجهزة ولن يتمكن من الدخول. لا تُعاد تعيينات عملائه تلقائياً، فأعد تعيينهم من صفحة العملاء. يمكنك إعادة تفعيله لاحقاً.`}
            />
        </div>
    )
}