import { Label } from '@/components/ui/label'

export function Section({ title, children }: {
    title: string
    children: React.ReactNode
}) {
    return (
        <div className="bg-white rounded-2xl shadow-sm border border-gray-100 p-5">
            <h2 className="font-semibold text-gray-900 mb-4 pb-3 border-b border-gray-100">
                {title}
            </h2>
            {children}
        </div>
    )
}

export function FieldError({ message }: { message?: string }) {
    if (!message) return null
    return <p className="text-xs text-red-500">{message}</p>
}

export function FormField({ label, error, children }: {
    label:    string
    error?:   string
    children: React.ReactNode
}) {
    return (
        <div className="space-y-1.5">
            <Label>{label}</Label>
            {children}
            <FieldError message={error} />
        </div>
    )
}