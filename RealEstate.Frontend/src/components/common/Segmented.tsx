
import { cn } from '@/lib/utils'

export function Segmented<K extends string | number>({
    options,
    value,
    onChange,
}: {
    options: readonly { key: K; label: string }[]
    value?: K
    onChange: (k: K) => void
}) {
    return (
        <div className="flex flex-wrap gap-2">
            {options.map((o) => (
                <button
                    key={o.key}
                    type="button"
                    onClick={() => onChange(o.key)}
                    className={cn(
                        'flex-1 min-w-24 px-3 py-2 rounded-xl text-sm border transition-colors',
                        value === o.key
                            ? 'bg-primary-700 text-white border-primary-700'
                            : 'bg-white text-gray-600 border-gray-200 hover:bg-gray-50'
                    )}
                >
                    {o.label}
                </button>
            ))}
        </div>
    )
}
