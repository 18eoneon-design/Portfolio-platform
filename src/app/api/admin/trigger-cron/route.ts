import { NextResponse } from 'next/server'
import { createClient } from '@/lib/supabase/server'

const VALID_JOBS = ['gov-support', 'industry-news', 'company-news', 'weekly-digest']

export async function POST(request: Request) {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return NextResponse.json({ error: '인증이 필요합니다.' }, { status: 401 })

  const { data: profile } = await supabase.from('users').select('is_super_admin').eq('id', user.id).single()
  if (!profile?.is_super_admin) return NextResponse.json({ error: '권한이 없습니다.' }, { status: 403 })

  const { jobName } = await request.json()
  if (!jobName || !VALID_JOBS.includes(jobName)) {
    return NextResponse.json({ error: '유효하지 않은 job입니다.' }, { status: 400 })
  }

  const appUrl = process.env.NEXT_PUBLIC_SITE_URL || 'http://localhost:3000'
  const res = await fetch(`${appUrl}/api/cron/${jobName}?force=true`, {
    method: 'POST',
    headers: { Authorization: `Bearer ${process.env.CRON_SECRET}` },
  })

  const data = await res.json()
  return NextResponse.json(data, { status: res.status })
}
