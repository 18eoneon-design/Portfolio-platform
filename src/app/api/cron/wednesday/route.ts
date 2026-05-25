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

  const result = await scrapeIndustryNews()

  // 이메일 알림: 최신 업계뉴스 아티클 3개 발송
  try {
    const supabase = createAdminClient()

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
  } catch {
    // 이메일 발송 실패해도 스크래핑 결과는 반환
  }

  return NextResponse.json(result)
}
