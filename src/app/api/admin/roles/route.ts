import { NextResponse } from 'next/server'
import { createClient } from '@/lib/supabase/server'

async function checkSuperAdmin() {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()

  if (!user) return { error: '인증이 필요합니다.', status: 401, supabase: null }

  const { data: profile } = await supabase
    .from('users')
    .select('is_super_admin')
    .eq('id', user.id)
    .single()

  if (!profile?.is_super_admin) return { error: '슈퍼어드민 권한이 필요합니다.', status: 403, supabase: null }

  return { error: null, status: 200, supabase }
}

export async function GET() {
  const supabase = await createClient()
  const { data, error } = await supabase.from('roles').select('name').order('name')

  if (error) return NextResponse.json({ error: error.message }, { status: 500 })

  return NextResponse.json(data.map((r) => r.name))
}

export async function POST(request: Request) {
  const { error, status, supabase } = await checkSuperAdmin()
  if (error || !supabase) return NextResponse.json({ error }, { status })

  const { name } = await request.json()
  if (!name?.trim()) return NextResponse.json({ error: '역할명은 필수입니다.' }, { status: 400 })

  const { error: dbError } = await supabase.from('roles').insert({ name: name.trim() })
  if (dbError) return NextResponse.json({ error: dbError.message }, { status: 500 })

  return NextResponse.json({ ok: true })
}

export async function DELETE(request: Request) {
  const { error, status, supabase } = await checkSuperAdmin()
  if (error || !supabase) return NextResponse.json({ error }, { status })

  const { name } = await request.json()
  if (!name) return NextResponse.json({ error: '역할명은 필수입니다.' }, { status: 400 })

  const { error: dbError } = await supabase.from('roles').delete().eq('name', name)
  if (dbError) return NextResponse.json({ error: dbError.message }, { status: 500 })

  return NextResponse.json({ ok: true })
}
