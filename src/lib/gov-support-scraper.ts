import Anthropic from '@anthropic-ai/sdk'
import { createAdminClient } from '@/lib/supabase/admin'
import { fetchGoogleNewsRss, isUrlDuplicateInArticles, getCompanyKeywords, RssItem } from '@/lib/rss-utils'

const GOV_RSS_KEYWORDS = [
  '정부지원사업 공고',
  '창업지원 모집',
  '스타트업 지원사업',
  '중소기업 지원',
  '창진원 공고',
  'TIPS 모집',
  'K-스타트업 공고',
]

export interface GovScrapeResult {
  apiInserted: number
  rssInserted: number
  skipped: number
  errors: number
}

// YYYYMMDD → YYYY-MM-DD 변환, 실패 시 null
function parseDeadline(raw: string | null | undefined): string | null {
  if (!raw) return null
  const cleaned = raw.replace(/\D/g, '')
  if (cleaned.length !== 8) return null
  const formatted = `${cleaned.slice(0, 4)}-${cleaned.slice(4, 6)}-${cleaned.slice(6, 8)}`
  return /^\d{4}-\d{2}-\d{2}$/.test(formatted) ? formatted : null
}

// K-Startup 지원사업 공고 API 응답 타입 (XML col 기반)
interface KStartupItem {
  biz_pbanc_nm?: string      // 공고명
  pbanc_ctnt?: string        // 공고내용
  aply_trgt?: string         // 지원대상
  aply_trgt_ctnt?: string    // 지원대상 상세
  pbanc_rcpt_end_dt?: string // 접수마감일 (YYYYMMDD)
  detl_pg_url?: string       // 상세 페이지 URL
  rcrt_prgs_yn?: string      // 모집진행여부 (Y/N)
}

// XML <col name="key">value</col> 파싱
function parseKStartupXml(xml: string): KStartupItem[] {
  const items: KStartupItem[] = []
  for (const itemMatch of xml.matchAll(/<item>([\s\S]*?)<\/item>/g)) {
    const obj: Record<string, string> = {}
    for (const colMatch of itemMatch[1].matchAll(/<col name="([^"]+)">([\s\S]*?)<\/col>/g)) {
      obj[colMatch[1]] = colMatch[2].replace(/&amp;/g, '&').replace(/&lt;/g, '<').replace(/&gt;/g, '>')
    }
    items.push(obj as KStartupItem)
  }
  return items
}

async function fetchGovApiItems(): Promise<KStartupItem[]> {
  const apiKey = process.env.DATA_GO_KR_API_KEY
  if (!apiKey) return []

  try {
    const url = new URL('https://apis.data.go.kr/B552735/kisedKstartupService01/getAnnouncementInformation01')
    url.searchParams.set('serviceKey', apiKey)
    url.searchParams.set('pageNo', '1')
    url.searchParams.set('numOfRows', '10')

    const res = await fetch(url.toString(), { signal: AbortSignal.timeout(10000) })
    if (!res.ok) return []

    const xml = await res.text()
    return parseKStartupXml(xml).filter((item) => item.rcrt_prgs_yn === 'Y')
  } catch {
    return []
  }
}

async function summarizeGovRssItem(
  client: Anthropic,
  item: RssItem,
): Promise<{ title: string; summary: string; deadline: string | null }> {
  const msg = await client.messages.create({
    model: 'claude-sonnet-4-6',
    max_tokens: 500,
    system:
      '다음 정부지원사업 공고를 분석해 JSON으로만 응답하라. 마크다운 없이 순수 JSON만.' +
      ' 형식: {"title": string, "summary": string, "deadline": string|null}' +
      ' summary에는 사업명·지원대상·지원규모를 3문장 이내로 포함.' +
      ' deadline은 YYYY-MM-DD 형식, 없거나 불명확하면 null.',
    messages: [
      {
        role: 'user',
        content: `제목: ${item.title}\n내용: ${item.description}`,
      },
    ],
  })

  const raw = msg.content[0].type === 'text' ? msg.content[0].text : '{}'
  const match = raw.match(/\{[\s\S]*\}/)
  if (!match) return { title: item.title, summary: item.description, deadline: null }

  try {
    const parsed = JSON.parse(match[0])
    const deadlineRaw = parsed.deadline as string | null
    const deadline = /^\d{4}-\d{2}-\d{2}$/.test(deadlineRaw ?? '') ? deadlineRaw : null
    return {
      title: (parsed.title as string) || item.title,
      summary: (parsed.summary as string) || item.description,
      deadline,
    }
  } catch {
    return { title: item.title, summary: item.description, deadline: null }
  }
}

async function summarizeGovApiItem(
  client: Anthropic,
  item: KStartupItem,
): Promise<string> {
  const content = [
    item.aply_trgt ? `지원대상: ${item.aply_trgt}` : '',
    item.aply_trgt_ctnt ? `지원대상 상세: ${item.aply_trgt_ctnt}` : '',
    item.pbanc_ctnt ? `내용: ${item.pbanc_ctnt}` : '',
  ]
    .filter(Boolean)
    .join('\n')

  if (!content) return item.biz_pbanc_nm ?? ''

  const msg = await client.messages.create({
    model: 'claude-sonnet-4-6',
    max_tokens: 300,
    messages: [
      {
        role: 'user',
        content: `다음 정부지원사업 정보를 3문장 이내로 요약해줘. 핵심 내용만.\n\n${content}\n\n요약만 출력해줘.`,
      },
    ],
  })

  return msg.content[0].type === 'text' ? msg.content[0].text.trim() : content
}

export async function scrapeGovSupport(): Promise<GovScrapeResult> {
  const supabase = createAdminClient()
  const client = new Anthropic({ apiKey: process.env.ANTHROPIC_API_KEY })
  let apiInserted = 0
  let rssInserted = 0
  let skipped = 0
  let errors = 0

  // ① 창업진흥원 API 수집
  const apiItems = await fetchGovApiItems()

  for (const item of apiItems) {
    if (!item.biz_pbanc_nm) continue

    const sourceUrl = item.detl_pg_url ?? null

    if (sourceUrl) {
      const isDup = await isUrlDuplicateInArticles(supabase, sourceUrl)
      if (isDup) {
        skipped++
        continue
      }
    }

    try {
      const summary = await summarizeGovApiItem(client, item)
      const deadline = parseDeadline(item.pbanc_rcpt_end_dt)

      const { error } = await supabase.from('articles').insert({
        title: item.biz_pbanc_nm,
        summary,
        source_url: sourceUrl,
        category: '정부지원',
        status: 'published',
        deadline,
      })

      if (!error) apiInserted++
      else errors++
    } catch {
      errors++
    }
  }

  // ② Google News RSS 수집 (보조)
  const dbKeywords = await getCompanyKeywords(supabase)
  const rssKeywords = dbKeywords.length > 0
    ? dbKeywords.map((k) => `${k} 지원사업`)
    : GOV_RSS_KEYWORDS

  for (const keyword of rssKeywords) {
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
        const { title, summary, deadline } = await summarizeGovRssItem(client, item)
        const { error } = await supabase.from('articles').insert({
          title,
          summary,
          source_url: item.link,
          category: '정부지원',
          status: 'published',
          deadline,
        })

        if (!error) {
          rssInserted++
          keywordCount++
        } else {
          errors++
        }
      } catch {
        errors++
      }
    }
  }

  return { apiInserted, rssInserted, skipped, errors }
}
