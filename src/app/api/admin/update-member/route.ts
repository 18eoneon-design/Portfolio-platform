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

  const { userId, name, companyName, itemName, businessField, itemDescription, reviewerId, phone, position } = await request.json()

  if (!userId) {
    return NextResponse.json({ error: 'userId는 필수입니다.' }, { status: 400 })
  }

  const admin = createAdminClient()
  const { error } = await admin
    .from('users')
    .update({
      name: name?.trim() || null,
      company_name: companyName?.trim() || null,
      item_name: itemName?.trim() || null,
      business_field: businessField?.trim() || null,
      item_description: itemDescription?.trim() || null,
      ...(reviewerId !== undefined ? { reviewer_id: reviewerId || null } : {}),
      ...(phone !== undefined ? { phone: phone?.trim() || null } : {}),
      ...(position !== undefined ? { position: position?.trim() || null } : {}),
    })
    .eq('id', userId)

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 })
  }

  return NextResponse.json({ ok: true })
}
