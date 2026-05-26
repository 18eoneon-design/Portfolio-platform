import { NextRequest, NextResponse } from 'next/server'
import { scrapeNewsForAllCompanies } from '@/lib/news-scraper'
import { createAdminClient } from '@/lib/supabase/admin'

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
      .eq('job_name', 'company-news')
      .single()

    const todayUTC = new Date().getUTCDay()
    if (!setting?.enabled || todayUTC !== setting.day_of_week) {
      return NextResponse.json({ skipped: true })
    }
  }

  let status: 'success' | 'error' = 'success'
  let message = ''
  let payload: Record<string, unknown> = {}

  try {
    const results = await scrapeNewsForAllCompanies()
    const totalInserted = results.reduce((sum, r) => sum + r.inserted, 0)
    const totalSkipped = results.reduce((sum, r) => sum + r.skipped, 0)
    message = `수집 완료: ${totalInserted}건 (스킵 ${totalSkipped}건)`
    payload = { totalInserted, totalSkipped, results }
  } catch (err) {
    status = 'error'
    message = err instanceof Error ? err.message : '알 수 없는 오류'
  }

  await supabase.from('cron_settings').update({
    last_run_at: new Date().toISOString(),
    last_run_status: status,
    last_run_message: message,
  }).eq('job_name', 'company-news')

  return NextResponse.json({ ...payload, status, message })
}
