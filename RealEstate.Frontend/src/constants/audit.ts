import { AuditOutcomeKey } from '@/types/audit.types'

export const AUDIT_OUTCOME_TABS = [
    { key: '',          label: 'الكل' },
    { key: 'Succeeded', label: 'ناجحة' },
    { key: 'Denied',    label: 'مرفوضة' },
    { key: 'Failed',    label: 'فاشلة' }
] as const

export const AUDIT_OUTCOME_STYLES: Record<AuditOutcomeKey, { label: string; style: string }> = {
    Succeeded: { label: 'ناجحة',  style: 'bg-green-100 text-green-800' },
    Denied:    { label: 'مرفوضة', style: 'bg-amber-100 text-amber-800' },
    Failed:    { label: 'فاشلة',  style: 'bg-red-100 text-red-800' }
}

export const AUDIT_ACTION_LABELS: Record<string, string> = {
    Login:                  'تسجيل دخول',
    AccountLocked:          'قفل الحساب',
    AccessDenied:           'محاولة وصول مرفوضة',
    PasswordChanged:        'تغيير كلمة المرور',
    PasswordResetRequested: 'طلب استعادة كلمة المرور',
    InvitationAccepted:     'قبول دعوة',
    RefreshTokenReuse:      'إعادة استخدام جلسة (اشتباه سرقة)',
    Logout:                 'تسجيل خروج',

    CreateApartment: 'إضافة شقة',    UpdateApartment: 'تعديل شقة',    DeleteApartment: 'حذف شقة',
    CreateOwner:     'إضافة مالك',   UpdateOwner:     'تعديل مالك',   DeleteOwner:     'حذف مالك',
    CreateClient:    'إضافة عميل',   UpdateClient:    'تعديل عميل',   DeleteClient:    'حذف عميل',
    UpdateLeadStatus: 'تغيير مرحلة عميل', ReassignAgent: 'إعادة تعيين وكيل',

    CreateContract: 'إنشاء عقد', CancelContract: 'إلغاء عقد', RenewContract: 'تجديد عقد',
    MarkCommissionPaid: 'تسجيل دفع عمولة',
    MarkPaymentPaid: 'تسجيل دفعة', CancelPayment: 'إلغاء دفعة',
    AddCheque: 'إضافة شيك', DepositCheque: 'إيداع شيك', ClearCheque: 'تحصيل شيك',
    BounceCheque: 'ارتداد شيك', ReplaceCheque: 'استبدال شيك', CancelCheque: 'إلغاء شيك',

    CreateAppointment: 'حجز موعد', ConfirmAppointment: 'تأكيد موعد', CancelAppointment: 'إلغاء موعد',
    CompleteAppointment: 'إتمام زيارة', MarkNoShow: 'تسجيل عدم حضور',

    CreateMaintenanceRequest: 'طلب صيانة', AssignMaintenanceRequest: 'إسناد صيانة',
    ResolveMaintenanceRequest: 'إغلاق صيانة', CancelMaintenanceRequest: 'إلغاء صيانة',
    UploadMaintenanceMedia: 'رفع ملف صيانة', UploadPropertyMedia: 'رفع صورة عقار',
    UploadPropertyDocument: 'رفع مستند عقار', DeleteMedia: 'حذف صورة', DeleteDocument: 'حذف مستند',

    InviteUser: 'دعوة مستخدم', UpdateUser: 'تعديل مستخدم', DeactivateUser: 'تعطيل مستخدم',
    UpdateCompany: 'تعديل بيانات الشركة',
    ResendInvitation: 'إعادة إرسال دعوة',
    SetUserActive:    'تفعيل أو تعطيل مستخدم',
    UnlockUser:       'فك قفل حساب',

}