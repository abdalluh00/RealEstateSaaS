import type { Metadata } from 'next'
import './globals.css'
import { Providers } from './providers'
import { Toaster } from 'sonner'

export const metadata: Metadata = {
    title:       'عقاري — نظام إدارة العقارات',
    description: 'نظام متكامل لإدارة العقارات في السوق السعودي'
}

export default function RootLayout({
    children
}: {
    children: React.ReactNode
}) {
    return (
        <html lang="ar" dir="rtl" suppressHydrationWarning>
            <body className="font-arabic antialiased bg-neutral-50">
                <Providers>
                    {children}
                    <Toaster
                        position="top-center"
                        richColors
                        expand
                        dir="rtl"
                    />
                </Providers>
            </body>
        </html>
    )
}