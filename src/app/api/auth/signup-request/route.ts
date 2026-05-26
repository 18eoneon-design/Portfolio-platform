import { NextResponse } from 'next/server'
import { createAdminClient } from '@/lib/supabase/admin'

export async function POST(request: Request) {
  const { name, email, password, requestedRole, reviewerId, message, companyName, itemName, businessField, itemDescription } = await request.json()

  if (!name?.trim() || !email?.trim() || !requestedRole) {
    return NextResponse.json({ error: '이름, 이메일, 역할은 필수입니다.' }, { status: 400 })
  }

  if (!password || password.length < 8) {
    return NextResponse.json({ error: '비밀번호는 8자 이상이어야 합니다.' }, { status: 400 })
  }

  if (requestedRole === 'portfolio' && !itemDescription?.trim()) {
    return NextResponse.json({ error: '아이템 설명은 필수입니다.' }, { status: 400 })
  }

  const supabase = createAdminClient()

  // 동일 이메일 pending 중복 체크
  const { data: existing } = await supabase
    .from('signup_requests')
    .select('id')
    .eq('email', email.trim().toLowerCase())
    .eq('status', 'pending')
    .maybeSingle()

  if (existing) {
    return NextResponse.json(
      { error: '이미 동일한 이메일로 가입 신청이 진행 중입니다.' },
      { status: 409 },
    )
  }

  const { error } = await supabase.from('signup_requests').insert({
    name: name.trim(),
    email: email.trim().toLowerCase(),
    requested_role: requestedRole,
    reviewer_id: reviewerId || null,
    company_name: companyName?.trim() || null,
    item_name: itemName?.trim() || null,
    business_field: businessField?.trim() || null,
    item_description: itemDescription?.trim() || null,
    message: message?.trim() || null,
    password,
  })

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 })
  }

  return NextResponse.json({ ok: true })
}
