import { isAxiosError } from 'axios'
import type { ApiResponse } from '@/types/api.types'

export function getErrorMessage(error: unknown): string {
    if (isAxiosError<ApiResponse<unknown>>(error)) {
        const data = error.response?.data

        if (data?.errors?.length) return data.errors.join('، ')
        if (data?.message)        return data.message

        // no response at all: server down, or the browser blocked it (CORS)
        if (!error.response)      return 'تعذر الاتصال بالخادم'
        if (error.response.status === 403) return 'ليس لديك صلاحية لهذا الإجراء'
        if (error.response.status === 404) return 'العنصر المطلوب غير موجود'
        if (error.response.status === 429)
            return 'لقد تجاوزت الحد المسموح به من الطلبات، يرجى المحاولة لاحقاً'
    }
    return 'حدث خطأ غير متوقع'
}