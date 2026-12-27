import { createServerClient, type CookieOptions } from '@supabase/ssr';
import { NextResponse, type NextRequest } from 'next/server';
import { sanitizeSupabaseUrl } from './lib/supabase/client';

export async function middleware(request: NextRequest) {
  let response = NextResponse.next({ request: { headers: request.headers } });

  const rawUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const validUrl = sanitizeSupabaseUrl(rawUrl);
  const anonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY || 'placeholder';

  let user = null;
  try {
    const supabase = createServerClient(
      validUrl,
      anonKey,
      {
        cookies: {
          get(name: string) { return request.cookies.get(name)?.value; },
          set(name: string, value: string, options: CookieOptions) {
            request.cookies.set({ name, value, ...options });
            response = NextResponse.next({ request: { headers: request.headers } });
            response.cookies.set({ name, value, ...options });
          },
          remove(name: string, options: CookieOptions) {
            request.cookies.set({ name, value: '', ...options });
            response = NextResponse.next({ request: { headers: request.headers } });
            response.cookies.set({ name, value: '', ...options });
          },
        },
      }
    );
    const { data } = await supabase.auth.getUser();
    user = data?.user || null;
  } catch (_err) {
    user = null;
  }

  if (request.nextUrl.pathname.startsWith('/admin')) {
    const adminSessionCookie = request.cookies.get('ae_admin_session')?.value;

    // In production with configured Supabase
    if (!process.env.NEXT_PUBLIC_SUPABASE_URL?.includes('placeholder')) {
      if (!user) {
        return NextResponse.redirect(new URL('/login', request.url));
      }
      const role = user.user_metadata?.role; 
      if (role !== 'super_admin' && role !== 'manager') {
        return NextResponse.redirect(new URL('/unauthorized', request.url));
      }
    } else {
      // In preview/standalone mode, require active admin session cookie
      if (!adminSessionCookie) {
        return NextResponse.redirect(new URL('/login', request.url));
      }
    }
  }
  return response;
}
export const config = { matcher: ['/admin/:path*'] };
