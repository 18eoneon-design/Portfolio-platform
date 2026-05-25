import { createAdminClient } from '@/lib/supabase/admin'

export async function getCompanyKeywords(
  supabase: ReturnType<typeof createAdminClient>,
): Promise<string[]> {
  const { data } = await supabase.from('companies').select('keywords')
  if (!data) return []
  const all = data.flatMap((c) => c.keywords)
  return [...new Set(all)]
}

export interface RssItem {
  title: string
  link: string
  description: string
}

export function decodeHtmlEntities(text: string): string {
  return text
    .replace(/&amp;/g, '&')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .replace(/&nbsp;/g, ' ')
}

export function stripHtml(html: string): string {
  return decodeHtmlEntities(html.replace(/<[^>]*>/g, ''))
}

export function extractCdata(raw: string): string {
  const match = raw.match(/<!\[CDATA\[([\s\S]*?)\]\]>/)
  return match ? match[1].trim() : raw.trim()
}

export function parseRssItems(xml: string): RssItem[] {
  const items: RssItem[] = []
  const itemMatches = xml.matchAll(/<item>([\s\S]*?)<\/item>/g)

  for (const itemMatch of itemMatches) {
    const block = itemMatch[1]

    const titleRaw = block.match(/<title>([\s\S]*?)<\/title>/)?.[1] ?? ''
    const title = stripHtml(extractCdata(titleRaw))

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

export async function fetchGoogleNewsRss(keyword: string): Promise<RssItem[]> {
  const url = `https://news.google.com/rss/search?q=${encodeURIComponent(keyword)}&hl=ko&gl=KR&ceid=KR:ko`
  try {
    const res = await fetch(url, { signal: AbortSignal.timeout(8000) })
    if (!res.ok) return []
    return parseRssItems(await res.text())
  } catch {
    return []
  }
}

// articles 테이블만 체크 (직접 published 삽입용 스크래퍼에서 사용)
export async function isUrlDuplicateInArticles(
  supabase: ReturnType<typeof createAdminClient>,
  url: string,
): Promise<boolean> {
  const { data } = await supabase
    .from('articles')
    .select('id')
    .eq('source_url', url)
    .maybeSingle()
  return !!data
}
