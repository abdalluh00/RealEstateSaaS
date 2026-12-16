import { NextRequest, NextResponse } from 'next/server'

const PUBLIC_ROUTES = [
    '/login',
    '/accept-invitation',
    '/reset-password'
]

export function proxy(request: NextRequest) {
    const { pathname } = request.nextUrl

    const isPublicRoute = PUBLIC_ROUTES.some(route =>
        pathname.startsWith(route))

    if (isPublicRoute)
        return NextResponse.next()

    // Check access token cookie
    const token = request.cookies.get('access_token')

    if (!token) {
        const loginUrl = new URL('/login', request.url)
        loginUrl.searchParams.set('from', pathname)
        return NextResponse.redirect(loginUrl)
    }

    return NextResponse.next()
}

export const config = {
    matcher: [
        '/((?!_next/static|_next/image|favicon.ico|.*\\.png$).*)'
    ]
}