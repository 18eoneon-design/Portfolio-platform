import Anthropic from '@anthropic-ai/sdk'
import { createAdminClient } from '@/lib/supabase/admin'

interface RssItem {
  title: string
  link: string
  description: string
}

interface ScrapeResult {
  companyId: string
  companyName: string
  inserted: number
  skipped: number
}

function decodeHtmlEntities(text: string): string {
  return text
    .replace(/&amp;/g, '&')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .replace(/&nbsp;/g, ' ')
}

function stripHtml(html: string): string {
  return decodeHtmlEntities(html.replace(/<[^>]*>/g, ''))
}

function extractCdata(raw: string): string {
  const match = raw.match(/<!\[CDATA\[([\s\S]*?)\]\]>/)
  return match ? match[1].trim() : raw.trim()
}

function parseRssItems(xml: string): RssItem[] {
  const items: RssItem[] = []
  const itemMatches = xml.matchAll(/<item>([\s\S]*?)<\/item>/g)

  for (const itemMatch of itemMatches) {
    const block = itemMatch[1]

    const titleRaw = block.match(/<title>([\s\S]*?)<\/title>/)?.[1] ?? ''
    const title = stripHtml(extractCdata(titleRaw))

    // <link/>URL 패턴과 <link>URL</link> 패턴 모두 처리
    let link = ''
    const linkTagMatch = block.match(/<link>([\s\S]*?)<\/link>/)
    if (linkTagMatch) {
      link = extractCdata(linkTagMatch[1]).trim()
    } else {
      const linkSelfClose = block.match(/<link\/>([^\s<]+)/)
      if (linkSelfClose) link = linkSelfClose[1].trim()
    }

    const descRaw = block.match(/<description>([\s\S]*?)<\/description>/)?.[1] ?? ''
    const description = stripHtml(extractCdata(descRaw)).slice(0, 500)

    if (title && link) {
      items.push({ title, link, description })
    }
  }

  return items
}

async function isDuplicate(
  supabase: ReturnType<typeof createAdminClient>,
  url: string,
): Promise<boolean> {
  const [queueResult, articleResult] = await Promise.all([
    supabase.from('news_queue').select('id').eq('source_url', url).maybeSingle(),
    supabase.from('articles').select('id').eq('source_url', url).maybeSingle(),
  ])
  return !!(queueResult.data || articleResult.data)
}

async function summarizeNewsItem(title: string, description: string): Promise<string> {
  const client = new Anthropic({ apiKey: process.env.ANTHROPIC_API_KEY })

  const message = await client.messages.create({
    model: 'claude-sonnet-4-6',
    max_tokens: 300,
    messages: [
      {
        role: 'user',
        content: `다음 뉴스 기사를 한국어로 3문장 이내로 요약해줘. 핵심 내용만 간결하게.

제목: ${title}
내용: ${description}

요약만 출력해줘. 다른 설명 없이.`,
      },
    ],
  })

  return (message.content[0] as { type: string; text: string }).text.trim()
}

export async function scrapeNewsForAllCompanies(): Promise<ScrapeResult[]> {
  const supabase = createAdminClient()

  const { data: companies, error } = await supabase
    .from('companies')
    .select('id, name, keywords')

  if (error || !companies) return []

  const activeCompanies = companies.filter(
    (c) => Array.isArray(c.keywords) && c.keywords.length > 0,
  )

  const results: ScrapeResult[] = []

  for (const company of activeCompanies) {
    let inserted = 0
    let skipped = 0

    for (const keyword of company.keywords as string[]) {
      const url = `https://news.google.com/rss/search?q=${encodeURIComponent(keyword)}&hl=ko&gl=KR&ceid=KR:ko`

      let xml: string
      try {
        const res = await fetch(url, { signal: AbortSignal.timeout(8000) })
        if (!res.ok) continue
        xml = await res.text()
      } catch {
        continue
      }

      const items = parseRssItems(xml)
      let keywordInserted = 0

      for (const item of items) {
        if (keywordInserted >= 3) break

        const dup = await isDuplicate(supabase, item.link)
        if (dup) { skipped++; continue }

        let summary: string
        try {
          summary = await summarizeNewsItem(item.title, item.description)
        } catch {
          summary = item.description || ''
        }

        const { error: insertError } = await supabase.from('news_queue').insert({
          company_id: company.id,
          title: item.title,
          summary,
          source_url: item.link,
          status: 'pending',
        })

        if (!insertError) {
          inserted++
          keywordInserted++
        }
      }
    }

    results.push({ companyId: company.id, companyName: company.name, inserted, skipped })
  }

  return results
}
