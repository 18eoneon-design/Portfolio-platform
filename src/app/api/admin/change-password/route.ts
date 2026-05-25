import { NextResponse } from 'next/server'
import { createClient } from '@/lib/supabase/server'
import { createAdminClient } from '@/lib/supabase/admin'

export async function POST(request: Request) {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()

  if (!user) {
    return NextResponse.json({ error: '인증이 필요합니다.' }, { status: 401 })
  }

  const { data: profile } = await supabase
    .from('users')
    .select('role, is_super_admin')
    .eq('id', user.id)
    .single()

  if (!profile?.is_super_admin && profile?.role !== 'vc') {
    return NextResponse.json({ error: '권한이 없습니다.' }, { status: 403 })
  }

  const { userId, password } = await request.json()

  if (!userId || !password) {
    return NextResponse.json({ error: 'userId와 password는 필수입니다.' }, { status: 400 })
  }

  if (password.length < 6) {
    return NextResponse.json({ error: '비밀번호는 6자 이상이어야 합니다.' }, { status: 400 })
  }

  const admin = createAdminClient()

  // 대상이 portfolio 계정인지 확인 (VC 계정 보호)
  const { data: targetProfile } = await admin
    .from('users')
    .select('is_super_admin')
    .eq('id', userId)
    .single()

  if (targetProfile?.is_super_admin) {
    return NextResponse.json({ error: '슈퍼어드민 계정의 비밀번호는 변경할 수 없습니다.' }, { status: 400 })
  }

  const { error } = await admin.auth.admin.updateUserById(userId, { password })

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 })
  }

  return NextResponse.json({ ok: true })
}
