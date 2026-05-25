import { NextRequest, NextResponse } from 'next/server'
import { scrapeNewsForAllCompanies } from '@/lib/news-scraper'

export const maxDuration = 60

export async function POST(req: NextRequest) {
  const auth = req.headers.get('authorization')
  if (auth !== `Bearer ${process.env.CRON_SECRET}`) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  }

  const results = await scrapeNewsForAllCompanies()
  const totalInserted = results.reduce((sum, r) => sum + r.inserted, 0)
  const totalSkipped = results.reduce((sum, r) => sum + r.skipped, 0)

  return NextResponse.json({ totalInserted, totalSkipped, results })
}
