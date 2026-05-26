import Anthropic from '@anthropic-ai/sdk'
import { createAdminClient } from '@/lib/supabase/admin'

function getWeekLabel(): string {
  const now = new Date()
  const year = now.getFullYear()
  const month = now.getMonth() + 1
  const day = now.getDate()
  const weekNum = Math.ceil(day / 7)
  return `${year}년 ${month}월 ${weekNum}주차`
}

function sevenDaysAgo(): string {
  const d = new Date()
  d.setDate(d.getDate() - 7)
  return d.toISOString()
}

export async function generateWeeklyDigest(): Promise<{ weekLabel: string; content: string }> {
  const supabase = createAdminClient()
  const since = sevenDaysAgo()

  const [{ data: articles }, { data: newsItems }] = await Promise.all([
    supabase
      .from('articles')
      .select('title, summary, source_url, category, deadline')
      .eq('status', 'published')
      .gte('created_at', since)
      .order('created_at', { ascending: false })
      .limit(60),
    supabase
      .from('news_queue')
      .select('title, summary, source_url, company_id, companies(name)')
      .eq('status', 'approved')
      .gte('created_at', since)
      .order('created_at', { ascending: false })
      .limit(30),
  ])

  const articleLines = (articles ?? []).map((a) => {
    const link = a.source_url ? ` [링크](${a.source_url})` : ''
    const cat = a.category ? `[${a.category}] ` : ''
    const summary = a.summary ? ` — ${a.summary.split('\n')[0]}` : ''
    return `- ${cat}**${a.title}**${summary}${link}`
  })

  const newsLines = (newsItems ?? []).map((n) => {
    const companyName = (n.companies as { name: string } | null)?.name ?? '포폴사'
    const link = n.source_url ? ` [링크](${n.source_url})` : ''
    const summary = n.summary ? ` — ${n.summary.split('\n')[0]}` : ''
    return `- **[${companyName}]** ${n.title}${summary}${link}`
  })

  const inputData = [
    articleLines.length > 0 ? `=== 이번 주 수집 아티클 ===\n${articleLines.join('\n')}` : '',
    newsLines.length > 0 ? `=== 포폴사 뉴스 ===\n${newsLines.join('\n')}` : '',
  ]
    .filter(Boolean)
    .join('\n\n')

  if (!inputData.trim()) {
    const weekLabel = getWeekLabel()
    return {
      weekLabel,
      content: `## ${weekLabel} 스타트업 소식\n\n이번 주는 수집된 소식이 없습니다.`,
    }
  }

  const client = new Anthropic({ apiKey: process.env.ANTHROPIC_API_KEY })

  const weekLabel = getWeekLabel()

  const message = await client.messages.create({
    model: 'claude-sonnet-4-6',
    max_tokens: 4096,
    messages: [
      {
        role: 'user',
        content: `아래 데이터를 바탕으로 "${weekLabel} 스타트업 소식" 주간 뉴스레터를 마크다운으로 작성해줘.

규칙:
- 제목: ## ${weekLabel} 스타트업 소식
- 제목 바로 아래 에디토리얼 인트로 작성 (섹션 시작 전):
  · 1행: "안녕하세요, 오픈놀 가족 여러분"
  · 2행: "${weekLabel} 스타트업 소식 전해드립니다."
  · 빈 줄 후, 아래 2개 관점으로 트렌드 분석 (레이블 텍스트 출력 금지, 개별 기사 나열 금지, 수치·키워드 포함, 볼드 금지):
    업계 동향 관점: 이번 주 업계 전반의 주요 흐름·테마를 2~3문장으로 서술 후 빈 줄
    투자·VC 관점: 이번 주 투자·펀드·엑싯 관련 주요 흐름을 2~3문장으로 서술
    (해당 데이터가 없는 관점은 생략, 두 관점 사이 빈 줄 한 줄)
  · 각 문장은 40자 내외로 간결하게 — 한 줄에 들어오는 길이 유지
  · 문장마다 줄바꿈 — 마침표 후 엔터, 한 줄에 문장 하나
  · 트렌드 분석 본문에서는 "오픈놀 가족" 호칭 사용 금지, 자연스러운 표현 사용
  · 빈 줄 후, 격려/응원 인사말 1행 — "오픈놀 가족"이 문장 안에 자연스럽게 녹아들도록 작성 (쉼표 뒤 호칭 붙이기 금지), 매주 다르게, 과장된 비유 금지
    예시: "이번 주도 오픈놀 가족 여러분을 응원합니다." / "오픈놀 가족의 이번 주를 진심으로 응원합니다."
- 섹션: ## 국내 스타트업 뉴스, ## 정부지원 & R&D, ## 포폴사 소식 (해당 데이터가 있을 때만)
- 각 섹션 아래 소분류는 ### 로 구분 (예: ### 투자/엑싯, ### 업계 동향)
- 항목은 - 로 시작, 핵심 내용과 링크 포함
- 각 항목은 핵심만 담은 1문장으로 작성 (50자 내외), 불필요한 수식어 제거
- 없는 데이터로 내용 만들지 말 것
- 마크다운 외 다른 형식(HTML, 코드블록 등) 사용 금지
- 기업명·키워드 볼드(**) 사용 금지, 평문으로만 작성

데이터:
${inputData}`,
      },
    ],
  })

  const content = message.content[0].type === 'text' ? message.content[0].text : ''

  return { weekLabel, content }
}
