import { NextResponse } from 'next/server'
import { createAdminClient } from '@/lib/supabase/admin'

// 최초 1회 VC 계정 생성 엔드포인트 (미들웨어 보호 대상 제외)
export async function POST(request: Request) {
  const { email, password, name } = await request.json()

  if (!email || !password) {
    return NextResponse.json({ error: '이메일과 비밀번호는 필수입니다.' }, { status: 400 })
  }

  const admin = createAdminClient()

  // 기존 VC 계정이 있으면 추가 생성 차단
  const { count } = await admin
    .from('users')
    .select('*', { count: 'exact', head: true })
    .eq('role', 'vc')

  if (count && count > 0) {
    return NextResponse.json({ error: '이미 VC 계정이 존재합니다.' }, { status: 409 })
  }

  const { data, error } = await admin.auth.admin.createUser({
    email,
    password,
    email_confirm: true,
    user_metadata: { role: 'vc', name },
  })

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 })
  }

  // 트리거가 public.users를 생성하지만 name도 업데이트
  if (data.user) {
    await admin
      .from('users')
      .update({ name, role: 'vc' })
      .eq('id', data.user.id)
  }

  return NextResponse.json({ ok: true })
}
