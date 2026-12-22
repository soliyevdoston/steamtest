import { NextResponse } from 'next/server';

export function middleware(request) {
  const hostname = request.headers.get('host') || '';
  const pathname = request.nextUrl.pathname;

  const isDev = hostname.includes('localhost') || hostname.includes('127.0.0.1');
  if (isDev) return NextResponse.next();

  const isAdminSubdomain = hostname.startsWith('admin.');
  const isAdminPath = pathname.startsWith('/admin');

  if (isAdminSubdomain && !isAdminPath) {
    return NextResponse.redirect(new URL('/admin/login', request.url));
  }

  if (!isAdminSubdomain && isAdminPath) {
    return NextResponse.redirect(new URL('/', request.url));
  }

  return NextResponse.next();
}

export const config = {
  matcher: ['/((?!_next/static|_next/image|favicon.ico|logo|icon|public).*)'],
};
