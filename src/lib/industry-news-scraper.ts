import Anthropic from '@anthropic-ai/sdk'
import { createAdminClient } from '@/lib/supabase/admin'
import { fetchGoogleNewsRss, isUrlDuplicateInArticles, getCompanyKeywords, RssItem } from '@/lib/rss-utils'

const INDUSTRY_KEYWORDS = [
  '스타트업 투자',
  'VC 펀드',
  '창업 지원',
  '스타트업 뉴스',
  '벤처 투자',
]

interface IndustryScrapeResult {
  inserted: number
  skipped: number
  errors: number
}

async function summarizeForIndustryNews(
  client: Anthropic,
  item: RssItem,
): Promise<{ title: string; summary: string }> {
  const msg = await client.messages.create({
    model: 'claude-sonnet-4-6',
    max_tokens: 400,
    system:
      '다음 뉴스를 JSON으로만 응답하라. 마크다운 없이 순수 JSON만.' +
      ' 형식: {"title": string, "summary": string}' +
      ' title은 한국어로 명확하게, summary는 3문장 이내로 핵심 요약.',
    messages: [
      {
        role: 'user',
        content: `제목: ${item.title}\n내용: ${item.description}`,
      },
    ],
  })

  const raw = msg.content[0].type === 'text' ? msg.content[0].text : '{}'
  const match = raw.match(/\{[\s\S]*\}/)
  if (!match) return { title: item.title, summary: item.description }

  try {
    const parsed = JSON.parse(match[0])
    return {
      title: (parsed.title as string) || item.title,
      summary: (parsed.summary as string) || item.description,
    }
  } catch {
    return { title: item.title, summary: item.description }
  }
}

export async function scrapeIndustryNews(): Promise<IndustryScrapeResult> {
  const supabase = createAdminClient()
  const client = new Anthropic({ apiKey: process.env.ANTHROPIC_API_KEY })
  let inserted = 0
  let skipped = 0
  let errors = 0

  const dbKeywords = await getCompanyKeywords(supabase)
  const keywords = dbKeywords.length > 0 ? dbKeywords : INDUSTRY_KEYWORDS

  for (const keyword of keywords) {
    const items = await fetchGoogleNewsRss(keyword)
    let keywordCount = 0

    for (const item of items) {
      if (keywordCount >= 3) break

      const isDup = await isUrlDuplicateInArticles(supabase, item.link)
      if (isDup) {
        skipped++
        continue
      }

      try {
        const { title, summary } = await summarizeForIndustryNews(client, item)
        const { error } = await supabase.from('articles').insert({
          title,
          summary,
          source_url: item.link,
          category: '업계뉴스',
          status: 'published',
          deadline: null,
        })

        if (!error) {
          inserted++
          keywordCount++
        } else {
          errors++
        }
      } catch {
        errors++
      }
    }
  }

  return { inserted, skipped, errors }
}
