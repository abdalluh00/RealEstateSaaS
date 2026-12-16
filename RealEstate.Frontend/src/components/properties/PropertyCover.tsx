import { Building2 } from 'lucide-react'
import { fileUrl } from '@/lib/files'
import { PropertyMedia } from '@/types/property.types'

export function PropertyCover({ media }: { media: PropertyMedia[] }) {
    const image =
        media.find((m) => m.isCover && m.mediaType === 'Image') ??
        media.find((m) => m.mediaType === 'Image')

    if (!image) {
        return (
            <div className="h-48 bg-primary-50 flex items-center justify-center">
                <Building2 className="w-16 h-16 text-primary-700/30" />
            </div>
        )
    }

    return (
        <div className="h-48 sm:h-64 bg-gray-100">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={fileUrl(image.mediaUrl)} alt="" className="w-full h-full object-cover" />
        </div>
    )
}