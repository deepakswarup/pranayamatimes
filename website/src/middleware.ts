import { NextResponse } from 'next/server';
import type { NextRequest } from 'next/server';

export function middleware(req: NextRequest) {
  const url = req.nextUrl;
  const host = (req.headers.get('host') || '').toLowerCase();

  const isDev = process.env.NODE_ENV !== 'production';

  // Detect App Subdomain (app.pranayamatimes.org or timer.pranayamatimes.org)
  // Query/header overrides are restricted to non-production environments to prevent host-isolation bypasses
  const isAppSubdomain =
    host.startsWith('app.') ||
    host.startsWith('timer.') ||
    (isDev && (url.searchParams.get('subdomain') === 'app' || req.headers.get('x-subdomain') === 'app'));

  // 1. APP SUBDOMAIN ROUTING (https://app.pranayamatimes.org)
  if (isAppSubdomain) {
    // 1. App Subdomain Root: Rewrite / to /practice (the dedicated timer app)
    if (url.pathname === '/') {
      const rewriteUrl = url.clone();
      rewriteUrl.pathname = '/practice';
      rewriteUrl.searchParams.set('_rewritten', '1');
      const response = NextResponse.rewrite(rewriteUrl);
      response.headers.set('x-subdomain', 'app');
      return response;
    }

    // 2. App Subdomain /practice: Redirect external direct visits to / (clean root timer URL)
    if (url.pathname === '/practice' && !url.searchParams.has('_rewritten')) {
      const cleanUrl = url.clone();
      cleanUrl.pathname = '/';
      return NextResponse.redirect(cleanUrl, 301);
    }

    // Redirect marketing content accidentally requested on app subdomain to the main website
    const marketingPaths = ['/journal', '/about', '/contact', '/retreats', '/events'];
    if (marketingPaths.some((p) => url.pathname.startsWith(p))) {
      const mainSite = process.env.NEXT_PUBLIC_SITE_URL || 'https://pranayamatimes.org';
      const destination = new URL(`${url.pathname}${url.search}`, mainSite);
      return NextResponse.redirect(destination, 302);
    }

    const response = NextResponse.next();
    response.headers.set('x-subdomain', 'app');
    return response;
  }

  // 2. MAIN WEBSITE ROUTING (https://pranayamatimes.org)
  const response = NextResponse.next();
  const isHttps = req.headers.get('x-forwarded-proto') === 'https' || url.protocol === 'https:';
  if (!isDev && isHttps && !host.startsWith('localhost') && !host.startsWith('127.0.0.1')) {
    response.headers.set('Strict-Transport-Security', 'max-age=63072000; includeSubDomains');
  }
  return response;
}

export const config = {
  matcher: [
    /*
     * Match all request paths except:
     * - _next/static (static files)
     * - _next/image (image optimization files)
     * - favicon.ico (favicon file)
     * - public audio, images, icons
     */
    '/((?!_next/static|_next/image|favicon.ico|audio/|images/|icons/).*)',
  ],
};
