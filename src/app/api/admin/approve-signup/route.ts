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

  const { requestId } = await request.json()
  if (!requestId) {
    return NextResponse.json({ error: 'requestId는 필수입니다.' }, { status: 400 })
  }

  const admin = createAdminClient()

  const { data: req, error: reqError } = await admin
    .from('signup_requests')
    .select('*')
    .eq('id', requestId)
    .single()

  if (reqError || !req) {
    return NextResponse.json({ error: '신청 건을 찾을 수 없습니다.' }, { status: 404 })
  }

  if (!req.password) {
    return NextResponse.json({ error: '저장된 비밀번호가 없습니다. 다시 신청해주세요.' }, { status: 400 })
  }

  const { error: createError } = await admin.auth.admin.createUser({
    email: req.email,
    password: req.password,
    email_confirm: true,
    user_metadata: {
      role: req.requested_role,
      name: req.name,
      reviewer_id: req.reviewer_id ?? undefined,
      company_name: req.company_name ?? undefined,
      item_name: req.item_name ?? undefined,
      business_field: req.business_field ?? undefined,
      item_description: req.item_description ?? undefined,
    },
  })

  if (createError) {
    return NextResponse.json({ error: createError.message }, { status: 500 })
  }

  // 승인 처리 및 비밀번호 삭제
  await admin
    .from('signup_requests')
    .update({ status: 'approved', password: null })
    .eq('id', requestId)

  return NextResponse.json({ ok: true })
}
