import { NextRequest, NextResponse } from 'next/server'
import { createRemoteJWKSet, jwtVerify } from 'jose'
import { dashboardProjectId } from '@/lib/env'

const FIREBASE_JWKS = createRemoteJWKSet(
  new URL('https://www.googleapis.com/service_accounts/v1/jwk/securetoken@system.gserviceaccount.com'),
)

export async function proxy(request: NextRequest) {
  const session = request.cookies.get('__session')

  if (!session?.value) {
    return NextResponse.redirect(new URL('/login', request.url))
  }

  try {
    if (!dashboardProjectId) {
      throw new Error('Missing NEXT_PUBLIC_FIREBASE_PROJECT_ID')
    }

    await jwtVerify(session.value, FIREBASE_JWKS, {
      issuer: `https://securetoken.google.com/${dashboardProjectId}`,
      audience: dashboardProjectId,
    })
    return NextResponse.next()
  } catch {
    const response = NextResponse.redirect(new URL('/login', request.url))
    response.cookies.delete('__session')
    return response
  }
}

export const config = {
  matcher: ['/dashboard/:path*', '/vin/:path*'],
}
