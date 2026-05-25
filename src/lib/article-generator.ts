import Anthropic from '@anthropic-ai/sdk'

export type { ArticleCategory, GeneratedArticleCard } from '@/lib/types/database.types'
import type { ArticleCategory, GeneratedArticleCard } from '@/lib/types/database.types'

function extractTextFromHtml(html: string): string {
  return html
    .replace(/<script[\s\S]*?<\/script>/gi, '')
    .replace(/<style[\s\S]*?<\/style>/gi, '')
    .replace(/<[^>]+>/g, ' ')
    .replace(/&nbsp;/g, ' ')
    .replace(/&amp;/g, '&')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, 8000)
}

export async function generateArticleCard(
  type: 'url' | 'text',
  content: string,
): Promise<GeneratedArticleCard> {
  const client = new Anthropic({ apiKey: process.env.ANTHROPIC_API_KEY })

  let textContent: string

  if (type === 'url') {
    const response = await fetch(content, {
      headers: { 'User-Agent': 'Mozilla/5.0 (compatible; OpenknowlBot/1.0)' },
      signal: AbortSignal.timeout(10000),
    })
    if (!response.ok) {
      throw new Error(`URL 가져오기 실패: ${response.status}`)
    }
    const html = await response.text()
    textContent = extractTextFromHtml(html)
  } else {
    textContent = content.slice(0, 8000)
  }

  const message = await client.messages.create({
    model: 'claude-sonnet-4-6',
    max_tokens: 1024,
    system:
      '다음 내용을 읽고 JSON으로만 응답하라. 마크다운 없이 순수 JSON만.' +
      ' 형식: {"title": string, "summary": string, "deadline": string|null, "source_url": string|null, "suggested_category": string}' +
      ' summary는 3줄 이내로 핵심만 요약.' +
      ' deadline은 마감일이 있으면 YYYY-MM-DD 형식, 없으면 null.' +
      ' suggested_category는 정부지원|R&D|데모데이|포폴사소식|업계뉴스 중 하나.',
    messages: [{ role: 'user', content: textContent }],
  })

  const raw = message.content[0].type === 'text' ? message.content[0].text : ''

  // Claude가 간혹 앞뒤 텍스트를 붙이는 경우를 대비해 JSON 블록만 추출
  const jsonMatch = raw.match(/\{[\s\S]*\}/)
  if (!jsonMatch) {
    throw new Error('Claude 응답에서 JSON을 찾을 수 없습니다.')
  }

  return JSON.parse(jsonMatch[0]) as GeneratedArticleCard
}
