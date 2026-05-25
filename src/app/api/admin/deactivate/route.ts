import { NextResponse } from 'next/server'
import { createClient } from '@/lib/supabase/server'
import { createAdminClient } from '@/lib/supabase/admin'

export async function POST(request: Request) {
  // 요청자가 vc인지 서버에서 재검증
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

  const { userId } = await request.json()

  if (!userId) {
    return NextResponse.json({ error: 'userId는 필수입니다.' }, { status: 400 })
  }

  // 자기 자신 비활성화 방지
  if (userId === user.id) {
    return NextResponse.json({ error: '본인 계정은 비활성화할 수 없습니다.' }, { status: 400 })
  }

  const admin = createAdminClient()

  // 10년(87600시간) ban으로 사실상 비활성화
  const { error } = await admin.auth.admin.updateUserById(userId, {
    ban_duration: '87600h',
  })

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 })
  }

  return NextResponse.json({ ok: true })
}
