import { createServerClient } from '@supabase/ssr'
import { NextResponse, type NextRequest } from 'next/server'
import type { Database } from '@/lib/types/database.types'

export async function proxy(request: NextRequest) {
  let supabaseResponse = NextResponse.next({ request })

  const supabase = createServerClient<Database>(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    {
      cookies: {
        getAll() {
          return request.cookies.getAll()
        },
        setAll(cookiesToSet) {
          cookiesToSet.forEach(({ name, value }) =>
            request.cookies.set(name, value),
          )
          supabaseResponse = NextResponse.next({ request })
          cookiesToSet.forEach(({ name, value, options }) =>
            supabaseResponse.cookies.set(name, value, options),
          )
        },
      },
    },
  )

  // getSession 대신 getUser로 서버 검증 (보안)
  const { data: { user } } = await supabase.auth.getUser()

  const { pathname } = request.nextUrl

  // 비로그인 사용자 → /login으로 리다이렉트
  if (!user) {
    const loginUrl = request.nextUrl.clone()
    loginUrl.pathname = '/login'
    return NextResponse.redirect(loginUrl)
  }

  // /admin/* 또는 /manage/* 접근 시 role 확인
  if (pathname.startsWith('/admin') || pathname.startsWith('/manage')) {
    const { data: profile } = await supabase
      .from('users')
      .select('role')
      .eq('id', user.id)
      .single()

    if (profile?.role !== 'vc') {
      const feedUrl = request.nextUrl.clone()
      feedUrl.pathname = '/feed'
      return NextResponse.redirect(feedUrl)
    }
  }

  // 쿠키 갱신을 위해 supabaseResponse를 그대로 반환
  return supabaseResponse
}

export const config = {
  matcher: [
    // 정적 파일, 인증 불필요 경로 제외
    '/((?!_next/static|_next/image|favicon.ico|login|signup|invite|admin-setup|api/admin/setup|api/auth|api/cron).*)',
  ],
}
