import { NextRequest, NextResponse } from 'next/server'
import { createAdminClient } from '@/lib/supabase/admin'
import { generateWeeklyDigest } from '@/lib/weekly-digest-generator'
import { scrapeGovSupport } from '@/lib/gov-support-scraper'
import { scrapeIndustryNews } from '@/lib/industry-news-scraper'

export const maxDuration = 300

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
      .eq('job_name', 'weekly-digest')
      .single()

    const todayUTC = new Date().getUTCDay()
    if (!setting?.enabled || todayUTC !== setting.day_of_week) {
      return NextResponse.json({ skipped: true })
    }
  }

  let status: 'success' | 'error' = 'success'
  let message = ''

  try {
    // 정부지원사업·업계뉴스 데이터를 먼저 수집해 weekly digest 소스로 활용
    await Promise.allSettled([scrapeGovSupport(), scrapeIndustryNews()])

    const { weekLabel, content } = await generateWeeklyDigest()

    await supabase.from('weekly_digests').insert({
      week_label: weekLabel,
      content,
      status: 'published',
      published_at: new Date().toISOString(),
    })

    message = `주간 소식 게시 완료: ${weekLabel}`
  } catch (err) {
    status = 'error'
    message = err instanceof Error ? err.message : '알 수 없는 오류'
  }

  await supabase.from('cron_settings').update({
    last_run_at: new Date().toISOString(),
    last_run_status: status,
    last_run_message: message,
  }).eq('job_name', 'weekly-digest')

  return NextResponse.json({ status, message })
}
