import { NextRequest, NextResponse } from 'next/server'
import { scrapeIndustryNews } from '@/lib/industry-news-scraper'
import { createAdminClient } from '@/lib/supabase/admin'
import { sendWeeklyDigest } from '@/lib/email'

export const maxDuration = 60

export async function POST(req: NextRequest) {
  const auth = req.headers.get('authorization')
  if (auth !== `Bearer ${process.env.CRON_SECRET}`) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  }

  const supabase = createAdminClient()
  const force = req.nextUrl.searchParams.get('force') === 'true'

  if (!force) {
    const { data: setting } = await supabase
      .from('cron_settings')
      .select('enabled, day_of_week')
      .eq('job_name', 'industry-news')
      .single()

    const todayUTC = new Date().getUTCDay()
    if (!setting?.enabled || todayUTC !== setting.day_of_week) {
      return NextResponse.json({ skipped: true })
    }
  }

  let result: Record<string, unknown> = {}
  let status: 'success' | 'error' = 'success'
  let message = ''

  try {
    result = await scrapeIndustryNews() as Record<string, unknown>
    const count = (result.inserted as number) ?? 0
    message = `수집 완료: ${count}건`

    const { data: articles } = await supabase
      .from('articles')
      .select('*')
      .eq('category', '업계뉴스')
      .eq('status', 'published')
      .order('created_at', { ascending: false })
      .limit(3)

    const { data: recipients } = await supabase
      .from('users')
      .select('email')
      .eq('email_notify', true)
      .eq('role', 'portfolio')

    if (articles?.length && recipients?.length) {
      await sendWeeklyDigest('업계뉴스', articles, recipients.map((r) => r.email))
    }
  } catch (err) {
    status = 'error'
    message = err instanceof Error ? err.message : '알 수 없는 오류'
  }

  await supabase.from('cron_settings').update({
    last_run_at: new Date().toISOString(),
    last_run_status: status,
    last_run_message: message,
  }).eq('job_name', 'industry-news')

  return NextResponse.json({ ...result, status, message })
}
