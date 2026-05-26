import { NextResponse } from 'next/server'
import { createClient } from '@/lib/supabase/server'
import { createAdminClient } from '@/lib/supabase/admin'

async function checkSuperAdmin() {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return null
  const { data } = await supabase.from('users').select('is_super_admin').eq('id', user.id).single()
  return data?.is_super_admin ? user : null
}

export async function GET() {
  const user = await checkSuperAdmin()
  if (!user) return NextResponse.json({ error: '권한이 없습니다.' }, { status: 403 })

  const admin = createAdminClient()
  const { data, error } = await admin.from('cron_settings').select('*').order('job_name')
  if (error) return NextResponse.json({ error: error.message }, { status: 500 })

  return NextResponse.json(data)
}

export async function POST(request: Request) {
  const user = await checkSuperAdmin()
  if (!user) return NextResponse.json({ error: '권한이 없습니다.' }, { status: 403 })

  const { jobName, enabled, dayOfWeek } = await request.json()
  if (!jobName) return NextResponse.json({ error: 'jobName은 필수입니다.' }, { status: 400 })

  const admin = createAdminClient()
  const update: Record<string, unknown> = {}
  if (enabled !== undefined) update.enabled = enabled
  if (dayOfWeek !== undefined) update.day_of_week = dayOfWeek

  const { error } = await admin.from('cron_settings').update(update).eq('job_name', jobName)
  if (error) return NextResponse.json({ error: error.message }, { status: 500 })

  return NextResponse.json({ ok: true })
}
